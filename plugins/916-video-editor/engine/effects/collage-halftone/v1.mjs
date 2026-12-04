// The person as a printed paper cutout: halftone dots, a white paper edge, and a shadow, on kraft paper with torn
// colored papers behind, moving a little every 3 frames like stop motion (behavior follows efectos-converzzo
// /collage-halftone, MIT). Everything is drawn with FFmpeg filters, except the torn papers, which are SVG.
import { number, only, needAnchor } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
import { ffmpeg } from '../../lib/run.mjs';
import { part } from '../../lib/cache.mjs';
import { palette, W, H } from '../../lib/draw.mjs';
import { needPerson, cutout, fades } from '../../lib/person.mjs';
export const name = 'collage-halftone', version = 1, kind = 'picture';

const hex = (v, name, fallback) => {
  const c = String(v ?? fallback).toUpperCase();
  if (c !== 'BRAND' && !/^#[0-9A-F]{6}$/.test(c)) fail('BAD_OPTION', `${name} must be a color like #C9A57A${fallback === 'brand' ? ' or "brand"' : ''}.`);
  return c === 'BRAND' ? 'brand' : c;
};
export async function validate(o, { anchor, project }) {
  only(o, ['paper', 'ink', 'accent', 'transition']);
  if (anchor) needAnchor(anchor, project);
  await needPerson(project, anchor);
  return { paper: hex(o.paper, 'paper', '#C9A57A'), ink: hex(o.ink, 'ink', '#1B1B1B'), accent: hex(o.accent, 'accent', 'brand'), transition: number(o.transition, 'transition', 0, 1, 0.3) };
}

// Stop motion: one random-looking step every 3 frames, the same on every render.
const jitter = (k, seed) => `${k}*sin(floor(n/3)*${seed}+${seed})`;
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

// Torn papers: jagged shapes that move with the same stop-motion steps.
function papers(count, accent, ink) {
  const torn = (points, seed) => {
    const out = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i], [x2, y2] = points[(i + 1) % points.length];
      for (let s = 0; s < 9; s++) {
        const f = s / 9, r = Math.sin((i * 9 + s) * 12.9898 + seed) * 43758.5453;
        out.push([x1 + (x2 - x1) * f + ((r - Math.floor(r)) - 0.5) * 18, y1 + (y2 - y1) * f + ((r * 7 - Math.floor(r * 7)) - 0.5) * 18]);
      }
    }
    return out.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  };
  const frames = [];
  for (let n = 0; n < count; n++) {
    const step = Math.floor(n / 3), jx = 4 * Math.sin(step * 7.1 + 1), jy = 4 * Math.sin(step * 3.7 + 2);
    frames.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
      + `<polygon points="${torn([[-30 + jx, H * 0.17], [W * 0.66, H * 0.11 + jy], [W * 0.7, H * 0.31], [W * 0.38, H * 0.35], [-30, H * 0.32]], 1)}" fill="${accent}" opacity="0.92"/>`
      + `<polygon points="${torn([[W * 0.3, H * 0.6 + jy], [W + 30, H * 0.55], [W + 30, H * 0.82], [W * 0.48, H * 0.86 + jx]], 2)}" fill="${ink}" opacity="0.85"/></svg>`);
  }
  return frames;
}

