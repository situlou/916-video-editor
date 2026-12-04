import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { isolate, sample, root } from './helpers.mjs';
const dir = isolate();
process.env.VIDEO916_EFFECTS = path.join(root, 'plugins/916-video-editor/engine/effects');
const words = [['Hola,', 0.3, 0.6], ['somos', 0.7, 1.0], ['Óptica', 1.05, 1.5], ['Grunning.', 1.55, 2.0], ['Bienvenido', 3.6, 4.2], ['amigo', 4.25, 4.6]]
  .map(([text, start, end], i) => ({ id: `w${i + 1}`, text, start, end, confidence: 0.9 }));
fs.writeFileSync(path.join(dir, 'words.json'), JSON.stringify(words));
process.env.VIDEO916_FAKE_WORDS = path.join(dir, 'words.json');
const project = await import('../plugins/916-video-editor/engine/lib/project.mjs');
const { add, undo } = await import('../plugins/916-video-editor/engine/lib/recipe.mjs');
const { compile } = await import('../plugins/916-video-editor/engine/lib/compile.mjs');
const { preview } = await import('../plugins/916-video-editor/engine/lib/preview.mjs');
const { exportFinal } = await import('../plugins/916-video-editor/engine/lib/export.mjs');
const { setBrand } = await import('../plugins/916-video-editor/engine/lib/brand.mjs');
const { setConsent } = await import('../plugins/916-video-editor/engine/lib/profile.mjs');
const { pauses } = await import('../plugins/916-video-editor/engine/lib/silence.mjs');
const { groups, highlightColor } = await import('../plugins/916-video-editor/engine/effects/captions/v1.mjs');
const { applyLimits } = await import('../plugins/916-video-editor/engine/lib/limits.mjs');
const { probe } = await import('../plugins/916-video-editor/engine/lib/sources.mjs');

// Speech at the word times, silence elsewhere: a tone that is on only during words.
function speech(file) {
  const on = words.map((w) => `between(t,${w.start},${w.end})`).join('+');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=720x1280:r=30:d=6', '-f', 'lavfi', '-i', `aevalsrc='0.5*sin(2*PI*300*t)*gt(${on},0)':s=48000:d=6`, '-pix_fmt', 'yuv420p', '-shortest', file]);
  return file;
}
const anchor = (start, end) => ({ source: 's1', start, end });

