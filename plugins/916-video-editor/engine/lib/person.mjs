// Shared by effects that cut out the person over a range of the edited video.
import { prepare } from './sources.mjs';
import { checkPerson, masks } from './matte.mjs';

// Before a step is saved: a person must be visible in the moment, or in every video when there is no moment.
export async function needPerson(project, anchor) {
  const list = anchor ? [{ id: anchor.source, start: anchor.start, end: anchor.end }] : project.sources.map((s) => ({ id: s.id, start: 0, end: s.duration }));
  for (const r of list) await checkPerson(project, await prepare(project, project.sources.find((s) => s.id === r.id)), r.start, r.end);
}
// Masks for the item's range of the edited video, plus the filter pieces to cut the person from the picture.
export async function cutout(item, ctx, id) {
  const m = await masks(ctx.project, ctx.base, item.start, item.end);
  const a = Math.round(item.start * 30), z = a + m.frames;
  return {
    m, input: ['-framerate', '30', '-i', `${m.dir}/%04d.png`],
    // From the picture label `pic` and mask label `mask`, makes [<id>p]: the person with see-through background, at time 0.
    // `tight` pulls the edge in and keeps it soft: on a new background, the old one must not show around the hair.
    person: (pic, mask, tight = false) => `${pic}trim=start_frame=${a}:end_frame=${z},setpts=PTS-STARTPTS,format=rgba[${id}c];${mask}format=gray${tight ? `,lut=y='clip((val-120)*2.4,0,255)',erosion,gblur=sigma=1.5` : ''}[${id}m];[${id}c][${id}m]alphamerge[${id}p]`,
  };
}
// Soft start and end, unless the range starts at the beginning or ends at the end of the video.
export const fades = (item, duration, k = 0.35) => ({ fadeIn: item.start > 0.01 ? k : 0, fadeOut: item.end < duration - 0.01 ? k : 0 });
