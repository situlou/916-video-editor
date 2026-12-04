// Calls the person cutout script for one range, and caches the result.
import fs from 'node:fs';
import path from 'node:path';
import { part, touch } from './cache.mjs';
import { run } from './run.mjs';
import { readJson, hashText } from './files.mjs';
import { ENGINE, python, modelsDir } from './paths.mjs';
import { fail } from './errors.mjs';

const model = () => {
  const file = path.join(modelsDir(), 'selfie_segmenter.tflite');
  return fs.existsSync(file) ? file : fail('MODEL_MISSING', 'The person-cutout model is not installed. Run the installer again.');
};
// Quick check, 10 frames per second: is a person visible for most of the range?
export async function checkPerson(project, video, start, end) {
  const file = await part(project, 'person', { video: path.basename(video), start, end, v: 1 }, '.json', (t) =>
    run(python(), [path.join(ENGINE, 'python', 'matte.py'), video, model(), start.toFixed(4), end.toFixed(4), t]));
  const r = readJson(file);
  if (!r.frames || r.person / r.frames < 0.6) fail('NO_PERSON', 'No person is clearly visible at this moment, so the text cannot go behind them.', r);
  return r;
}
// One gray mask per frame at 30 fps. Returns the folder and the usual top of the head, in pixels.
export async function masks(project, video, start, end) {
  const dir = path.join(project.dir, 'cache', `mask-${hashText(JSON.stringify({ video: path.basename(video), start, end, v: 1 }))}`);
  const info = path.join(dir, 'info.json');
  if (fs.existsSync(info)) touch(dir);
  if (!fs.existsSync(info)) {
    fs.rmSync(dir, { recursive: true, force: true });
    const tmp = `${dir}.json`;
    await run(python(), [path.join(ENGINE, 'python', 'matte.py'), video, model(), start.toFixed(4), end.toFixed(4), tmp, dir]);
    fs.renameSync(tmp, info);
  }
  return { dir, ...readJson(info) };
}
