import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { recolor } from '../plugins/916-video-editor/engine/lib/recolor.mjs';
import { handAt } from '../plugins/916-video-editor/engine/lib/hands.mjs';
import { checkSvg } from '../plugins/916-video-editor/engine/lib/svg-check.mjs';
import { root } from './helpers.mjs';
const brand = ['#0B1F3A', '#F2C14E', '#FFFFFF'];
const colorsIn = (s) => new Set(s.match(/#[0-9A-Fa-f]{6}\b/g).map((c) => c.toUpperCase()));
test('objects take the brand colors and keep white shines and black shadows', () => {
  const out = recolor('<svg><rect fill="#111827"/><rect fill="#93C5FD"/><path stroke="#fff"/><ellipse fill="#000"/></svg>', brand);
  assert.match(out, /fill="#0B1F3A"/); assert.match(out, /fill="#F2C14E"/);
  assert.match(out, /stroke="#fff"/); assert.match(out, /fill="#000"/);
  assert.match(recolor('<svg><path fill="#EF4444"/></svg>', brand), /#F2C14E/);
});
test('shades that share a brand color stay different', () => {
  const out = recolor('<svg><circle fill="#B45309"/><circle fill="#F59E0B"/><circle fill="#FBBF24"/><circle fill="#D97706"/></svg>', brand);
  assert.equal(colorsIn(out).size, 4);
});
test('every library object can be recolored and still passes the check', () => {
  const dir = path.join(root, 'plugins/916-video-editor/engine/objects');
  for (const f of fs.readdirSync(dir)) checkSvg(recolor(fs.readFileSync(path.join(dir, f), 'utf8'), brand));
  assert.equal(recolor('<svg><rect fill="#123456"/></svg>', ['#FFFFFF', '#FAFAFA', '#F5F5F5']), '<svg><rect fill="#123456"/></svg>');
});
test('the hand position moves smoothly between samples', () => {
  const track = [[1, 100, 1000, 80], [1.1, 200, 900, 80]];
  assert.deepEqual(handAt(track, 1.05).slice(1).map(Math.round), [150, 950, 80]);
  assert.deepEqual(handAt(track, 0), track[0]); assert.deepEqual(handAt(track, 5), track[1]);
});
