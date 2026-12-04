// The person stays in color and the background turns black and white (behavior follows efectos-converzzo /color-pop, MIT).
import { number, only, needAnchor } from '../../lib/options.mjs';
import { needPerson, cutout, fades } from '../../lib/person.mjs';
export const name = 'color-pop', version = 1, kind = 'picture';
export async function validate(o, { anchor, project }) {
  only(o, ['transition']);
  if (anchor) needAnchor(anchor, project);
  await needPerson(project, anchor);
  return { transition: number(o.transition, 'transition', 0, 1, 0.35) };
}
export async function render(item, ctx) {
  const id = item.id.replace(/\W/g, ''), cut = await cutout(item, ctx, id);
  const { fadeIn, fadeOut } = fades(item, ctx.plan.duration, item.options.transition);
  const s = item.start.toFixed(3), e = item.end.toFixed(3);
  // How gray the background is at time t: 0 outside the range, 1 inside, with soft edges.
  const k = `min(1,max(0,${fadeIn ? `(t-${s})/${fadeIn}` : `t-${s}+1`}))*min(1,max(0,${fadeOut ? `(${e}-t)/${fadeOut}` : `${e}-t+1/60`}))`;
  return { stage: 2, inputs: [cut.input], masks: cut.m.dir, video: (i, out, own) =>
    `${i}split[${id}a][${id}b];[${id}a]hue=s='1-${k}'[${id}g];` + cut.person(`[${id}b]`, own[0])
    + `;[${id}p]setpts=PTS+${s}/TB[${id}q];[${id}g][${id}q]overlay=eof_action=pass:format=auto${out}` };
}
