// Small checks shared by the effects. Each failure names the option.
import { fail } from './errors.mjs';
export const number = (v, name, min, max, fallback) => {
  const n = v === undefined || v === null ? fallback : Number(v);
  if (!Number.isFinite(n) || n < min || n > max) fail('BAD_OPTION', `${name} must be a number from ${min} to ${max}.`);
  return n;
};
export const choice = (v, name, list, fallback) => {
  const c = v ?? fallback;
  if (!list.includes(c)) fail('BAD_OPTION', `${name} must be one of: ${list.join(', ')}.`);
  return c;
};
export const needAnchor = (anchor, project) => {
  if (!anchor) fail('NEED_TIME', 'This effect needs a moment in the video.');
  const s = project.sources.find((x) => x.id === anchor.source) ?? fail('NO_SOURCE', `There is no video named ${anchor.source}.`);
  if (!(anchor.start >= 0 && anchor.end > anchor.start && anchor.start < s.duration)) fail('BAD_TIME', `The moment must be inside the video (0 to ${s.duration.toFixed(1)} s).`);
  return anchor;
};
export const only = (o, keys) => {
  for (const k of Object.keys(o ?? {})) if (!keys.includes(k)) fail('BAD_OPTION', `Unknown option: ${k}.`);
};
// Text written into a subtitle file must not start style codes.
export const assText = (t) => String(t).replaceAll('\\', '\u29F5').replace(/[{}]/g, (c) => (c === '{' ? '(' : ')')).replace(/\r?\n/g, ' ');
// "#RRGGBB" to the subtitle color form "&H00BBGGRR".
export const assColor = (hex, alpha = 0) => `&H${alpha.toString(16).padStart(2, '0').toUpperCase()}${hex.slice(5, 7)}${hex.slice(3, 5)}${hex.slice(1, 3)}`;
export const lightness = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
