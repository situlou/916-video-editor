import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { run } from './run.mjs';
import { home, python } from './paths.mjs';

// The browser that draws the frames: Edge on Windows; Edge or Google Chrome on a Mac, where Edge does not come with the system.
export function browserCandidates(platform = process.platform, homeDir = os.homedir()) {
  if (platform === 'win32') return ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'];
  if (platform !== 'darwin') return [];
  const apps = ['Microsoft Edge.app/Contents/MacOS/Microsoft Edge', 'Google Chrome.app/Contents/MacOS/Google Chrome'];
  return ['/Applications', path.join(homeDir, 'Applications')].flatMap((dir) => apps.map((app) => path.join(dir, app)));
}
export const edgePath = () => browserCandidates().find((f) => fs.existsSync(f)) ?? null;
export async function doctor() {
  const ok = async (program, args) => { try { return (await run(program, args, { timeout: 90_000 })).code === 0; } catch { return false; } };
  fs.mkdirSync(home(), { recursive: true });
  const space = fs.statfsSync(home());
  const checks = { node: Number(process.versions.node.split('.')[0]) >= 22, ffmpeg: await ok('ffmpeg', ['-version']), ffprobe: await ok('ffprobe', ['-version']), edge: Boolean(edgePath()),
    python: await ok(python(), ['-c', 'import mediapipe, faster_whisper']), space: space.bavail * space.bsize > 5e9 };
  return { ready: Object.values(checks).every(Boolean), checks };
}
