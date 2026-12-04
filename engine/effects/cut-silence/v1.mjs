// Cuts pauses that are both between words and quiet. Keeps a little pause on each side.
import { number, only } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
import { needConsent } from '../../lib/profile.mjs';
import { transcript } from '../../lib/transcript.mjs';
import { quietRanges, pauses } from '../../lib/silence.mjs';
import { part } from '../../lib/cache.mjs';
import { readJson, writeJson } from '../../lib/files.mjs';
export const name = 'cut-silence', version = 1, kind = 'time';
export function validate(o, { project }) {
  only(o, ['minimum', 'margin', 'protect']);
  needConsent();
  const protect = o.protect ?? [];
  if (!Array.isArray(protect)) fail('BAD_OPTION', 'protect must be a list of moments.');
  for (const p of protect) if (!project.sources.some((s) => s.id === p.source) || !(p.end > p.start)) fail('BAD_OPTION', 'Each kept pause needs a video, a start, and an end.');
  return { minimum: number(o.minimum, 'minimum', 0.3, 5, 0.7), margin: number(o.margin, 'margin', 0, 0.5, 0.12), protect };
}
export async function plan(item, { project }) {
  const cuts = [];
  for (const s of project.sources) {
    if (!s.hasAudio) continue;
    const words = await transcript(project, s.id);
    const file = await part(project, 'quiet', { hash: s.hash, v: 1 }, '.json', async (t) => writeJson(t, (await quietRanges(s.path)).map((q) => ({ start: q.start, end: Number.isFinite(q.end) ? q.end : s.duration }))));
    const found = pauses(words, readJson(file), s.duration, { ...item.options, protect: item.options.protect.filter((p) => p.source === s.id) });
    cuts.push(...found.map((c) => ({ source: s.id, ...c })));
  }
  return { cuts };
}
