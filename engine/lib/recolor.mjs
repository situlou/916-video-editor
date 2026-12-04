// Gives a drawing the brand colors. White shines and black shadows stay; every other color takes the
// brand color in the same light-to-dark order, keeping its own shading.
import { lightness } from './options.mjs';
import { palette } from './draw.mjs';

const full = (h) => (h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h).toUpperCase();
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const mix = (h, to, k) => hex(rgb(h).map((v, i) => v + (to[i] - v) * k));
const spread = (h) => { const c = rgb(h); return (Math.max(...c) - Math.min(...c)) / 255; };

export function recolor(svg, colors) {
  const brand = [...new Set((colors ?? []).map(full))].filter((c) => lightness(c) <= 0.92).sort((a, b) => lightness(a) - lightness(b));
  if (!brand.length) return svg;
  const found = [...new Set((svg.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) ?? []).map(full))];
  const keep = (c) => (lightness(c) > 0.9 && spread(c) < 0.12) || lightness(c) < 0.05;
  const list = found.filter((c) => !keep(c)).sort((a, b) => lightness(a) - lightness(b));
  const map = new Map();
  if (list.length === 1) map.set(list[0], palette(colors).accent);
  else list.forEach((c, i) => map.set(c, brand[Math.round((i * (brand.length - 1)) / Math.max(1, list.length - 1))]));
  // Colors that share a brand color keep their difference as lighter or darker shades of it.
  for (const target of new Set(map.values())) {
    const same = list.filter((c) => map.get(c) === target);
    if (same.length < 2) continue;
    const mid = same.reduce((n, c) => n + lightness(c), 0) / same.length;
    for (const c of same) { const d = (lightness(c) - mid) * 0.9; map.set(c, d > 0 ? mix(target, [255, 255, 255], d) : mix(target, [0, 0, 0], -d)); }
  }
  return svg.replace(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g, (m) => map.get(full(m)) ?? m);
}
