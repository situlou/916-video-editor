// 1 to 5 chat messages. "me" is on the right in the brand color; "them" is on the left in white.
import { BOX, textLines, wrap, step, backOut, clamp } from '../lib/draw.mjs';
import { fail } from '../lib/errors.mjs';
export function check(d) {
  const m = d?.messages;
  if (!Array.isArray(m) || m.length < 1 || m.length > 5 || m.some((x) => !['me', 'them'].includes(x?.from) || typeof x.text !== 'string' || !x.text.trim())) fail('BAD_DATA', 'chat needs 1 to 5 messages, each with from (me or them) and text.');
  return { messages: m.map((x) => ({ from: x.from, text: x.text.trim() })) };
}
export function draw(d, { t, duration, p, reveal = [] }) {
  let y = 0, body = '';
  const gap = Math.min(0.7, (duration - 1) / d.messages.length);
  d.messages.forEach((m, i) => {
    const lines = wrap(m.text, 46, 560, 4), w = Math.min(680, 90 + Math.max(...lines.map((l) => l.length)) * 46 * 0.56), h = 50 + lines.length * 56;
    const me = m.from === 'me', x = me ? BOX.x + BOX.w - w : BOX.x, a = backOut(step(t, reveal[i] ?? 0.2 + i * gap, 0.3));
    const fill = me ? p.accent : '#FFFFFF', color = me ? p.onAccent : '#111111', ox = me ? x + w : x;
    body += `<g opacity="${clamp(a * 2).toFixed(3)}" transform="translate(${ox} ${y + h}) scale(${(0.5 + 0.5 * a).toFixed(3)}) translate(${-ox} ${-(y + h)})">`
      + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="34" fill="${fill}"/>` + textLines(lines, { x: x + 45, y: y + 25 + 42, size: 46, color, weight: 500 }) + '</g>';
    y += h + 22;
  });
  return { h: y - 22, body };
}
