// Shows the brand logo, or the brand name as text when there is no logo.
// Where: one of 9 named spots, full screen, or any point the person asks for ({ x, y } from 0 to 1, the logo's center).
// The 4 corners and `full` keep their first placement, so videos made before the other spots look the same.
import { number, choice, only, needAnchor, assText, assColor, lightness } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
import { getBrand } from '../../lib/brand.mjs';
import { writeAss, assFilter } from '../../lib/ass.mjs';
export const name = 'logo', version = 1, kind = 'layer', category = 'graphic';

// Rows: top clears the phone's top bar; bottom stays above the captions.
const TOP = 220, BOTTOM = 420, SIDE = 60;
export const PLACES = ['top-left', 'top', 'top-right', 'left', 'center', 'right', 'bottom-left', 'bottom', 'bottom-right', 'full'];
const ALIGN = { 'top-left': 7, top: 8, 'top-right': 9, left: 4, center: 5, right: 6, 'bottom-left': 1, bottom: 2, 'bottom-right': 3, full: 5 };

function place(p) {
  if (p === undefined || p === null) return 'top-right';
  if (typeof p === 'object') {
    only(p, ['x', 'y']);
    if (p.x === undefined || p.y === undefined) fail('BAD_OPTION', 'A point needs both x and y, from 0 to 1 (0,0 is the top left).');
    return { x: number(p.x, 'position.x', 0, 1, 0.5), y: number(p.y, 'position.y', 0, 1, 0.5) };
  }
  if (!PLACES.includes(p)) fail('BAD_OPTION', `position must be one of: ${PLACES.join(', ')}, or a point { "x": 0 to 1, "y": 0 to 1 } (0,0 is the top left).`);
  return p;
}

export function validate(o, { anchor, project }) {
  only(o, ['position', 'when', 'duration', 'size']);
  if (!(project.brand ?? getBrand())) fail('NO_BRAND', 'Save the brand first with /916-brand.');
  const when = choice(o.when, 'when', ['start', 'end', 'time'], anchor ? 'time' : 'end');
  if (when === 'time') needAnchor(anchor, project);
  const position = place(o.position);
  const out = { position, when, duration: number(o.duration, 'duration', 0.5, 10, 2) };
  // Width in pixels of 1080; left out, it stays 220 (640 full screen).
  if (o.size !== undefined) out.size = number(o.size, 'size', 80, 900, 220);
  return out;
}

// Overlay x and y for a logo of width w (FFmpeg expressions; w and h are the logo's size).
export function spot(position) {
  if (typeof position === 'object') {
    const keep = (v, span, size) => `max(0,min(${span}-${size},${v}-${size}/2))`;
    return { x: keep(`${(position.x * 1080).toFixed(1)}`, 'W', 'w'), y: keep(`${(position.y * 1920).toFixed(1)}`, 'H', 'h') };
  }
  if (position === 'full') return { x: '(W-w)/2', y: '(H-h)/2' };
  const col = position.endsWith('left') ? 'left' : position.endsWith('right') ? 'right' : 'center';
  const row = position.startsWith('top') ? 'top' : position.startsWith('bottom') ? 'bottom' : 'middle';
  return { x: { left: `${SIDE}`, right: `W-w-${SIDE}`, center: '(W-w)/2' }[col], y: { top: `${TOP}`, bottom: `H-h-${BOTTOM}`, middle: '(H-h)/2' }[row] };
}

export function render(item, { plan, brand, workDir }) {
  const { position, when, duration } = item.options;
  const t0 = when === 'start' ? 0 : when === 'end' ? Math.max(0, plan.duration - duration) : item.start;
  const t1 = Math.min(plan.duration, t0 + duration), on = `enable='between(t,${t0.toFixed(3)},${t1.toFixed(3)})'`;
  const full = position === 'full', dim = full ? `drawbox=c=black@0.6:t=fill:${on},` : '';
  const width = item.options.size ?? (full ? 640 : 220);
  if (brand?.logo) {
    const { x, y } = spot(position);
    const fade = `fade=in:st=${t0.toFixed(3)}:d=0.3:alpha=1,fade=out:st=${(t1 - 0.3).toFixed(3)}:d=0.3:alpha=1`;
    const id = item.id.replace(/\W/g, '');
    return { stage: 4, inputs: [['-framerate', '30', '-loop', '1', '-t', (plan.duration + 1).toFixed(3), '-i', brand.logo]],
      video: (i, out, own) => `${own[0]}scale=${width}:-1,format=rgba,${fade}[${id}];${i}${dim}null[${id}m];[${id}m][${id}]overlay=x='${x}':y='${y}':${on}${out}` };
  }
  // No logo: the brand name as text, as big as the logo would be.
  const color = [...brand.colors].sort((a, b) => lightness(b) - lightness(a))[0];
  const font = Math.round((full ? 120 : 64) * width / (full ? 640 : 220));
  const free = typeof position === 'object';
  // A free point keeps the whole name on screen.
  const half = Math.min(540, assText(brand.name).length * font * 0.32), tall = font * 0.6;
  const at = free ? `\\an5\\pos(${Math.round(Math.min(1080 - half, Math.max(half, position.x * 1080)))},${Math.round(Math.min(1920 - tall, Math.max(tall, position.y * 1920)))})` : '';
  const marginV = free ? 0 : position.startsWith('top') ? TOP : position.startsWith('bottom') ? BOTTOM : 0;
  const file = writeAss(workDir, brand, [{ name: 'Logo', size: font, color: assColor(color), outline: 5, align: free ? 5 : ALIGN[position], marginV }],
    [{ start: t0, end: t1, style: 'Logo', text: `{\\fad(300,300)${at}}${assText(brand.name)}` }]);
  return { stage: 4, video: (i, out) => `${i}${dim}${assFilter(file)}${out}` };
}