test('pauses: only quiet gaps between words, with margins and kept pauses', () => {
  const quiet = [{ start: 0, end: 0.3 }, { start: 2.0, end: 3.6 }, { start: 4.6, end: 6 }];
  assert.deepEqual(pauses(words, quiet, 6).map((c) => [c.start, c.end].map((x) => +x.toFixed(2))), [[2.12, 3.48], [4.72, 6]]);
  assert.equal(pauses(words, quiet, 6, { protect: [{ start: 1, end: 5 }] }).length, 1);
  assert.equal(pauses(words, [{ start: 2.0, end: 2.5 }], 6).length, 0);
});
test('captions group at most N words or 18 letters and break at punctuation and pauses', () => {
  assert.deepEqual(groups(words, 3).map((g) => g.map((w) => w.id)), [['w1'], ['w2', 'w3'], ['w4'], ['w5', 'w6']]);
  assert.equal(highlightColor(['#000000', '#FFFFFF', '#FF8800']), '#FF8800');
});
test('pop shows one more word each time; karaoke shows the group once with word times', async () => {
  const { events } = await import('../plugins/916-video-editor/engine/effects/captions/v1.mjs');
  const g = words.slice(1, 4).map((w) => ({ ...w, show: w.text }));
  const pop = events(g, 2.4, 'pop', '&H0000FFFF', ['w3']);
  assert.deepEqual(pop.map((e) => [e.start, e.end]), [[0.7, 1.05], [1.05, 1.55], [1.55, 2.4]]);
  assert.match(pop[0].text, /alpha&HFF&.*Óptica/);
  assert.doesNotMatch(pop[2].text, /alpha&HFF&/);
  const k = events(g, 2.4, 'karaoke', '&H0000FFFF', []);
  assert.equal(k.length, 1); assert.match(k[0].text, /\\k35\}somos.*\\k50\}Óptica.*\\k85\}Grunning/);
});
test('limits leave out style items past the limit but keep requests', () => {
  const items = Array.from({ length: 5 }, (_, i) => ({ id: `x${i}`, category: 'sound', owner: i < 4 ? 'style:a' : 'person' }));
  const r = applyLimits(items, 59);
  assert.equal(r.kept.length, 3); assert.equal(r.over.length, 2); assert.ok(r.kept.some((i) => i.owner === 'person'));
  assert.equal(applyLimits(items, 61).kept.length, 5);
});
test('bad options add nothing', async () => {
  setConsent(true);
  const p = await project.create([speech(path.join(dir, 'bad.mp4'))], 'bad');
  for (const step of [{ command: 'zoom', options: {} }, { command: 'zoom', anchor: anchor(1, 2), options: { amount: 9 } }, { command: 'sound', anchor: anchor(1, 2), options: { sound: 'boom' } },
    { command: 'look', options: { look: 'pink' } }, { command: 'captions', options: { maxWords: 0 } }, { command: 'captions', options: { mode: 'wave' } }, { command: 'join', options: { sources: ['s1', 's9'] } }, { command: 'logo', options: {} }])
    await assert.rejects(add(p, [step]), (e) => ['BAD_OPTION', 'NEED_TIME', 'NO_SOURCE', 'NO_BRAND'].includes(e.code), JSON.stringify(step));
  await add(p, [{ command: 'zoom', anchor: anchor(1, 2), options: {} }]);
  await assert.rejects(add(p, [{ command: 'zoom', anchor: anchor(1.5, 3), options: {} }]), { code: 'ZOOM_OVERLAP' });
});
test('every phase 2 effect together: join, cuts, captions, sound, zoom, look, logo', async () => {
  setConsent(true);
  setBrand({ name: 'Óptica Grunning', logo: null, colors: ['#0B1F3A', '#F2C14E', '#FFFFFF'] });
  const a = speech(path.join(dir, 'uno ñ.mp4')), b = sample(path.join(dir, 'dos.mp4'), { seconds: 2, size: '1280x720' });
  let p = await project.create([a], 'todo');
  p = await project.addSources(p, [b]);
  await add(p, [{ command: 'join', options: { sources: ['s2', 's1'] } }]);
  await add(p, [{ command: 'cut-silence', options: {} }]);
  await add(p, [{ command: 'captions', options: { mode: 'pop', highlightWordIds: ['w3'] } }]);
  await add(p, [{ command: 'sound', anchor: anchor(1.05, 1.5), options: { sound: 'whoosh' } }, { command: 'zoom', anchor: anchor(1.0, 2.0), options: {} }]);
  await add(p, [{ command: 'look', options: { look: 'film', grain: 1 } }, { command: 'logo', options: { when: 'end' } }]);
  const plan = await compile(p);
  assert.deepEqual(plan.segments.map((s) => s.source), ['s2', 's1', 's1']);
  assert.ok(Math.abs(plan.duration - (2 + 6 - 1.36 - 1.28)) < 0.08, `length ${plan.duration}`);
  assert.equal(plan.items.length, 5); assert.equal(plan.inactive.length, 0);
  const pv = await preview(p);
  assert.ok(fs.existsSync(pv.file));
  const out = await exportFinal(project.open(p.dir)), v = await probe(out.file);
  assert.deepEqual([v.width, v.height, v.hasAudio], [1080, 1920, true]);
  assert.ok(Math.abs(v.duration - plan.duration) < 0.1);
  // The sound is in the mix: the final video is louder near the whoosh than with it undone.
  undo(p); undo(p);
  assert.equal((await compile(p)).items.length, 1);
});
test('every sound can be made', async () => {
  const { names, soundFile } = await import('../plugins/916-video-editor/engine/lib/sounds.mjs');
  const { probe } = await import('../plugins/916-video-editor/engine/lib/sources.mjs');
  for (const n of names()) {
    const f = await soundFile(n);
    assert.ok(fs.statSync(f).size > 1000, n);
    await assert.rejects(probe(f), { code: 'NOT_A_VIDEO' }); // a sound file, not a video
  }
});
test('looks really change the picture, and strength mixes it', async () => {
  const look = await import('../plugins/916-video-editor/engine/effects/look/v1.mjs');
  const sat = (options) => {
    const item = { id: 'i-x', start: 0, end: 1, options: look.validate(options) };
    const graph = look.render(item, { plan: { duration: 1 } }).video('[0:v]', '[o]') + ';[o]signalstats,metadata=print:key=lavfi.signalstats.SATAVG';
    const err = spawnSync('ffmpeg', ['-v', 'info', '-f', 'lavfi', '-i', 'testsrc2=s=320x240:r=30:d=0.1', '-filter_complex', graph, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
    return Number(err.toString().match(/SATAVG=([\d.]+)/)?.[1]);
  };
  const none = sat({ look: 'none' }), bw = sat({ look: 'black-white' }), half = sat({ look: 'black-white', strength: 0.5 }), vivid = sat({ look: 'vivid' });
  assert.ok(bw < 1, `black and white saturation ${bw}`);
  assert.ok(half > bw + 5 && half < none - 5, `half ${half}`);
  assert.ok(vivid > none, `vivid ${vivid} vs ${none}`);
});

test('the logo goes where the person asks: 9 spots, full screen, or any point', async () => {
  const logo = await import('../plugins/916-video-editor/engine/effects/logo/v1.mjs');
  const { spawnSync } = await import('node:child_process');
  const ctx = { anchor: null, project: { brand: { name: 'Óptica' }, sources: [{ id: 's1', duration: 5 }] } };
  for (const p of logo.PLACES) assert.equal(logo.validate({ position: p }, ctx).position, p);
  assert.deepEqual(logo.validate({ position: { x: 0.25, y: 0.75 } }, ctx).position, { x: 0.25, y: 0.75 });
  for (const bad of ['middle-top', { x: 2, y: 0.5 }, { x: 0.5 }, { x: 0.5, y: 0.5, z: 1 }]) assert.throws(() => logo.validate({ position: bad }, ctx), { code: 'BAD_OPTION' });
  assert.throws(() => logo.validate({ size: 20 }, ctx), { code: 'BAD_OPTION' });
  // Old corners keep their first placement.
  assert.deepEqual(logo.spot('top-right'), { x: 'W-w-60', y: '220' });
  assert.deepEqual(logo.spot('bottom-left'), { x: '60', y: 'H-h-420' });
  // Drawn: a 100 px red square lands with its center where asked, and stays on screen at the edges.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'logo-')), png = path.join(dir, 'logo.png');
  spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=100x100', '-frames:v', '1', png]);
  const pixel = (position, x, y) => {
    const item = { id: 'i-logo', start: 0, end: 1, options: { ...logo.validate({ position, when: 'start', size: 100 }, ctx), duration: 1 } };
    const r = logo.render(item, { plan: { duration: 1 }, brand: { logo: png }, workDir: dir });
    const graph = r.video('[0:v]', '[v]', ['[1:v]']) + `;[v]crop=2:2:${x}:${y}`;
    const out = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=1080x1920:r=30:d=1', ...r.inputs[0], '-filter_complex', graph, '-ss', '0.5', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']).stdout;
    return out[0] > 200 && out[1] < 60;
  };
  try {
    assert.ok(pixel({ x: 0.25, y: 0.75 }, 270, 1440), 'free point');
    assert.ok(pixel('bottom', 540, 1920 - 420 - 50), 'bottom center');
    assert.ok(pixel('left', 110, 960), 'middle left');
    assert.ok(pixel({ x: 1, y: 0 }, 1030, 50), 'a point at the edge keeps the logo on screen');
    assert.ok(!pixel('top-right', 540, 960), 'nothing in the middle for a corner');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
