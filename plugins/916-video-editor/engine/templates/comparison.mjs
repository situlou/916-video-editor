// Two things, one above the other. With two numbers, bars show their size.
import { BOX, card, textLines, wrap, formatNumber, decimalsOf, easeOut, step, fitSize, esc } from '../lib/draw.mjs';
import { fail } from '../lib/errors.mjs';
const side = (s, name) => {
  if (!s || typeof s.label !== 'string' || !s.label.trim()) fail('BAD_DATA', `comparison needs a label for ${name}.`);
  if (s.value !== undefined && !Number.isFinite(s.value) && typeof s.value !== 'string') fail('BAD_DATA', `${name}.value must be a number or text.`);
  return { label: s.label.trim(), value: s.value ?? null };
};
export function check(d) {
  return { title: d?.title ? String(d.title) : '', top: side(d?.top, 'top'), bottom: side(d?.bottom, 'bottom'), prefix: String(d?.prefix ?? ''), suffix: String(d?.suffix ?? ''), locale: String(d?.locale ?? 'es-ES') };
}
export function draw(d, { t, p, reveal = [] }) {
  const title = d.title ? wrap(d.title, 56, BOX.w - 100, 2) : [], nums = Number.isFinite(d.top.value) && Number.isFinite(d.bottom.value);
  const max = nums ? Math.max(Math.abs(d.top.value), Math.abs(d.bottom.value)) || 1 : 1;
  let y = 50 + title.length * 66, body = textLines(title, { x: 50, y: 50 + 48, size: 56, color: p.accent, weight: 900 });
  [[d.top, p.accent, reveal[0] ?? 0.25], [d.bottom, p.second, reveal[1] ?? 0.55]].forEach(([s, color, at]) => {
    const g = easeOut(step(t, at, 0.8)), show = Number.isFinite(s.value) ? `${d.prefix}${formatNumber(s.value * g, decimalsOf(s.value), d.locale)}${d.suffix}` : String(s.value ?? '');
    const size = fitSize(s.label, 50, BOX.w - 100);
    body += `<g opacity="${Math.min(1, g * 3).toFixed(3)}" transform="translate(0 ${y})">` + textLines([s.label], { x: 50, y: 50, size, color: p.text });
    if (nums) body += `<rect x="50" y="80" width="${((BOX.w - 100) * Math.abs(s.value) / max * g).toFixed(1)}" height="90" rx="20" fill="${color}"/>`
      + `<text x="74" y="145" font-size="60" font-weight="900" fill="${color === p.accent ? p.onAccent : '#FFFFFF'}" font-family="Brand, Arial, sans-serif">${esc(show)}</text>`;
    else if (show) body += `<text x="50" y="150" font-size="${fitSize(show, 90, BOX.w - 100)}" font-weight="900" fill="${color}" font-family="Brand, Arial, sans-serif">${esc(show)}</text>`;
    body += '</g>';
    y += show || nums ? 200 : 90;
  });
  const h = y + 30;
  return { h, body: `<g transform="translate(${BOX.x} 0)">${card(BOX.w, h, p.card)}${body}</g>` };
}
