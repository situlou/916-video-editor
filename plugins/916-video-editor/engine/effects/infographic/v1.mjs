// A drawn infographic from a fixed template and the person's data. Templates never create numbers.
// Without data, a preview-only box asks for it; the final video leaves it out and says so.
import { number, choice, only, needAnchor } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
import { palette, place, frame } from '../../lib/draw.mjs';
import { toFinal } from '../../lib/timeline.mjs';
import * as counter from '../../templates/counter.mjs';
import * as list from '../../templates/list.mjs';
import * as comparison from '../../templates/comparison.mjs';
import * as bar from '../../templates/bar.mjs';
import * as cards from '../../templates/cards.mjs';
import * as chat from '../../templates/chat.mjs';
import * as bubble from '../../templates/bubble.mjs';
import * as missingData from '../../templates/missing-data.mjs';
export const TEMPLATES = { counter, list, comparison, bar, cards, chat, bubble };
export const name = 'infographic', version = 1, kind = 'layer', category = 'graphic';
export function validate(o, { anchor, project }) {
  only(o, ['template', 'data', 'duration', 'position', 'missing', 'revealWordIds']);
  const reveal = o.revealWordIds ?? [];
  if (!Array.isArray(reveal) || reveal.some((x) => typeof x !== 'string')) fail('BAD_OPTION', 'revealWordIds must be a list of word ids, one for each part.');
  needAnchor(anchor, project);
  const template = choice(o.template, 'template', Object.keys(TEMPLATES));
  const base = { template, revealWordIds: reveal, duration: number(o.duration, 'duration', 1.5, 10, 4), position: choice(o.position, 'position', ['top', 'middle', 'bottom'], 'bottom') };
  if (o.missing) {
    if (typeof o.missing.ask !== 'string' || !o.missing.ask.trim()) fail('BAD_OPTION', 'missing.ask must say which data is needed, in the person\'s language.');
    return { ...base, data: null, missing: { ask: o.missing.ask.trim() } };
  }
  return { ...base, data: TEMPLATES[template].check(o.data), missing: null };
}
// Each part (list item, card, message, bar) appears when its word is said, if the person chose words.
async function revealTimes(item, plan, words) {
  const ids = item.options.revealWordIds ?? [];
  if (!ids.length || !item.anchor) return [];
  const list = await words(item.anchor.source);
  return ids.map((id) => {
    const w = list.find((x) => x.id === id), t = w ? toFinal(plan.segments, item.anchor.source, w.start) : null;
    return t === null ? undefined : Math.max(0, t - item.start);
  });
}
export async function render(item, { plan, brand, words }) {
  const o = item.options, duration = Math.min(o.duration, plan.duration - item.start), p = palette(brand?.colors);
  const reveal = o.missing ? [] : await revealTimes(item, plan, words);
  const tpl = o.missing ? missingData : TEMPLATES[o.template], data = o.missing ?? o.data, frames = [];
  for (let n = 0; n < Math.round(duration * 30); n++) {
    const t = n / 30, { h, body } = tpl.draw(data, { t, duration, p, reveal });
    const { y, k } = place(o.position, h);
    frames.push(frame(body, { t, duration, y, k, h }));
  }
  return { stage: 4, at: item.start, frames };
}
