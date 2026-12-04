// Maps times between the original videos and the edited video.
const round = (t) => Math.round(t * 30) / 30; // whole frames at 30 fps

// order: source ids. cuts: {source,start,end}. slows: {source,start,end,speed}.
export function build(sources, { order, cuts = [], slows = [] } = {}) {
  const segments = [];
  let at = 0;
  for (const id of order ?? sources.map((s) => s.id)) {
    const src = sources.find((s) => s.id === id);
    const end = Math.floor(src.duration * 30 + 1e-6) / 30;
    const marks = new Set([0, end]);
    const mine = (list) => list.filter((r) => r.source === id).map((r) => ({ ...r, start: Math.max(0, round(r.start)), end: Math.min(end, round(r.end)) })).filter((r) => r.end > r.start);
    const c = mine(cuts), s = mine(slows);
    for (const r of [...c, ...s]) { marks.add(r.start); marks.add(r.end); }
    const points = [...marks].sort((a, b) => a - b);
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [points[i], points[i + 1]], mid = (a + b) / 2;
      if (c.some((r) => mid > r.start && mid < r.end)) continue;
      const slow = s.find((r) => mid > r.start && mid < r.end);
      const speed = slow?.speed ?? 1, last = segments.at(-1), long = round((b - a) / speed);
      if (long <= 0) continue;
      if (last && last.source === id && Math.abs(last.end - a) < 1e-6 && last.speed === 1 && speed === 1) { last.end = b; last.finalEnd += long; }
      else segments.push({ source: id, start: a, end: b, speed, audio: slow?.audio ?? 'normal', finalStart: at, finalEnd: at + long });
      at += long;
    }
  }
  return segments;
}
export const length = (segments) => segments.at(-1)?.finalEnd ?? 0;
export function toFinal(segments, source, time) {
  const g = segments.find((s) => s.source === source && time >= s.start - 1e-6 && time < s.end - 1e-6)
    ?? segments.find((s) => s.source === source && Math.abs(time - s.end) < 1e-6);
  return g ? g.finalStart + (time - g.start) * (g.finalEnd - g.finalStart) / (g.end - g.start) : null;
}
export function toSource(segments, time) {
  const g = segments.find((s) => time >= s.finalStart - 1e-6 && time < s.finalEnd - 1e-6);
  return g ? { source: g.source, time: g.start + (time - g.finalStart) * (g.end - g.start) / (g.finalEnd - g.finalStart) } : null;
}
// A range may lose part of itself to cuts. It survives if any part is left.
export function rangeToFinal(segments, { source, start, end }) {
  const pieces = segments.filter((s) => s.source === source && s.end > start && s.start < end);
  if (!pieces.length) return null;
  const z = pieces.at(-1);
  return { start: toFinal([pieces[0]], source, Math.max(start, pieces[0].start)), end: toFinal([z], source, Math.min(end, z.end)) };
}
