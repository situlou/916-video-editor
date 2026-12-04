// Shows the brand logo, or the brand name as text when there is no logo.
import { number, choice, only, needAnchor, assText, assColor, lightness } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
import { getBrand } from '../../lib/brand.mjs';
import { writeAss, assFilter } from '../../lib/ass.mjs';
export const name = 'logo', version = 1, kind = 'layer', category = 'graphic';
const PLACES = ['top-right', 'top-left', 'bottom-right', 'bottom-left', 'full'];
export function validate(o, { anchor, project }) {
  only(o, ['position', 'when', 'duration']);
  if (!(project.brand ?? getBrand())) fail('NO_BRAND', 'Save the brand first with /916-brand.');
  const when = choice(o.when, 'when', ['start', 'end', 'time'], anchor ? 'time' : 'end');
  if (when === 'time') needAnchor(anchor, project);
  return { position: choice(o.position, 'position', PLACES, 'top-right'), when, duration: number(o.duration, 'duration', 0.5, 10, 2) };
}
export function render(item, { plan, brand, workDir }) {
  const { position, when, duration } = item.options;
  const t0 = when === 'start' ? 0 : when === 'end' ? Math.max(0, plan.duration - duration) : item.start;
  const t1 = Math.min(plan.duration, t0 + duration), on = `enable='between(t,${t0.toFixed(3)},${t1.toFixed(3)})'`;
  const full = position === 'full', dim = full ? `drawbox=c=black@0.6:t=fill:${on},` : '';
  if (brand?.logo) {
    const w = full ? 640 : 220;
    const x = full || position.endsWith('right') ? (full ? '(W-w)/2' : 'W-w-60') : '60';
    const y = full ? '(H-h)/2' : position.startsWith('top') ? '220' : 'H-h-420';
    const fade = `fade=in:st=${t0.toFixed(3)}:d=0.3:alpha=1,fade=out:st=${(t1 - 0.3).toFixed(3)}:d=0.3:alpha=1`;
    const id = item.id.replace(/\W/g, '');
    return { stage: 4, inputs: [['-framerate', '30', '-loop', '1', '-t', (plan.duration + 1).toFixed(3), '-i', brand.logo]],
      video: (i, out, own) => `${own[0]}scale=${w}:-1,format=rgba,${fade}[${id}];${i}${dim}null[${id}m];[${id}m][${id}]overlay=x=${x}:y=${y}:${on}${out}` };
  }
  const color = [...brand.colors].sort((a, b) => lightness(b) - lightness(a))[0];
  const align = { 'top-right': 9, 'top-left': 7, 'bottom-right': 3, 'bottom-left': 1, full: 5 }[position];
  const file = writeAss(workDir, brand, [{ name: 'Logo', size: full ? 120 : 64, color: assColor(color), outline: 5, align, marginV: position.startsWith('top') ? 220 : 420 }],
    [{ start: t0, end: t1, style: 'Logo', text: `{\\fad(300,300)}${assText(brand.name)}` }]);
  return { stage: 4, video: (i, out) => `${i}${dim}${assFilter(file)}${out}` };
}
