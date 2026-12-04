// Helpers for SVG frames: text, wrapping, motion, and brand colors. Same input always gives the same frame.
import { lightness } from './options.mjs';

export const W = 1080, H = 1920, BOX = { x: 90, w: 900 };
export const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeOut = (p) => 1 - (1 - clamp(p)) ** 3;
export const backOut = (p) => { const x = clamp(p) - 1; return 1 + 2.4 * x ** 3 + 1.4 * x ** 2; };
// Progress of something that starts at `at` and takes `long` seconds.
export const step = (t, at, long = 0.35) => clamp((t - at) / long);

// Approximate width of text, to wrap lines without measuring in a browser.
export function wrap(text, size, width, maxLines = 3) {
  const per = Math.max(4, Math.floor(width / (size * 0.58))), lines = [];
  let cur = '';
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    if (cur && (cur + ' ' + word).length > per) { lines.push(cur); cur = word; } else cur = cur ? `${cur} ${word}` : word;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '…'; }
  return lines;
}
// Width of one line of heavy text (Arial Black widths, per 1 px of font size), with 10% to spare for brand fonts.
const HEAVY = { digit: 0.667, '.': 0.333, ',': 0.333, ' ': 0.333, '/': 0.278, '-': 0.333, '%': 1, '$': 0.667, '€': 0.667, '£': 0.667, upper: 0.78, lower: 0.667 };
export const heavyWidth = (text, size, spacing = 0) => [...String(text)].reduce((w, c) =>
  w + (/\d/.test(c) ? HEAVY.digit : HEAVY[c] ?? (c === c.toLowerCase() && c !== c.toUpperCase() ? HEAVY.lower : HEAVY.upper)) * size * 1.1 + spacing, 0);
export const fitSize = (text, size, width, min = 36) => { let s = size; while (s > min && String(text).length * s * 0.58 > width) s -= 4; return s; };
export function textLines(lines, { x, y, size, color, weight = 700, anchor = 'start', gap = 1.15 }) {
  return lines.map((l, i) => `<text x="${x}" y="${(y + i * size * gap).toFixed(1)}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" font-family="Brand, Arial, sans-serif">${esc(l)}</text>`).join('');
}

// card: the darkest brand color; accent: the lightest that is not almost white.
export function palette(colors = ['#111827', '#FFD400', '#FFFFFF']) {
  const byLight = [...colors].sort((a, b) => lightness(a) - lightness(b));
  const accent = [...byLight].reverse().find((c) => lightness(c) < 0.92 && lightness(c) > 0.25) ?? '#FFD400';
  const card = byLight[0], second = byLight.find((c) => c !== card && c !== accent) ?? accent;
  return { card, accent, second, text: lightness(card) > 0.55 ? '#111111' : '#FFFFFF', onAccent: lightness(accent) > 0.55 ? '#111111' : '#FFFFFF' };
}

// Where a drawing goes and how much it may shrink to fit there. Bottom sits on the chest, above the captions;
// top is above the head, where there is usually little room; middle covers the face.
const ROOM = { top: 380, middle: 1000, bottom: 470 };
export function place(position, h) {
  const k = Math.max(0.7, Math.min(1, ROOM[position] / h)), size = h * k;
  return { k, y: position === 'middle' ? (H - size) / 2 : position === 'bottom' ? 1370 - size : 230 };
}

// The whole frame: enters with a small jump, leaves with a fade. inner is drawn at (0,0) inside the box.
export function frame(inner, { t, duration, y, h, k = 1, cx = W / 2 }) {
  const a = backOut(step(t, 0, 0.4)), out = clamp((duration - t) / 0.3);
  const cy = y + (h * k) / 2, s = (0.6 + 0.4 * a) * k;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style id="font"></style>`
    + `<g opacity="${(clamp(a * 2) * out).toFixed(3)}" transform="translate(${cx} ${cy}) scale(${s.toFixed(4)}) translate(${-cx} ${-(y + h / 2)}) translate(0 ${y.toFixed(1)})">${inner}</g></svg>`;
}
export const card = (w, h, fill, extra = '') => `<rect x="0" y="0" width="${w}" height="${h}" rx="36" fill="${fill}" fill-opacity="0.94" ${extra}/>`;
// Numbers keep the decimals they were given; thousands get the separator of the language.
export const formatNumber = (v, decimals, locale = 'es-ES') => new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: Math.abs(v) >= 1000 ? 'always' : false }).format(v);
export const decimalsOf = (v) => (String(v).split('.')[1] ?? '').length;
