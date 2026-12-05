import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// VIDEO916_HOME lets tests use a separate folder.
export const home = () => process.env.VIDEO916_HOME || path.join(os.homedir(), '.916-video');
export const profileDir = () => path.join(home(), 'profile');
export const modelsDir = () => path.join(home(), 'models');
export const python = () => process.env.VIDEO916_PYTHON || (process.platform === 'win32' ? path.join(home(), 'venv', 'Scripts', 'python.exe') : path.join(home(), 'venv', 'bin', 'python'));
// Homebrew's plain ffmpeg has no libass, so captions need ffmpeg-full, which Homebrew keeps off the PATH.
// Its folder goes first in the PATH of every program the engine starts (Python reads frames with it too).
const FFMPEG_FULL = ['/opt/homebrew/opt/ffmpeg-full/bin', '/usr/local/opt/ffmpeg-full/bin'];
export const programEnv = () => {
  const dir = process.platform === 'darwin' && FFMPEG_FULL.find((d) => fs.existsSync(path.join(d, 'ffmpeg')));
  return dir ? { ...process.env, PATH: `${dir}${path.delimiter}${process.env.PATH ?? ''}` } : process.env;
};
