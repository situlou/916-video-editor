// Sound effects are made with FFmpeg tones and noise, so no outside sound files are needed.
import fs from 'node:fs';
import path from 'node:path';
import { ENGINE, home } from './paths.mjs';
import { readJson, hashText } from './files.mjs';
import { ffmpeg } from './run.mjs';
import { fail } from './errors.mjs';

export const recipes = () => readJson(path.join(ENGINE, 'sounds', 'sounds.json'), {});
export const names = () => Object.keys(recipes());
export async function soundFile(name) {
  const recipe = recipes()[name] ?? fail('UNKNOWN_SOUND', `Use one of these sounds: ${names().join(', ')}.`);
  const file = path.join(home(), 'sounds', `${name}-${hashText(recipe)}.wav`);
  if (fs.existsSync(file)) return file;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.wav`;
  await ffmpeg(['-v', 'error', '-f', 'lavfi', '-i', recipe, '-ac', '2', '-c:a', 'pcm_s16le', tmp]);
  fs.renameSync(tmp, file);
  return file;
}
