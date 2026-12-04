import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// VIDEO916_HOME lets tests use a separate folder.
export const home = () => process.env.VIDEO916_HOME || path.join(os.homedir(), '.916-video');
export const profileDir = () => path.join(home(), 'profile');
export const modelsDir = () => path.join(home(), 'models');
export const python = () => process.env.VIDEO916_PYTHON || path.join(home(), 'venv', 'Scripts', 'python.exe');
