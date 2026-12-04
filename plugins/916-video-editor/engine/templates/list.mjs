// A list of 2 to 5 points that appear one after another.
import { BOX, card, textLines, wrap, step, backOut, clamp } from '../lib/draw.mjs';
import { fail } from '../lib/errors.mjs';
export function check(d) {
  const items = d?.items;
  if (!Array.isArray(items) || items.length < 2 || items.length > 5 || items.some((x) => typeof x !== 'string' || !x.trim())) fail('BAD_DATA', 'list needs 2 to 5 items of text.');
  return { title: d.title ? String(d.title) : '', items: items.map((x) => x.trim()) };
}
export function draw(d, { t, duration, p, reveal = [] }) {
  const rows = d.items.map((x) => wrap(x, 50, BOX.w - 200, 2)), title = d.title ? wrap(d.title, 60, BOX.w - 100, 2) : [];
  let y = 60 + title.length * 72, body = textLines(title, { x: 50, y: 60 + 52, size: 60, color: p.accent, weight: 900 });
  const gap = Math.min(0.5, (duration - 1) / d.items.length);
  rows.forEach((lines, i) => {
    const a = backOut(step(t, reveal[i] ?? 0.3 + i * gap)), rowH = 40 + lines.length * 58;
    body += `<g opacity="${clamp(a * 2).toFixed(3)}" transform="translate(${(1 - a) * 60} ${y})"><circle cx="85" cy="${rowH / 2}" r="34" fill="${p.accent}"/>`
      + `<text x="85" y="${rowH / 2 + 15}" font-size="42" font-weight="900" fill="${p.onAccent}" text-anchor="middle" font-family="Brand, Arial, sans-serif">${i + 1}</text>`
      + textLines(lines, { x: 145, y: rowH / 2 + 18 - (lines.length - 1) * 29, size: 50, color: p.text }) + '</g>';
    y += rowH + 14;
  });
  const h = y + 40;
  return { h, body: `<g transform="translate(${BOX.x} 0)">${card(BOX.w, h, p.card)}${body}</g>` };
}
