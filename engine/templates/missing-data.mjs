// Shown only in previews: asks the person for the data an infographic needs.
import { BOX, textLines, wrap } from '../lib/draw.mjs';
export const check = (d) => d;
export function draw(d, { t, p }) {
  const lines = wrap(d.ask, 46, BOX.w - 120, 4), h = 190 + lines.length * 56, blink = Math.floor(t * 2) % 2 ? 1 : 0.55;
  return { h, body: `<g transform="translate(${BOX.x} 0)"><rect x="0" y="0" width="${BOX.w}" height="${h}" rx="36" fill="#111111" fill-opacity="0.85" stroke="${p.accent}" stroke-width="6" stroke-dasharray="26 16"/>`
    + `<text x="${BOX.w / 2}" y="110" font-size="90" font-weight="900" fill="${p.accent}" opacity="${blink}" text-anchor="middle" font-family="Brand, Arial, sans-serif">?</text>`
    + textLines(lines, { x: BOX.w / 2, y: 175, size: 46, color: '#FFFFFF', anchor: 'middle', weight: 600 }) + '</g>' };
}
