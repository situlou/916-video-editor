// Allows only drawing tags and attributes in an SVG that Claude wrote. Rejects scripts, links, and outside files.
import { fail } from './errors.mjs';

const TAGS = new Set(['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'defs', 'lineargradient', 'radialgradient', 'stop', 'clippath', 'title', 'desc']);
const ATTRS = new Set(['xmlns', 'viewbox', 'width', 'height', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy', 'd', 'points', 'fill', 'fill-opacity', 'fill-rule',
  'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-opacity', 'stroke-dasharray', 'stroke-miterlimit', 'opacity', 'transform', 'id', 'offset', 'stop-color', 'stop-opacity',
  'gradientunits', 'gradienttransform', 'spreadmethod', 'clip-path', 'clip-rule', 'clippathunits', 'preserveaspectratio']);

export function checkSvg(text) {
  const bad = (why) => fail('UNSAFE_SVG', `The drawing was refused: ${why}.`);
  if (typeof text !== 'string' || !text.trim()) bad('it is empty');
  if (text.length > 200_000) bad('it is too large');
  const body = text.replace(/^﻿/, '').replace(/^\s*<\?xml[^?]*\?>/, '').replace(/<!--[\s\S]*?-->/g, '');
  if (/<!|<\?|&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i.test(body)) bad('it has declarations or unknown entities');
  if (!/^\s*<svg[\s>]/i.test(body)) bad('it must start with <svg>');
  const tagRe = /<\/?([A-Za-z][\w:-]*)((?:\s+[^\s=>/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*\/?>/g;
  let last = 0, m;
  while ((m = tagRe.exec(body))) {
    if (/</.test(body.slice(last, m.index))) bad('it has a broken tag');
    last = tagRe.lastIndex;
    const tag = m[1].toLowerCase();
    if (!TAGS.has(tag)) bad(`the tag <${m[1]}> is not allowed`);
    for (const a of m[2].matchAll(/([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
      const name = a[1].toLowerCase(), value = a[3] ?? a[4];
      if (!ATTRS.has(name)) bad(`the attribute ${a[1]} is not allowed`);
      for (const u of value.matchAll(/url\(([^)]*)\)/gi)) if (!/^\s*['"]?#[\w-]+['"]?\s*$/.test(u[1])) bad('it points to an outside file');
      if (/javascript:|data:|expression\(|@import/i.test(value)) bad('it has code or outside data');
    }
  }
  if (/</.test(body.slice(last))) bad('it has a broken tag');
  return body.trim();
}
