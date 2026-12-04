// Puts a new background behind the person: a color, a photo, or a video (behavior follows efectos-converzzo /cambiar-fondo, MIT).
import fs from 'node:fs';
import path from 'node:path';
import { number, only, needAnchor } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
import { palette } from '../../lib/draw.mjs';
import { getBrand } from '../../lib/brand.mjs';
import { needPerson, cutout, fades } from '../../lib/person.mjs';
import { hashFile } from '../../lib/files.mjs';
import { probe } from '../../lib/sources.mjs';
export const name = 'background', version = 1, kind = 'picture';
const IMAGES = ['.png', '.jpg', '.jpeg', '.webp'];
export async function validate(o, { anchor, project }) {
  only(o, ['color', 'file', 'blur', 'transition']);
  if (anchor) needAnchor(anchor, project);
  const base = { blur: number(o.blur, 'blur', 0, 40, 0), transition: number(o.transition, 'transition', 0, 1, 0.35) };
  let background;
  if (o.file) {
    if (!fs.existsSync(o.file)) fail('FILE_MISSING', `This file does not exist: ${o.file}`);
    const image = IMAGES.includes(path.extname(o.file).toLowerCase());
    if (!image) await probe(o.file); // refuses files that are not videos
    // A copy named by its content: later changes to the original file do not change the video.
    const rel = `assets/background-${(await hashFile(o.file)).slice(0, 16)}${path.extname(o.file).toLowerCase()}`;
    fs.mkdirSync(path.join(project.dir, 'assets'), { recursive: true });
    fs.copyFileSync(o.file, path.join(project.dir, rel));
    background = { file: rel, image, color: null };
  } else {
    const c = String(o.color ?? 'brand').toUpperCase();
    if (c !== 'BRAND' && !/^#[0-9A-F]{6}$/.test(c)) fail('BAD_OPTION', 'color must be "brand" or a color like #1565FF.');
    if (c === 'BRAND' && !(project.brand ?? getBrand())) fail('NO_BRAND', 'Save the brand first with /916-brand, or give a color.');
    background = { file: null, image: false, color: c === 'BRAND' ? 'brand' : c };
  }
  await needPerson(project, anchor);
  return { ...base, ...background };
}
export async function render(item, ctx) {
  const o = item.options, id = item.id.replace(/\W/g, ''), cut = await cutout(item, ctx, id);
  const long = (item.end - item.start).toFixed(3), { fadeIn, fadeOut } = fades(item, ctx.plan.duration, o.transition);
  const color = o.color === 'brand' ? palette(ctx.brand?.colors).accent : o.color;
  const file = o.file ? path.join(ctx.project.dir, o.file) : null;
  const bg = file ? (o.image ? ['-loop', '1', '-framerate', '30', '-t', long, '-i', file] : ['-stream_loop', '-1', '-t', long, '-i', file])
    : ['-f', 'lavfi', '-i', `color=c=0x${color.slice(1)}:s=1080x1920:r=30:d=${long}`];
  const fade = (fadeIn ? `,fade=in:st=0:d=${fadeIn}:alpha=1` : '') + (fadeOut ? `,fade=out:st=${(item.end - item.start - fadeOut).toFixed(3)}:d=${fadeOut}:alpha=1` : '');
  return { stage: 2, inputs: [cut.input, bg], masks: cut.m.dir, video: (i, out, own) =>
    `${i}split[${id}a][${id}b];` + cut.person(`[${id}b]`, own[0], true)
    + `;${own[1]}fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1${o.blur ? `,gblur=sigma=${o.blur}` : ''},format=yuva420p[${id}n]`
    + `;[${id}n][${id}p]overlay=format=auto:shortest=1,format=yuva420p${fade},setpts=PTS+${item.start.toFixed(3)}/TB[${id}q];[${id}a][${id}q]overlay=eof_action=pass:format=auto${out}` };
}
