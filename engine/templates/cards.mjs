// 1 to 3 cards with a title and short text, one after another.
import { BOX, card, textLines, wrap, step, backOut, clamp } from '../lib/draw.mjs';
import { fail } from '../lib/errors.mjs';
export function check(d) {
  const cards = d?.cards;
  if (!Array.isArray(cards) || cards.length < 1 || cards.length > 3 || cards.some((c) => typeof c?.title !== 'string' || !c.title.trim())) fail('BAD_DATA', 'cards needs 1 to 3 cards, each with a title.');
  return { cards: cards.map((c) => ({ title: c.title.trim(), text: c.text ? String(c.text) : '' })) };
}
export function draw(d, { t, duration, p, reveal = [] }) {
  let y = 0, body = '';
  const gap = Math.min(0.5, (duration - 1) / d.cards.length);
  d.cards.forEach((c, i) => {
    const title = wrap(c.title, 58, BOX.w - 120, 2), text = c.text ? wrap(c.text, 42, BOX.w - 120, 3) : [];
    const h = 60 + title.length * 66 + (text.length ? 20 + text.length * 50 : 0), a = backOut(step(t, reveal[i] ?? 0.2 + i * gap));
    body += `<g opacity="${clamp(a * 2).toFixed(3)}" transform="translate(${BOX.x + (1 - a) * 80} ${y})">${card(BOX.w, h, p.card)}<rect x="0" y="24" width="14" height="${h - 48}" rx="7" fill="${p.accent}"/>`
      + textLines(title, { x: 60, y: 30 + 54, size: 58, color: p.accent, weight: 900 }) + textLines(text, { x: 60, y: 50 + title.length * 66 + 42, size: 42, color: p.text, weight: 500 }) + '</g>';
    y += h + 24;
  });
  return { h: y - 24, body };
}
