// Big words behind the person: the words said at that moment are drawn, then the person is put back on top.
// Larger and higher than the first trial, at the author's request: the text sits above the head and the head covers its lower part.
import { number, choice, only, needAnchor } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
import { needConsent } from '../../lib/profile.mjs';
import { transcript } from '../../lib/transcript.mjs';
import { prepare } from '../../lib/sources.mjs';
import { checkPerson, masks } from '../../lib/matte.mjs';
import { toFinal } from '../../lib/timeline.mjs';
import { palette, esc, backOut, step, clamp, W, H } from '../../lib/draw.mjs';
export const name = 'behind-letter', version = 1, kind = 'picture';

const clean = (t) => t.replace(/[.,;:!?¡¿"]/g, '').trim();

export async function validate(o, { anchor, project }) {
  only(o, ['text', 'duration', 'color']);
  needAnchor(anchor, project);
  const duration = number(o.duration, 'duration', 0.8, 4, Math.min(4, Math.max(1.5, anchor.end - anchor.start)));
  let text = typeof o.text === 'string' ? o.text.trim() : '';
  if (!text) {
    needConsent();
    text = (await transcript(project, anchor.source, { from: anchor.start, to: anchor.end })).map((w) => w.text).join(' ');
  }
  text = clean(text);
  if (!text) fail('NO_WORDS', 'Nothing is said at this moment. Give the text to show.');
  if (text.split(/\s+/).length > 3) fail('TOO_MANY_WORDS', 'Use 1 to 3 words: big letters need room. Choose the key words.');
  // No person, no effect: this is checked before the step is saved.
  const video = await prepare(project, project.sources.find((s) => s.id === anchor.source));
  const source = project.sources.find((s) => s.id === anchor.source);
  await checkPerson(project, video, anchor.start, Math.min(anchor.start + duration, source.duration));
  return { text, duration, color: choice(o.color, 'color', ['brand', 'white'], 'brand') };
}

// Up to 2 lines, as large as fits the width.
export function layout(words, top) {
  const lines = words.length === 3 ? [words.slice(0, 2), words.slice(2)]
    : words.length === 2 && words.map((w) => w.text).join(' ').length > 9 ? [[words[0]], [words[1]]] : [words];
  const longest = Math.max(...lines.map((l) => l.map((w) => w.text).join(' ').length));
  const size = Math.round(Math.min(380, 1000 / (longest * 0.72)));
  // Capital letters are about 0.72 of the font size tall. The head covers the lower 35% of the last line.
  const cap = size * 0.72, gap = size * 0.9;
  const last = clamp((top ?? 700) + cap * 0.35, 150 + cap + (lines.length - 1) * gap, H - 600);
  return { lines, size, baselines: lines.map((_, i) => last - (lines.length - 1 - i) * gap) };
}

export async function render(item, ctx) {
  const o = item.options, duration = Math.min(o.duration, ctx.plan.duration - item.start);
  const m = await masks(ctx.project, ctx.base, item.start, item.start + duration);
  const said = [];
  for (const id of new Set(ctx.plan.segments.map((s) => s.source))) {
    if (!ctx.project.sources.find((s) => s.id === id)?.hasAudio) continue;
    try {
      for (const w of await ctx.words(id)) { const t = toFinal(ctx.plan.segments, id, w.start); if (t !== null) said.push({ text: clean(w.text), t }); }
    } catch { /* no consent: all words show at the start */ }
  }
  // Each word appears when it is said in this moment; otherwise all appear at the start.
  const words = o.text.split(/\s+/).map((text) => {
    const hit = said.find((s) => s.text.toLowerCase() === text.toLowerCase() && s.t >= item.start - 0.3 && s.t < item.start + duration);
    return { text: text.toUpperCase(), at: hit ? Math.max(0, hit.t - item.start) : 0 };
  });
  const { lines, size, baselines } = layout(words, m.top), fill = o.color === 'white' ? '#FFFFFF' : palette(ctx.brand?.colors).accent;
  const frames = [];
  for (let n = 0; n < m.frames; n++) {
    const t = n / 30, out = clamp((duration - t) / 0.3);
    let body = '';
    lines.forEach((line, li) => {
      const y = baselines[li], cy = y - size / 3;
      const spans = line.map((w) => `<tspan opacity="${clamp(backOut(step(t, w.at, 0.3)) * 2).toFixed(3)}">${esc(w.text)}</tspan>`).join(' ');
      const s = 0.7 + 0.3 * backOut(step(t, Math.min(...line.map((w) => w.at)), 0.35));
      body += `<g transform="translate(${W / 2} ${cy.toFixed(1)}) scale(${s.toFixed(4)}) translate(${-W / 2} ${(-cy).toFixed(1)})">`
        + `<text x="${W / 2}" y="${y.toFixed(1)}" font-size="${size}" font-weight="900" fill="${fill}" text-anchor="middle" letter-spacing="-4" font-family="Brand, 'Arial Black', Arial, sans-serif">${spans}</text></g>`;
    });
    frames.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style id="font"></style><g opacity="${out.toFixed(3)}">${body}</g></svg>`);
  }
  return { stage: 2, at: item.start, frames, behind: { dir: m.dir, count: m.frames } };
}
