import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isolate, sample, root } from './helpers.mjs';
const dir = isolate();
process.env.VIDEO916_EFFECTS = path.join(root, 'plugins/916-video-editor/engine/effects');
fs.writeFileSync(path.join(dir, 'words.json'), JSON.stringify([{ id: 'w1', text: 'Hola', start: 0.3, end: 0.8, confidence: 0.9 }, { id: 'w2', text: 'precio', start: 1.2, end: 1.8, confidence: 0.9 }]));
process.env.VIDEO916_FAKE_WORDS = path.join(dir, 'words.json');
const project = await import('../plugins/916-video-editor/engine/lib/project.mjs');
const { add, undo, read, replay } = await import('../plugins/916-video-editor/engine/lib/recipe.mjs');
const { compile } = await import('../plugins/916-video-editor/engine/lib/compile.mjs');
const { preview } = await import('../plugins/916-video-editor/engine/lib/preview.mjs');
const styles = await import('../plugins/916-video-editor/engine/lib/styles.mjs');
const { setBrand } = await import('../plugins/916-video-editor/engine/lib/brand.mjs');
const { setConsent } = await import('../plugins/916-video-editor/engine/lib/profile.mjs');
setConsent(true);
const anchor = (start, end) => ({ source: 's1', start, end });
const now = (p) => replay(read(p).steps).map((i) => `${i.owner.startsWith('style:') ? i.owner.split('-')[0] : 'person'}:${i.command}`).sort();
let n = 0;
const fresh = async () => project.create([sample(path.join(dir, `v${++n}.mp4`), { seconds: 3 })], `p${n}`);

test('every style file is valid and uses only existing effects', () => {
  assert.deepEqual(styles.list().sort(), ['clean', 'infographic', 'mystery', 'sales', 'vintage']);
  for (const name of styles.list()) {
    const s = styles.load(name);
    for (const c of [...Object.keys(s.whole), ...Object.keys(s.moments)]) assert.ok(fs.existsSync(path.join(root, 'plugins/916-video-editor/engine/effects', c, 'v1.mjs')), `${name}: ${c}`);
  }
  for (const n of ['clean', 'mystery', 'vintage', 'sales']) assert.ok('cut-silence' in styles.load(n).whole, `${n} cuts pauses`);
  assert.deepEqual(Object.keys(styles.load('mystery').whole), ['cut-silence', 'captions', 'color-pop']);
  assert.ok('slow-motion' in styles.load('mystery').moments);
  assert.deepEqual(Object.keys(styles.load('vintage').whole), ['cut-silence', 'captions', 'collage-halftone']);
  assert.deepEqual(styles.load('sales').moments.zoom.options.center, { x: 0.5, y: 0.4 });
  assert.equal(styles.load('sales').whole.captions.mode, 'pop');
  assert.throws(() => styles.load('rainbow'), { code: 'UNKNOWN_STYLE' });
});
test('a style needs the brand first', async () => {
  const p = await fresh();
  await assert.rejects(styles.apply(p, { style: 'clean' }), { code: 'BRAND_NEEDED' });
  assert.equal(read(p).steps.length, 0);
});
test('switching style keeps the person steps; undo brings the old style back', async () => {
  setBrand({ name: 'Óptica Grunning', logo: null, colors: ['#0B1F3A', '#F2C14E', '#FFFFFF'] });
  const p = await fresh();
  await styles.apply(p, { style: 'sales', steps: [{ command: 'price-pop', anchor: anchor(1.2, 1.8), options: { now: '$59.900', before: '$89.900' } }, { command: 'object', anchor: anchor(0.3, 0.8), options: { name: 'glasses' } }] });
  await add(p, [{ command: 'zoom', anchor: anchor(1, 2), options: {} }]);
  const sales = ['person:zoom', 'style:sales:captions', 'style:sales:cut-silence', 'style:sales:object', 'style:sales:price-pop'];
  assert.deepEqual(now(p), sales);
  await styles.apply(p, { style: 'infographic', steps: [{ command: 'sound', anchor: anchor(0.3, 0.4) }] });
  assert.deepEqual(now(p), ['person:zoom', 'style:infographic:captions', 'style:infographic:cut-silence', 'style:infographic:sound']);
  undo(p);
  assert.deepEqual(now(p), sales);
});
test('a style keeps what the person already chose and honors their requests', async () => {
  const p = await fresh();
  await add(p, [{ command: 'captions', options: { mode: 'karaoke' } }]);
  await styles.apply(p, { style: 'sales', steps: [{ command: 'object', anchor: anchor(0.3, 0.8), options: { name: 'star' } }] });
  const items = replay(read(p).steps);
  assert.equal(items.filter((i) => i.command === 'captions').length, 1);
  assert.equal(items.find((i) => i.command === 'captions').options.mode, 'karaoke');
});
test('a style refuses effects it does not use and more moments than it allows', async () => {
  const p = await fresh();
  await assert.rejects(styles.apply(p, { style: 'clean', steps: [{ command: 'zoom', anchor: anchor(1, 2) }] }), { code: 'NOT_IN_STYLE' });
  const four = [0.2, 0.9, 1.6, 2.3].map((t) => ({ command: 'object', anchor: anchor(t, t + 0.5), options: { name: 'star' } }));
  await assert.rejects(styles.apply(p, { style: 'sales', steps: four }), { code: 'STYLE_LIMIT' });
  await assert.rejects(styles.apply(p, { style: 'sales', steps: [{ command: 'price-pop', anchor: anchor(9, 10), options: { now: '$10' } }] }), { code: 'BAD_TIME' });
  await assert.rejects(styles.apply(p, { style: 'sales', steps: [{ command: 'price-pop', anchor: anchor(1, 2), options: { now: 'barato' } }] }), { code: 'BAD_DATA' });
  assert.equal(read(p).steps.length, 0);
});
