// A flat object drawn in SVG: from the library first, or a new drawing that passed the safety check.
import fs from 'node:fs';
import path from 'node:path';
import { number, choice, only, needAnchor } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
import { ENGINE } from '../../lib/paths.mjs';
import { checkSvg } from '../../lib/svg-check.mjs';
import { hashText } from '../../lib/files.mjs';
import { backOut, step, clamp, W, H } from '../../lib/draw.mjs';
import { findHand, handAt } from '../../lib/hands.mjs';
import { recolor } from '../../lib/recolor.mjs';
import { toSource } from '../../lib/timeline.mjs';
export const name = 'object', version = 1, kind = 'layer', category = 'object';
const library = () => fs.readdirSync(path.join(ENGINE, 'objects')).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4));
// center is centered left to right, at chest height, so it does not cover the mouth.
// hand sits on the open hand found at that moment and follows it.
export const PLACES = { center: [540, 1150], middle: [540, 960], 'top-left': [300, 560], 'top-right': [780, 560], top: [540, 400], left: [290, 980], right: [790, 980] };
export async function validate(o, { anchor, project }) {
  only(o, ['name', 'svgFile', 'position', 'size', 'duration', 'colors', 'track']);
  needAnchor(anchor, project);
  const base = { position: choice(o.position, 'position', [...Object.keys(PLACES), 'hand'], 'center'), size: number(o.size, 'size', 160, 700, o.position === 'hand' ? 260 : 380),
    duration: number(o.duration, 'duration', 0.8, 8, 2), colors: choice(o.colors, 'colors', ['brand', 'original'], 'brand'), track: null };
  // The hand is found once, when the step is added, and saved with it.
  if (base.position === 'hand') base.track = await findHand(project, anchor.source, anchor.start, anchor.start + base.duration);
  if (o.name && !o.svgFile) return { ...base, name: choice(o.name, 'name', library()), svgFile: null };
  if (!o.svgFile || o.name) fail('BAD_OPTION', `Give name (one of: ${library().join(', ')}) or svgFile, not both.`);
  if (o.svgFile.startsWith('assets/')) return { ...base, name: null, svgFile: o.svgFile }; // already checked and saved
  if (!fs.existsSync(o.svgFile)) fail('FILE_MISSING', `This file does not exist: ${o.svgFile}`);
  const svg = checkSvg(fs.readFileSync(o.svgFile, 'utf8'));
  // A copy named by its content: later changes to the original file do not change the video.
  const rel = `assets/object-${hashText(svg)}.svg`;
  fs.mkdirSync(path.join(project.dir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(project.dir, rel), svg);
  return { ...base, name: null, svgFile: rel };
}
export function parts(svg) {
  const open = svg.match(/<svg\b[^>]*>/i)[0], inner = svg.slice(svg.indexOf(open) + open.length, svg.lastIndexOf('</svg>'));
  const attr = (n) => open.match(new RegExp(`\\s${n}\\s*=\\s*["']([^"']*)["']`, 'i'))?.[1];
  const box = attr('viewBox') ?? `0 0 ${parseFloat(attr('width')) || 200} ${parseFloat(attr('height')) || 200}`;
  return { inner, box };
}
// A white edge and a soft shadow, so the object reads on dark and busy videos.
const STICKER = '<defs><filter id="sticker" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="9" result="wide"/>'
  + '<feFlood flood-color="#FFFFFF"/><feComposite in2="wide" operator="in" result="edge"/><feGaussianBlur in="wide" stdDeviation="10" result="blur"/>'
  + '<feOffset in="blur" dy="10" result="drop"/><feFlood flood-color="#000000" flood-opacity="0.35"/><feComposite in2="drop" operator="in" result="shadow"/>'
  + '<feMerge><feMergeNode in="shadow"/><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
export function render(item, { plan, project, brand }) {
  const o = item.options, file = o.name ? path.join(ENGINE, 'objects', `${o.name}.svg`) : path.join(project.dir, o.svgFile);
  const svg = checkSvg(fs.readFileSync(file, 'utf8'));
  const { inner, box } = parts(o.colors === 'brand' ? recolor(svg, brand?.colors) : svg);
  const duration = Math.min(o.duration, plan.duration - item.start), frames = [];
  // Over the hand: the object floats just above the palm and follows it.
  const where = (t) => {
    if (!o.track) return PLACES[o.position];
    const at = toSource(plan.segments, item.start + t), [, x, y, hand] = handAt(o.track, at?.time ?? o.track.at(-1)[0]);
    return [x, Math.max(o.size / 2, y - hand * 0.2 - o.size * 0.3)];
  };
  for (let n = 0; n < Math.round(duration * 30); n++) {
    const t = n / 30, a = backOut(step(t, 0, 0.4)), out = clamp((duration - t) / 0.25), [cx, cy] = where(t);
    const s = (o.size * (0.3 + 0.7 * a)).toFixed(1), float = o.track ? 0 : Math.sin(t * 3) * 10 * clamp(t / 0.4), turn = (1 - a) * -14;
    frames.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${STICKER}<g filter="url(#sticker)" opacity="${(clamp(a * 2) * out).toFixed(3)}" transform="translate(${cx} ${(cy + float).toFixed(1)}) rotate(${turn.toFixed(2)})">`
      + `<svg x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" viewBox="${box}">${inner}</svg></g></svg>`);
  }
  return { stage: 4.2, at: item.start, frames };
}
