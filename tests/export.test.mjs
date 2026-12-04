import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isolate, sample } from './helpers.mjs';
const dir = isolate();
const project = await import('../plugins/916-video-editor/engine/lib/project.mjs');
const { add } = await import('../plugins/916-video-editor/engine/lib/recipe.mjs');
const { preview, moment } = await import('../plugins/916-video-editor/engine/lib/preview.mjs');
const { exportFinal } = await import('../plugins/916-video-editor/engine/lib/export.mjs');
const { probe } = await import('../plugins/916-video-editor/engine/lib/sources.mjs');
const { hashFile } = await import('../plugins/916-video-editor/engine/lib/files.mjs');
test('previews and exports joined videos without changing them', async () => {
  const a = sample(path.join(dir, 'vídeo uno.mp4')), b = sample(path.join(dir, "b's clip.mp4"), { size: '640x360', audio: false });
  const before = [await hashFile(a), await hashFile(b)];
  let p = await project.create([a, b], 'Mi prueba');
  await add(p, [{ command: 'cutter', options: { cuts: [{ source: 's1', start: 0.5, end: 1 }], slows: [{ source: 's2', start: 1, end: 2, speed: 0.4 }] } }]);
  await preview(p); p = project.open(p.dir);
  assert.equal(moment(p, 1).source, 's1'); assert.equal(moment(p, 3).source, 's2');
  assert.throws(() => moment(p, 60), { code: 'TIME_OUTSIDE' });
  const out = await exportFinal(p), v = await probe(out.file);
  assert.deepEqual([v.width, v.height, v.hasAudio], [1080, 1920, true]);
  assert.ok(Math.abs(v.duration - 5) < 0.1, `length ${v.duration}`);
  const again = await exportFinal(p); assert.notEqual(again.file, out.file);
  assert.deepEqual([await hashFile(a), await hashFile(b)], before);
});
test('a changed source stops the export', async () => {
  const a = sample(path.join(dir, 'c.mp4')); const p = await project.create([a], 'changed');
  fs.appendFileSync(a, 'x');
  await assert.rejects(exportFinal(p), { code: 'SOURCE_CHANGED' });
});
test('a file that is not a video is refused', async () => {
  const f = path.join(dir, 'x.mp4'); fs.writeFileSync(f, 'no');
  await assert.rejects(project.create([f], 'bad'), { code: 'NOT_A_VIDEO' });
});
