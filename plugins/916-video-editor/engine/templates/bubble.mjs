// One speech or thought bubble with short text.
import { BOX, textLines, wrap } from '../lib/draw.mjs';
import { fail } from '../lib/errors.mjs';
export function check(d) {
  if (typeof d?.text !== 'string' || !d.text.trim()) fail('BAD_DATA', 'bubble needs text.');
  return { text: d.text.trim(), kind: d.kind === 'thought' ? 'thought' : 'speech' };
}
export function draw(d, { p }) {
  const lines = wrap(d.text, 60, BOX.w - 160, 4), h = 80 + lines.length * 70, tail = d.kind === 'thought'
    ? `<circle cx="${BOX.x + 220}" cy="${h + 40}" r="26" fill="#FFFFFF"/><circle cx="${BOX.x + 180}" cy="${h + 95}" r="15" fill="#FFFFFF"/>`
    : `<path d="M${BOX.x + 170} ${h - 4} L${BOX.x + 150} ${h + 90} L${BOX.x + 290} ${h - 4} Z" fill="#FFFFFF"/>`;
  return { h: h + 100, body: `<rect x="${BOX.x}" y="0" width="${BOX.w}" height="${h}" rx="${d.kind === 'thought' ? 90 : 44}" fill="#FFFFFF" stroke="${p.accent}" stroke-width="8"/>${tail}`
    + textLines(lines, { x: BOX.x + BOX.w / 2, y: 40 + 52, size: 60, color: '#111111', weight: 800, anchor: 'middle', gap: 1.17 }) };
}