export async function render(item, ctx) {
  const o = item.options, id = item.id.replace(/\W/g, ''), cut = await cutout(item, ctx, id);
  const long = item.end - item.start, { fadeIn, fadeOut } = fades(item, ctx.plan.duration, o.transition);
  const accent = o.accent === 'brand' ? palette(ctx.brand?.colors).accent : o.accent;
  // Kraft paper with long fibers, made once.
  const kraft = await part(ctx.project, 'kraft', { paper: o.paper, v: 1 }, '.png', (target) => ffmpeg(['-v', 'error', '-f', 'lavfi', '-i', `color=c=0x${o.paper.slice(1)}:s=${W}x${H}:d=1`,
    '-f', 'lavfi', '-i', `color=c=gray:s=${W}x${H}:d=1`, '-filter_complex',
    '[1]noise=alls=70:allf=u,gblur=sigma=14:sigmaV=0.6,eq=contrast=2.2,format=rgb24[f];[0]format=rgb24[k];[k][f]blend=all_mode=multiply:all_opacity=0.5',
    '-frames:v', '1', '-y', target]));
  // Print colors: dark ink to warm white paper.
  const [ir, ig, ib] = rgb(o.ink), [pr, pg, pb] = [243, 235, 221];
  const print = `lutrgb=r='${ir}+(${pr - ir})*val/255':g='${ig}+(${pg - ig})*val/255':b='${ib}+(${pb - ib})*val/255'`;
  // Halftone at half size: a dot per 6 pixels, bigger where the picture is darker, mixed with the picture so faces stay clear.
  const c = 'floor(X/6)*6+3', r = 'floor(Y/6)*6+3';
  const dots = `geq=lum='0.55*255*gte(hypot(X-(${c}),Y-(${r})),4.3*sqrt(1-lum(${c},${r})/255))+0.45*lum(X,Y)'`;
  const a = Math.round(item.start * 30), z = a + cut.m.frames, s = item.start.toFixed(3);
  const fade = (fadeIn ? `,fade=in:st=0:d=${fadeIn}:alpha=1` : '') + (fadeOut ? `,fade=out:st=${(long - fadeOut).toFixed(3)}:d=${fadeOut}:alpha=1` : '');
  return {
    stage: 2, at: item.start, frames: papers(cut.m.frames, accent, o.ink), masks: cut.m.dir,
    extraInputs: [cut.input, ['-loop', '1', '-framerate', '30', '-t', long.toFixed(3), '-i', kraft]],
    compose: (i, out, own) => [
      `${i}split[${id}a][${id}b]`,
      // The person printed: gray, more contrast, halftone, ink colors; 15 pictures a second, like stop motion.
      `[${id}b]trim=start_frame=${a}:end_frame=${z},setpts=PTS-STARTPTS,fps=15,fps=30,scale=540:960,normalize=smoothing=30:independence=0,format=gray,eq=contrast=1.2:gamma=1.6,${dots},scale=${W}:${H}:flags=bicubic,format=rgb24,${print},format=rgba[${id}c]`,
      // Masks: the cut edge pulled in, a white paper edge around it, and a soft shadow.
      `${own[1]}fps=15,fps=30,format=gray,lut=y='clip((val-120)*2.4,0,255)',erosion,gblur=sigma=1.2,split[${id}m][${id}e]`,
      `[${id}e]scale=270:480,lut=y='if(gt(val,60),255,0)',dilation,dilation,dilation,dilation,scale=${W}:${H},gblur=sigma=1,split[${id}e1][${id}e2]`,
      `color=c=white:s=${W}x${H}:r=30:d=${long.toFixed(3)},format=rgba[${id}w];[${id}w][${id}e1]alphamerge[${id}border]`,
      `color=c=black:s=${W}x${H}:r=30:d=${long.toFixed(3)},format=rgba[${id}k];[${id}e2]gblur=sigma=10,lut=y='val*0.45'[${id}sh];[${id}k][${id}sh]alphamerge[${id}shadow]`,
      `[${id}c][${id}m]alphamerge[${id}p]`,
      `color=c=black@0:s=${W}x${H}:r=30:d=${long.toFixed(3)},format=rgba[${id}0]`,
      `[${id}0][${id}shadow]overlay=x=12:y=16:format=auto[${id}1];[${id}1][${id}border]overlay=format=auto[${id}2];[${id}2][${id}p]overlay=format=auto,`
        + `rotate=a='0.012*sin(floor(n/3)*5.3+1)':c=none:ow=iw:oh=ih[${id}cut]`,
      // Kraft, then the torn papers, then the paper person.
      `${own[2]}fps=30,format=rgba[${id}kr];${own[0]}setpts=PTS-STARTPTS[${id}tp];[${id}kr][${id}tp]overlay=format=auto[${id}bg]`,
      `[${id}bg][${id}cut]overlay=x='${jitter(5, 7.1)}':y='${jitter(5, 3.7)}':format=auto:shortest=1,format=yuva420p${fade},setpts=PTS+${s}/TB[${id}q]`,
      `[${id}a][${id}q]overlay=eof_action=pass:format=auto${out}`,
    ].join(';'),
    // A camera shutter sound when the collage starts, unless it starts with the video.
    soundNames: item.start > 0.01 ? [{ name: 'appear', at: item.start, volume: 0.4 }] : [],
  };
}
