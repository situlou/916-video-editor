// Captions from word times, in two ways (behavior follows tipografia-converzzo, MIT):
// - pop: each word appears with a small jump when it is said; the word being said is in the brand color.
// - karaoke: the whole group shows; each word turns the brand color when it is said.
// Chosen words (highlightWordIds) are a little bigger in both.
import { number, choice, only, assText, assColor, lightness } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
import { needConsent } from '../../lib/profile.mjs';
import { toFinal } from '../../lib/timeline.mjs';
import { writeAss, assFilter } from '../../lib/ass.mjs';
export const name = 'captions', version = 1, kind = 'layer';
export function validate(o) {
  only(o, ['mode', 'maxWords', 'highlightWordIds', 'corrections', 'position', 'upper']);
  needConsent();
  const ids = o.highlightWordIds ?? [], fix = o.corrections ?? {};
  if (!Array.isArray(ids) || ids.some((x) => typeof x !== 'string')) fail('BAD_OPTION', 'highlightWordIds must be a list of word ids.');
  if (typeof fix !== 'object' || Array.isArray(fix) || Object.values(fix).some((x) => typeof x !== 'string' || !x.trim())) fail('BAD_OPTION', 'corrections must map a word id to its text.');
  return { mode: choice(o.mode, 'mode', ['pop', 'karaoke'], 'karaoke'), maxWords: Math.round(number(o.maxWords, 'maxWords', 1, 5, 3)), highlightWordIds: ids, corrections: fix,
    position: choice(o.position, 'position', ['bottom', 'middle'], 'bottom'), upper: o.upper !== false };
}
// The lightest brand color that is not almost white stands out on most videos.
export const highlightColor = (colors = []) => [...colors].sort((a, b) => lightness(b) - lightness(a)).find((c) => lightness(c) < 0.92) ?? '#FFD400';

// Breaks at maxWords, at 18 letters, at punctuation, and at pauses.
export function groups(words, maxWords, maxChars = 18) {
  const out = [];
  let cur = [];
  for (const w of words) {
    const last = cur.at(-1), size = cur.reduce((n, x) => n + x.text.length + 1, 0) + w.text.length;
    if (cur.length && (cur.length >= maxWords || size > maxChars || w.start - last.end > 0.4 || /[.!?¿¡,;:]$/.test(last.text))) { out.push(cur); cur = []; }
    cur.push(w);
  }
  if (cur.length) out.push(cur);
  return out;
}
const cs = (s) => Math.max(1, Math.round(s * 100));

// One group becomes subtitle events. Times are final-video seconds.
export function events(g, end, mode, color, chosen) {
  const big = (w) => (chosen.includes(w.id) ? '{\\fscx115\\fscy115}' : '');
  if (mode === 'karaoke') {
    const text = g.map((w, i) => `{\\k${cs((g[i + 1]?.start ?? end) - w.start)}}${big(w)}${w.show}{\\fscx100\\fscy100}`).join(' ');
    return [{ start: g[0].start, end, style: 'Cap', text: `{\\fad(60,0)}${text}` }];
  }
  // Pop: one event per word. Words not said yet are drawn invisible, so the line does not move.
  // Only the height jumps, because a change of width would push the other words.
  return g.map((w, i) => {
    const text = g.map((x, k) => {
      if (k > i) return `{\\alpha&HFF&}${big(x)}${x.show}`;
      if (k < i) return `{\\alpha&H00&\\c&HFFFFFF&}${big(x)}${x.show}`;
      return `{\\alpha&H00&\\c${color}}${big(x)}{\\fscy45\\t(0,80,\\fscy118)\\t(80,150,\\fscy${chosen.includes(x.id) ? 115 : 100})}${x.show}`;
    }).join('{\\fscx100\\fscy100} ');
    return { start: w.start, end: g[i + 1]?.start ?? end, style: 'Cap', text };
  });
}

export async function render(item, { plan, words, brand, workDir }) {
  const o = item.options, list = [];
  for (const id of [...new Set(plan.segments.map((s) => s.source))]) {
    for (const w of await words(id)) {
      const start = toFinal(plan.segments, id, w.start);
      if (start === null || start < item.start - 1e-6 || start >= item.end) continue;
      const end = toFinal(plan.segments, id, w.end) ?? start + 0.3, text = o.corrections[w.id] ?? w.text;
      list.push({ ...w, text, show: assText(o.upper ? text.toUpperCase() : text), start, end: Math.max(end, start + 0.1) });
    }
  }
  list.sort((a, b) => a.start - b.start);
  const color = assColor(highlightColor(brand?.colors)), parts = groups(list, o.maxWords), all = [];
  parts.forEach((g, i) => all.push(...events(g, Math.min(parts[i + 1]?.[0].start ?? Infinity, g.at(-1).end + 0.4, item.end), o.mode, color, o.highlightWordIds)));
  if (!all.length) return {};
  const style = o.mode === 'karaoke' ? { color, secondary: '&H00FFFFFF' } : { color: '&H00FFFFFF' };
  const file = writeAss(workDir, brand, [{ name: 'Cap', size: 80, ...style, outline: 7, align: o.position === 'middle' ? 5 : 2, marginV: 440 }], all);
  return { stage: 5, video: (i, out) => `${i}${assFilter(file)}${out}` };
}
