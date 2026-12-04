import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { trim, clean } from '../plugins/916-video-editor/engine/lib/cache.mjs';

const project = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cache-'));
  fs.mkdirSync(path.join(dir, 'cache')); fs.mkdirSync(path.join(dir, 'previews')); fs.mkdirSync(path.join(dir, 'final'));
  return { dir };
};
const put = (p, name, ageSeconds, dir = false) => {
  const f = path.join(p.dir, name);
  if (dir) { fs.mkdirSync(f, { recursive: true }); fs.writeFileSync(path.join(f, '0001.png'), 'x'); } else fs.writeFileSync(f, 'x'.repeat(1000));
  const t = new Date(Date.now() - ageSeconds * 1000); fs.utimesSync(f, t, t);
};
const names = (p) => fs.readdirSync(path.join(p.dir, 'cache')).sort();

test('only the pieces of the last 2 renders stay in the cache', () => {
  const p = project();
  for (const [n, age] of [['picture-a.mov', 500], ['picture-b.mov', 300], ['picture-c.mov', 10], ['base-a.mov', 500], ['words-a.json', 900], ['prepared-a.mov', 900]]) put(p, `cache/${n}`, age);
  put(p, 'cache/mask-0a', 500, true); put(p, 'cache/draw-0b', 200, true); put(p, 'cache/draw-0c', 5, true);
  trim(p, Date.now() - 400 * 1000); // an earlier render
  trim(p, Date.now() - 20 * 1000); // this render
  assert.deepEqual(names(p), ['base-a.mov', 'draw-0b', 'draw-0c', 'picture-b.mov', 'picture-c.mov', 'prepared-a.mov', 'renders.json', 'words-a.json']);
});

test('clean frees the cache and previews, and keeps the transcript, recipe, and final videos', () => {
  const p = project();
  put(p, 'cache/picture-a.mov', 1); put(p, 'cache/words-a.json', 1); put(p, 'cache/mask-0a', 1, true); put(p, 'previews/preview-001.mp4', 1);
  put(p, 'final/final-001.mp4', 1); put(p, 'recipe.json', 1);
  const r = clean(p);
  assert.deepEqual(names(p), ['words-a.json']);
  assert.deepEqual(fs.readdirSync(path.join(p.dir, 'previews')), []);
  assert.ok(fs.existsSync(path.join(p.dir, 'final', 'final-001.mp4')) && fs.existsSync(path.join(p.dir, 'recipe.json')));
  assert.equal(typeof r.freedMB, 'number');
});
