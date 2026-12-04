// Color looks and film grain, for the whole video or one moment.
import { number, choice, only } from '../../lib/options.mjs';
export const name = 'look', version = 1, kind = 'picture';
export const LOOKS = {
  none: 'null',
  warm: 'colorbalance=rs=0.08:gs=0.02:bs=-0.08:rm=0.06:bm=-0.06,eq=saturation=1.08',
  cold: 'colorbalance=rs=-0.06:bs=0.08:rm=-0.05:bm=0.07,eq=saturation=0.95',
  film: 'curves=preset=medium_contrast,colorbalance=rs=0.05:bs=0.04:rh=0.04:bh=-0.04,eq=saturation=0.85',
  'black-white': 'hue=s=0,eq=contrast=1.12',
  // Warm sepia, faded blacks, and soft whites, so it shows even on dark, gray videos.
  vintage: "colorchannelmixer=rr=0.74:rg=0.38:rb=0.1:gr=0.3:gg=0.56:gb=0.08:br=0.2:bg=0.28:bb=0.3,curves=all='0/0.08 0.5/0.53 1/0.92',eq=saturation=0.9",
  vivid: 'eq=saturation=1.35:contrast=1.06',
};
export function validate(o) {
  only(o, ['look', 'strength', 'grain', 'vignette']);
  return { look: choice(o.look, 'look', Object.keys(LOOKS), 'warm'), strength: number(o.strength, 'strength', 0, 1, 1), grain: number(o.grain, 'grain', 0, 2, 0), vignette: number(o.vignette, 'vignette', 0, 1, 0) };
}
// blend puts its first input on top, with all_opacity as its strength: the colored copy goes first.
export function render(item, { plan }) {
  const { look, strength, grain, vignette = 0 } = item.options;
  const whole = item.start <= 1e-6 && item.end >= plan.duration - 1e-6;
  const on = whole ? '' : `:enable='between(t,${item.start.toFixed(3)},${(item.end - 1 / 60).toFixed(3)})'`;
  const id = item.id.replace(/\W/g, '');
  return { stage: 1, video: (i, out) => {
    // Dark edges: a wider angle darkens more of the picture.
    const dark = vignette > 0 ? `,vignette=angle=${(0.25 + 0.45 * vignette).toFixed(3)}${on}` : '';
    const noise = (grain > 0 ? `,noise=alls=${Math.round(grain * 9)}:allf=t+u${on}` : '') + dark;
    if (look === 'none') return `${i}null${noise}${out}`;
    return `${i}split[${id}a][${id}b];[${id}b]${LOOKS[look]}[${id}c];[${id}c][${id}a]blend=all_mode=normal:all_opacity=${strength}${on}${noise}${out}`;
  } };
}
