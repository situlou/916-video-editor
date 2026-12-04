// 2 to 5 bars that grow to their values.
import { BOX, card, textLines, wrap, formatNumber, decimalsOf, easeOut, step, fitSize, esc } from '../lib/draw.mjs';
import { fail } from '../lib/errors.mjs';
export function check(d) {
  const bars = d?.bars;
  if (!Array.isArray(bars) || bars.length < 2 || bars.length > 5 || bars.some((b) => typeof b?.label !== 'string' || !b.label.trim() || !Number.isFinite(b.value) || b.value < 0)) fail('BAD_DATA', 'bar needs 2 to 5 bars, each with a label and a number of 0 or more.');
  return { title: d.title ? String(d.title) : '', bars: bars.map((b) => ({ label: b.label.trim(), value: b.value })), suffix: String(d.suffix ?? ''), locale: String(d.locale ?? 'es-ES') };
}
export function draw(d, { t, p, reveal = [] }) {
  const title = d.title ? wrap(d.title, 56, BOX.w - 100, 2) : [], max = Math.max(...d.bars.map((b) => b.value)) || 1;
  let y = 50 + title.length * 66, body = textLines(title, { x: 50, y: 50 + 48, size: 56, color: p.accent, weight: 900 });
  d.bars.forEach((b, i) => {
    const g = easeOut(step(t, reveal[i] ?? 0.25 + i * 0.15, 0.8)), w = Math.max(8, (BOX.w - 300) * b.value / max * g);
    body += `<g transform="translate(0 ${y})">` + textLines([b.label], { x: 50, y: 40, size: fitSize(b.label, 42, BOX.w - 100), color: p.text, weight: 600 })
      + `<rect x="50" y="58" width="${w.toFixed(1)}" height="64" rx="16" fill="${i === 0 ? p.accent : p.second}"/>`
      + `<text x="${(66 + w).toFixed(1)}" y="106" font-size="46" font-weight="900" fill="${p.text}" font-family="Brand, Arial, sans-serif">${esc(formatNumber(b.value * g, decimalsOf(b.value), d.locale) + d.suffix)}</text></g>`;
    y += 140;
  });
  const h = y + 30;
  return { h, body: `<g transform="translate(${BOX.x} 0)">${card(BOX.w, h, p.card)}${body}</g>` };
}
