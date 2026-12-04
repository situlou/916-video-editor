// A number that counts up to its value, with a short label.
import { BOX, card, textLines, wrap, formatNumber, decimalsOf, easeOut, step, esc, fitSize } from '../lib/draw.mjs';
import { fail } from '../lib/errors.mjs';
export function check(d) {
  if (!Number.isFinite(d?.value)) fail('BAD_DATA', 'counter needs a number in value.');
  if (typeof d.label !== 'string' || !d.label.trim()) fail('BAD_DATA', 'counter needs a label that says what the number is.');
  return { value: d.value, label: d.label.trim(), prefix: String(d.prefix ?? ''), suffix: String(d.suffix ?? ''), locale: String(d.locale ?? 'es-ES') };
}
export function draw(d, { t, duration, p }) {
  const label = wrap(d.label, 54, BOX.w - 100, 2), h = 300 + label.length * 64;
  const v = d.value * easeOut(step(t, 0.15, Math.min(1.2, duration / 2)));
  const shown = `${d.prefix}${formatNumber(v, decimalsOf(d.value), d.locale)}${d.suffix}`, size = fitSize(`${d.prefix}${formatNumber(d.value, decimalsOf(d.value), d.locale)}${d.suffix}`, 190, BOX.w - 100, 80);
  return { h, body: `<g transform="translate(${BOX.x} 0)">${card(BOX.w, h, p.card)}`
    + `<text x="${BOX.w / 2}" y="${70 + size * 0.85}" font-size="${size}" font-weight="900" fill="${p.accent}" text-anchor="middle" font-family="Brand, Arial, sans-serif">${esc(shown)}</text>`
    + textLines(label, { x: BOX.w / 2, y: 120 + size, size: 54, color: p.text, anchor: 'middle' }) + '</g>' };
}
