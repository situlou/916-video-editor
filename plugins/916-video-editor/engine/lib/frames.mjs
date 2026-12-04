import fs from 'node:fs';
import path from 'node:path';
import { ffmpeg } from './run.mjs';
import { probe } from './sources.mjs';
import { needConsent } from './profile.mjs';
import { fail } from './errors.mjs';

// Saves up to 6 check frames from the last preview.
export async function frames(project, times) {
  needConsent();
  if (!project.lastPreview) fail('NO_PREVIEW', 'Make a preview first.');
  if (!times.length || times.length > 6 || times.some((t) => !Number.isFinite(t) || t < 0)) fail('FRAME_LIMIT', 'Choose 1 to 6 times in seconds.');
  const { duration } = await probe(path.join(project.dir, 'previews', project.lastPreview));
  if (times.some((t) => t > duration - 0.05)) fail('TIME_OUTSIDE', `The last preview lasts ${duration.toFixed(1)} seconds.`);
  const dir = path.join(project.dir, 'frames'), out = [];
  // Old frames are removed one by one: the folder itself may be open in another window.
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/^frame-\d+\.jpg$/.test(f)) fs.rmSync(path.join(dir, f), { force: true });
  for (const [i, t] of times.entries()) {
    const file = path.join(dir, `frame-${i + 1}.jpg`);
    await ffmpeg(['-v', 'error', '-ss', String(t), '-i', path.join(project.dir, 'previews', project.lastPreview), '-frames:v', '1', file]);
    if (fs.existsSync(file)) out.push(file);
  }
  return out;
}
