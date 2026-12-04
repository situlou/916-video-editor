import test from 'node:test';
import assert from 'node:assert/strict';
import * as t from '../plugins/916-video-editor/engine/lib/timeline.mjs';
const src = [{ id: 's1', duration: 100 }, { id: 's2', duration: 100 }];
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.04, `${a} is not ${b}`);
test('2:50 in a preview maps through join, cut, and slow motion', () => {
  const g = t.build(src, { cuts: [{ source: 's1', start: 10, end: 20 }], slows: [{ source: 's2', start: 40, end: 50, speed: 0.5 }] });
  near(t.length(g), 200);
  const m = t.toSource(g, 170);
  assert.equal(m.source, 's2'); near(m.time, 70);
  near(t.toFinal(g, m.source, m.time), 170);
});
test('a cut moment has no final time', () => {
  const g = t.build(src.slice(0, 1), { cuts: [{ source: 's1', start: 10, end: 20 }] });
  assert.equal(t.toFinal(g, 's1', 15), null);
  assert.equal(t.rangeToFinal(g, { source: 's1', start: 12, end: 18 }), null);
  near(t.rangeToFinal(g, { source: 's1', start: 8, end: 15 }).end, 10);
});
test('time outside the video is not found', () => assert.equal(t.toSource(t.build(src), 999), null));
