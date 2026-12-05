import path from 'node:path';
import { ffmpeg } from './run.mjs';
import { prepare } from './sources.mjs';
import { part, touch, trim } from './cache.mjs';
import { load } from './effects.mjs';
import { soundFile } from './sounds.mjs';
import { transcript } from './transcript.mjs';
import { getBrand } from './brand.mjs';
import { openBrowser } from './browser.mjs';
import { hashText } from './files.mjs';
import fs from 'node:fs';

const tempo = (speed) => { const out = []; let s = speed; while (s < 0.5) { out.push('atempo=0.5'); s /= 0.5; } out.push(`atempo=${s.toFixed(6)}`); return out.join(','); };

// The edited video before pictures, graphics, or sounds are added.
export async function renderBase(project, plan) {
  const used = [...new Set(plan.segments.map((s) => s.source))], files = [];
  for (const id of used) files.push(await prepare(project, project.sources.find((s) => s.id === id)));
  return part(project, 'base', { files, segments: plan.segments, v: 1 }, '.mov', async (target) => {
    // Each piece opens its file again; one input cannot feed several pieces safely.
    const inputs = [], graph = [], joins = [];
    plan.segments.forEach((s, i) => {
      const frames = Math.round((s.finalEnd - s.finalStart) * 30), long = (frames / 30).toFixed(6);
      inputs.push('-ss', s.start.toFixed(6), '-t', (s.end - s.start + 0.1).toFixed(6), '-i', files[used.indexOf(s.source)]);
      graph.push(`[${i}:v]setpts=(PTS-STARTPTS)/${s.speed},fps=30,tpad=stop=-1:stop_mode=clone,trim=end_frame=${frames},setpts=PTS-STARTPTS[v${i}]`);
      graph.push(`[${i}:a]atrim=0:${(s.end - s.start).toFixed(6)},asetpts=PTS-STARTPTS,${s.speed === 1 ? '' : tempo(s.speed) + ','}${s.audio === 'silent' ? 'volume=0,' : ''}apad,atrim=0:${long},asetpts=PTS-STARTPTS[a${i}]`);
      joins.push(`[v${i}][a${i}]`);
    });
    graph.push(`${joins.join('')}concat=n=${joins.length}:v=1:a=1[v][a]`);
    await ffmpeg(['-v', 'error', ...inputs, '-filter_complex', graph.join(';'), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-c:a', 'pcm_s16le', target]);
  });
}

// Tools each effect may use while it builds its part of the picture.
const context = (project, plan) => ({
  project, plan, brand: project.brand ?? getBrand(), soundFile,
  words: (sourceId) => transcript(project, sourceId),
  workDir: path.join(project.dir, 'cache'),
});

// Each effect returns { stage, inputs, video(inLabel, outLabel, inputLabels), files, sounds }.
// Stages follow the design: 1 color, 2 behind-letter, 3 zoom, 4 top layers, 5 captions.
export async function renderPicture(project, plan) {
  const startedAt = Date.now();
  try { return await renderAll(project, plan); } finally { trim(project, startedAt); }
}
async function renderAll(project, plan) {
  const base = await renderBase(project, plan);
  if (!plan.items.length) return base;
  const ctx = { ...context(project, plan), base }, outs = [];
  for (const item of plan.items) {
    const effect = await load(item.command, item.effectVersion);
    if (!effect.render) continue;
    const out = { item, ...(await effect.render(item, ctx)) };
    // Effects may name built-in sounds instead of giving files.
    if (out.soundNames) { out.sounds = [...(out.sounds ?? [])]; for (const s of out.soundNames) out.sounds.push({ file: await soundFile(s.name), at: s.at, volume: s.volume }); delete out.soundNames; }
    outs.push(out);
  }
  await drawFrames(outs, ctx);
  const zooms = outs.filter((o) => o.zoom);
  const rest = outs.filter((o) => o.video).sort((a, b) => a.stage - b.stage || a.item.start - b.item.start);
  if (zooms.length) rest.push({ stage: 3, video: (i, o) => `${i}${zoomFilter(zooms.map((z) => z.zoom))}${o}` });
  rest.sort((a, b) => a.stage - b.stage); // stable: same-stage items keep time order
  const key = { base, outs: outs.map(({ item, video, ...o }) => ({ item, filter: video?.('[i]', '[o]', ['[x]']), ...o })), v: 1 };
  return part(project, 'picture', key, '.mov', async (target) => {
    const args = ['-v', 'error', '-i', base], graph = [];
    let n = 1, label = '[0:v]', step = 0;
    for (const o of rest) {
      const own = (o.inputs ?? []).map((input) => { args.push(...input); return `[${n++}:v]`; });
      if (!o.video) continue;
      const next = `[p${step++}]`;
      graph.push(o.video(label, next, own));
      label = next;
    }
    const sounds = outs.flatMap((o) => o.sounds ?? []);
    let audio = '0:a';
    if (sounds.length) {
      const mix = ['[0:a]'];
      for (const [k, s] of sounds.entries()) {
        args.push('-i', s.file);
        const ms = Math.max(0, Math.round(s.at * 1000));
        graph.push(`[${n++}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${s.volume},adelay=${ms}|${ms}[s${k}]`);
        mix.push(`[s${k}]`);
      }
      graph.push(`${mix.join('')}amix=inputs=${mix.length}:duration=first:normalize=0[a]`);
      audio = '[a]';
    }
    if (label === '[0:v]') { graph.push('[0:v]null[p0]'); label = '[p0]'; }
    await ffmpeg([...args, '-filter_complex', graph.join(';'), '-map', label, '-map', audio, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-c:a', 'pcm_s16le', path.resolve(target)], { cwd: ctx.workDir });
  });
}

// Effects that return SVG frames get them drawn once into PNG files, then laid over the video.
async function drawFrames(outs, ctx) {
  const todo = [];
  for (const o of outs.filter((x) => x.frames)) {
    const dir = path.join(ctx.workDir, `draw-${hashText(o.frames.join('\n') +(ctx.brand?.font ?? ''))}`);
    o.framesToDraw = o.frames;
    if (!fs.existsSync(path.join(dir, 'done'))) todo.push({ o, dir }); else touch(dir);
    const id = o.item.id.replace(/\W/g, ''), at = o.at.toFixed(4);
    o.inputs = [['-framerate', '30', '-i', path.join(dir, '%04d.png')]];
    o.video = (i, out, own) => `${own[0]}setpts=PTS-STARTPTS+${at}/TB[${id}];${i}[${id}]overlay=eof_action=pass:format=auto${out}`;
    // An effect that uses its drawing as one part of its own picture gives `compose`; its drawing is its first input.
    if (o.compose) { o.inputs.push(...(o.extraInputs ?? [])); o.video = o.compose; delete o.compose; delete o.extraInputs; }
    if (o.behind) {
      // Text over the picture, then the person cut from the same frames on top of the text.
      const a = Math.round(o.at * 30), z = a + o.behind.count;
      o.inputs.push(['-framerate', '30', '-i', path.join(o.behind.dir, '%04d.png')]);
      o.video = (i, out, own) => `${i}split[${id}a][${id}b];${own[0]}setpts=PTS-STARTPTS+${at}/TB[${id}t];[${id}a][${id}t]overlay=eof_action=pass:format=auto[${id}x];`
        + `[${id}b]trim=start_frame=${a}:end_frame=${z},setpts=PTS-STARTPTS,format=rgba[${id}c];${own[1]}format=gray[${id}m];[${id}c][${id}m]alphamerge,setpts=PTS+${at}/TB[${id}p];`
        + `[${id}x][${id}p]overlay=eof_action=pass:format=auto${out}`;
      o.behind = path.basename(o.behind.dir);
    }
    o.drawn = path.basename(dir);
    delete o.frames;
  }
  for (const o of outs) if (!todo.some((x) => x.o === o)) delete o.framesToDraw;
  if (!todo.length) return;
  let fontCss = '';
  if (ctx.brand?.font && fs.existsSync(ctx.brand.font)) {
    const kind = ctx.brand.font.toLowerCase().endsWith('.otf') ? 'opentype' : 'truetype';
    fontCss = `@font-face{font-family:Brand;src:url(data:font/${kind};base64,${fs.readFileSync(ctx.brand.font).toString('base64')}) format('${kind}')}`;
  }
  const browser = await openBrowser({ fontCss });
  try {
    for (const { o, dir } of todo) {
      fs.rmSync(dir, { recursive: true, force: true });
      await browser.draw(o.framesToDraw, dir);
      fs.writeFileSync(path.join(dir, 'done'), '');
      delete o.framesToDraw;
    }
  } finally { await browser.close(); }
}

// All zooms share one scale and crop; the active zoom sets the amount and center.
// Scaling each frame moves more smoothly than zoompan, which rounds to whole pixels.
function zoomFilter(list) {
  const pick = (field, fallback) => list.reduceRight((acc, z) => `if(between(t,${z.start.toFixed(3)},${z.end.toFixed(3)}),${z[field]},${acc})`, fallback);
  return `scale=w='2*trunc(540*max(1,${pick('expr', '1')}))':h=-2:eval=frame:flags=bicubic,crop=1080:1920:x='(iw-1080)*${pick('cx', '0.5')}':y='(ih-1920)*${pick('cy', '0.4')}',setsar=1`;
}
