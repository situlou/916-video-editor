import test from 'node:test';
import assert from 'node:assert/strict';
import { isolate, fakeProject } from './helpers.mjs';
isolate();
const { add, undo, read, replay } = await import('../plugins/916-video-editor/engine/lib/recipe.mjs');
const { compile } = await import('../plugins/916-video-editor/engine/lib/compile.mjs');
const { load } = await import('../plugins/916-video-editor/engine/lib/effects.mjs');
const anchor = { source: 's1', start: 1, end: 2 };
test('add, replace, remove, and undo', async () => {
  const p = fakeProject(isolate());
  const [a] = await add(p, [{ command: 'mark', anchor, options: { text: 'one', color: 'red' } }]);
  await add(p, [{ replaces: a.id, options: { text: 'two' } }]);
  assert.deepEqual(replay(read(p).steps)[0].options, { text: 'two', color: 'red' });
  await add(p, [{ replaces: a.id, remove: true }]);
  assert.equal(replay(read(p).steps).length, 0);
  undo(p); undo(p);
  assert.equal(replay(read(p).steps)[0].options.text, 'one');
  undo(p);
  assert.throws(() => undo(p), { code: 'NOTHING_TO_UNDO' });
});
test('a failed step adds nothing', async () => {
  const p = fakeProject(isolate());
  await assert.rejects(add(p, [{ command: 'mark', options: {} }, { command: 'mark', options: { bad: true } }]));
  assert.equal(read(p).steps.length, 0);
  await assert.rejects(add(p, [{ command: 'nope', options: {} }]), { code: 'UNKNOWN_EFFECT' });
  await assert.rejects(load('mark', 9), { code: 'EFFECT_VERSION_MISSING' });
});
test('changing one item keeps the others equal', async () => {
  const p = fakeProject(isolate());
  const s = await add(p, [1, 2, 3].map((n) => ({ command: 'mark', anchor: { ...anchor, start: n, end: n + 1 }, options: { n } })));
  const before = (await compile(p)).items;
  await add(p, [{ replaces: s[1].id, options: { n: 99 } }]);
  const after = (await compile(p)).items;
  assert.deepEqual(after[0], before[0]); assert.deepEqual(after[2], before[2]); assert.equal(after[1].options.n, 99);
});
test('a new style replaces the old style, keeps the person, and undo restores it', async () => {
  const p = fakeProject(isolate());
  await add(p, [{ command: 'mark', options: { n: 1 } }, { command: 'mark', options: { n: 2 } }], { owner: 'style:a' });
  await add(p, [{ command: 'mark', options: { n: 'logo' } }]);
  await add(p, [{ command: 'mark', options: { n: 3 } }], { owner: 'style:b' });
  assert.deepEqual(replay(read(p).steps).map((i) => i.options.n), ['logo', 3]);
  undo(p);
  assert.deepEqual(replay(read(p).steps).map((i) => i.options.n), [1, 2, 'logo']);
});
test('a cut moment becomes inactive and is reported', async () => {
  const p = fakeProject(isolate());
  await add(p, [{ command: 'mark', anchor, options: {} }]);
  await add(p, [{ command: 'cutter', options: { cuts: [{ source: 's1', start: 0.5, end: 3 }] } }]);
  const plan = await compile(p);
  assert.equal(plan.items.length, 0); assert.equal(plan.inactive.length, 1);
});
