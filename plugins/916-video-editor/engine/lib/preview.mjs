import path from 'node:path';
import { compile } from './compile.mjs';
import { renderPicture } from './render.mjs';
import { ffmpeg } from './run.mjs';
import { nextName, keepLast } from './cache.mjs';
import { save } from './project.mjs';
import { readJson, writeJson } from './files.mjs';
import { toSource } from './timeline.mjs';
import { fail } from './errors.mjs';

export async function preview(project) {
  const plan = await compile(project), dir = path.join(project.dir, 'previews');
  const picture = await renderPicture(project, plan);
  const name = nextName(dir, 'preview', '.mp4'), file = path.join(dir, name);
  await ffmpeg(['-v', 'error', '-i', picture, '-vf', 'scale=540:960', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', file]);
  writeJson(file.replace(/mp4$/, 'json'), { segments: plan.segments, duration: plan.duration });
  save({ ...project, lastPreview: name });
  keepLast(dir, /\.mp4$/, 3); keepLast(dir, /\.json$/, 3);
  return { file, duration: plan.duration, items: plan.items, inactive: plan.inactive };
}
// Finds which original moment a preview time shows.
export function moment(project, seconds) {
  if (!project.lastPreview) fail('NO_PREVIEW', 'Make a preview before using a time.');
  const table = readJson(path.join(project.dir, 'previews', project.lastPreview.replace(/mp4$/, 'json')), null);
  return (table && toSource(table.segments, seconds)) ?? fail('TIME_OUTSIDE', `The last preview lasts ${table?.duration.toFixed(1)} seconds.`, { duration: table?.duration });
}
