// Finds pauses to cut: gaps between words that are also quiet.
import { run } from './run.mjs';

export async function quietRanges(file, { noise = -35, min = 0.3 } = {}) {
  const { err } = await run('ffmpeg', ['-hide_banner', '-nostdin', '-i', file, '-vn', '-af', `silencedetect=n=${noise}dB:d=${min}`, '-f', 'null', '-']);
  const out = [];
  let start = null;
  for (const line of err.split(/\r?\n/)) {
    const a = line.match(/silence_start: (-?[\d.]+)/), b = line.match(/silence_end: ([\d.]+)/);
    if (a) start = Math.max(0, Number(a[1]));
    if (b && start !== null) { out.push({ start, end: Number(b[1]) }); start = null; }
  }
  if (start !== null) out.push({ start, end: Infinity });
  return out;
}

// words: [{start,end}] sorted. Returns ranges to remove, with `margin` of pause kept on each side.
export function pauses(words, quiet, duration, { minimum = 0.7, margin = 0.12, protect = [] } = {}) {
  const gaps = [];
  let at = 0;
  for (const w of words) { gaps.push({ start: at, end: w.start }); at = Math.max(at, w.end); }
  gaps.push({ start: at, end: duration });
  const cuts = [];
  for (const g of gaps) for (const q of quiet) {
    const start = Math.max(g.start, q.start), end = Math.min(g.end, q.end, duration);
    if (end - start < minimum) continue;
    const r = { start: start === 0 ? 0 : start + margin, end: end >= duration - 1e-6 ? duration : end - margin };
    let pieces = [r];
    for (const p of protect) pieces = pieces.flatMap((x) => (p.end <= x.start || p.start >= x.end ? [x] : [{ start: x.start, end: p.start }, { start: p.end, end: x.end }]));
    cuts.push(...pieces.filter((x) => x.end - x.start >= 0.1));
  }
  return cuts;
}
