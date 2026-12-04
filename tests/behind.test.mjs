// Needs the Python environment and models. Set VIDEO916_TEST_PYTHON and VIDEO916_TEST_MODELS, or these tests are skipped.
// VIDEO916_TEST_PERSON may name a short video with a person, for the full check.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isolate, sample, root } from './helpers.mjs';
const dir = isolate();
process.env.VIDEO916_EFFECTS = path.join(root, 'plugins/916-video-editor/engine/effects');
const py = process.env.VIDEO916_TEST_PYTHON, models = process.env.VIDEO916_TEST_MODELS, person = process.env.VIDEO916_TEST_PERSON;
const ready = Boolean(py && models && fs.existsSync(py) && fs.existsSync(path.join(models, 'selfie_segmenter.tflite')));
if (ready) {
  process.env.VIDEO916_PYTHON = py;
  fs.mkdirSync(path.join(process.env.VIDEO916_HOME, 'models'), { recursive: true });
  for (const f of fs.readdirSync(models)) fs.copyFileSync(path.join(models, f), path.join(process.env.VIDEO916_HOME, 'models', f));
}
const project = await import('../plugins/916-video-editor/engine/lib/project.mjs');
const { add, read } = await import('../plugins/916-video-editor/engine/lib/recipe.mjs');
const { compile } = await import('../plugins/916-video-editor/engine/lib/compile.mjs');
const { preview } = await import('../plugins/916-video-editor/engine/lib/preview.mjs');
const { setConsent } = await import('../plugins/916-video-editor/engine/lib/profile.mjs');
const { layout } = await import('../plugins/916-video-editor/engine/effects/behind-letter/v1.mjs');
setConsent(true);
const w = (...t) => t.map((text) => ({ text, at: 0 }));

test('big text sits above the head, with its lower part behind it, inside the frame', () => {
  for (const words of [w('HOLA'), w('CALIDAD'), w('MUY', 'BUENO'), w('LO', 'MEJOR', 'HOY')]) {
    const { lines, size, baselines } = layout(words, 480);
    assert.ok(size >= 150 && size <= 380, `size ${size}`);
    assert.ok(baselines.at(-1) > 480 && baselines.at(-1) - size * 0.72 < 480, 'the head covers part of the last line');
    assert.ok(baselines[0] - size * 0.72 >= 149, 'below the top margin');
    assert.equal(lines.length, baselines.length);
  }
  assert.ok(layout(w('HOLA'), 40).baselines[0] - 0.72 * layout(w('HOLA'), 40).size >= 149, 'a head near the top keeps the margin');
});
test('more than 3 words is refused and adds nothing', async () => {
  const p = await project.create([sample(path.join(dir, 'w.mp4'))], 'words');
  await assert.rejects(add(p, [{ command: 'behind-letter', anchor: { source: 's1', start: 0.2, end: 1 }, options: { text: 'uno dos tres cuatro' } }]), { code: 'TOO_MANY_WORDS' });
  assert.equal(read(p).steps.length, 0);
});
test('no person: the effect explains and adds nothing', { skip: !ready && 'Python and models are not set' }, async () => {
  const p = await project.create([sample(path.join(dir, 'empty.mp4'), { seconds: 3 })], 'empty');
  await assert.rejects(add(p, [{ command: 'behind-letter', anchor: { source: 's1', start: 0.5, end: 1.5 }, options: { text: 'hola' } }]), { code: 'NO_PERSON' });
  assert.equal(read(p).steps.length, 0);
});
test('with a person: one gray mask per frame and a preview', { skip: !(ready && person && fs.existsSync(person)) && 'no person video given' }, async () => {
  const copy = path.join(dir, 'persona ñ.mp4'); fs.copyFileSync(person, copy);
  const p = await project.create([copy], 'person');
  await add(p, [{ command: 'behind-letter', anchor: { source: 's1', start: 0.5, end: 1.5 }, options: { text: 'hola' } }, { command: 'zoom', anchor: { source: 's1', start: 0.4, end: 2 }, options: {} }]);
  assert.equal((await compile(p)).items.length, 2);
  await preview(p);
  const masks = fs.readdirSync(path.join(p.dir, 'cache')).find((n) => n.startsWith('mask-'));
  const pngs = fs.readdirSync(path.join(p.dir, 'cache', masks)).filter((n) => n.endsWith('.png'));
  assert.equal(pngs.length, 45);
});
