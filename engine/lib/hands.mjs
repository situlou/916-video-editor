// Finds the open hand in a moment of a source, in 1080x1920 pixels, with MediaPipe.
import path from 'node:path';
import fs from 'node:fs';
import { part } from './cache.mjs';
import { run } from './run.mjs';
import { readJson } from './files.mjs';
import { ENGINE, python, modelsDir } from './paths.mjs';
import { prepare } from './sources.mjs';
import { fail } from './errors.mjs';

export async function findHand(project, sourceId, start, end) {
  const source = project.sources.find((s) => s.id === sourceId);
  const model = path.join(modelsDir(), 'hand_landmarker.task');
  if (!fs.existsSync(model)) fail('MODEL_MISSING', 'The hand model is not installed. Run the installer again.');
  const video = await prepare(project, source);
  const file = await part(project, 'hand', { video: path.basename(video), start, end, v: 1 }, '.json', (target) =>
    run(python(), [path.join(ENGINE, 'python', 'hands.py'), video, model, start.toFixed(3), end.toFixed(3), target]));
  const { samples, found } = readJson(file);
  if (!samples || found.length / samples < 0.4) fail('HAND_NOT_FOUND', 'No hand is clearly visible at this moment.', { samples, found: found.length });
  // A short average removes small jumps between samples.
  return found.map((f, i) => {
    const near = found.slice(Math.max(0, i - 1), i + 2);
    const avg = (k) => Math.round(near.reduce((n, x) => n + x[k], 0) / near.length);
    return [f[0], avg(1), avg(2), avg(3)];
  });
}
// Position at a time, between the nearest samples; before or after them, the nearest one.
export function handAt(track, t) {
  if (t <= track[0][0]) return track[0];
  for (let i = 1; i < track.length; i++) if (t <= track[i][0]) {
    const [a, b] = [track[i - 1], track[i]], k = (t - a[0]) / (b[0] - a[0] || 1);
    return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
  }
  return track.at(-1);
}
