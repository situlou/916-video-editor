import fs from 'node:fs';
import path from 'node:path';
import { compile } from './compile.mjs';
import { renderPicture } from './render.mjs';
import { ffmpeg } from './run.mjs';
import { probe } from './sources.mjs';
import { hashFile } from './files.mjs';
import { nextName } from './cache.mjs';
import { fail } from './errors.mjs';

const sameSources = async (project) => { for (const s of project.sources) if (!fs.existsSync(s.path) || await hashFile(s.path) !== s.hash) fail('SOURCE_CHANGED', `This video moved or changed after the project started: ${s.path}`); };
export async function exportFinal(project) {
  await sameSources(project);
  const plan = await compile(project), dir = path.join(project.dir, 'final');
  // Infographics still waiting for data appear only in previews.
  const waiting = plan.items.filter((i) => i.options?.missing);
  plan.items = plan.items.filter((i) => !i.options?.missing);
  plan.inactive = [...plan.inactive, ...waiting.map((i) => ({ id: i.id, command: i.command, reason: 'It has no data yet.' }))];
  const picture = await renderPicture(project, plan);
  const target = path.join(dir, nextName(dir, 'final', '.mp4')), tmp = `${target}.part.mp4`;
  const norm = 'loudnorm=I=-14:TP=-1.5:LRA=11';
  const m = JSON.parse((await ffmpeg(['-i', picture, '-af', `${norm}:print_format=json`, '-f', 'null', '-'])).err.match(/\{[^{}]*\}/g).at(-1));
  const sound = Number.isFinite(Number(m.input_i)) ? `${norm}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=48000` : 'anull';
  try {
    await ffmpeg(['-v', 'error', '-i', picture, '-af', sound, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', tmp]);
    const p = await probe(tmp);
    if (p.width !== 1080 || p.height !== 1920 || !p.hasAudio || Math.abs(p.duration - plan.duration) > 0.1) fail('EXPORT_CHECK', 'The final video did not pass its checks.', p);
    await sameSources(project);
    fs.renameSync(tmp, target);
  } finally { fs.rmSync(tmp, { force: true }); }
  return { file: target, duration: plan.duration, inactive: plan.inactive };
}
