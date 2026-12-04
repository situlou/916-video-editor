import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
export const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), '916 prueba ñ '));
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Points the engine at a throwaway home and the test effects.
export function isolate() { const dir = temp(); process.env.VIDEO916_HOME = path.join(dir, 'home'); process.env.VIDEO916_EFFECTS = path.join(root, 'tests/fixtures'); return dir; }
export function sample(file, { seconds = 2, size = '360x640', audio = true } = {}) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `testsrc2=s=${size}:r=30:d=${seconds}`, ...(audio ? ['-f', 'lavfi', '-i', `sine=frequency=440:d=${seconds}`] : []), '-pix_fmt', 'yuv420p', '-shortest', file]);
  return file;
}
export const fakeProject = (dir, sources = [{ id: 's1', path: 'x', hash: 'x', duration: 10 }]) => {
  const d = path.join(dir, 'p'); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'recipe.json'), '{"version":1,"steps":[]}');
  return { dir: d, version: 1, name: 'p', sources, lastPreview: null };
};
