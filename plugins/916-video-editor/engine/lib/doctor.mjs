import fs from 'node:fs';
import { run } from './run.mjs';
import { home, python } from './paths.mjs';

export const edgePath = () => ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((f) => fs.existsSync(f)) ?? null;
export async function doctor() {
  const ok = async (program, args) => { try { return (await run(program, args, { timeout: 90_000 })).code === 0; } catch { return false; } };
  fs.mkdirSync(home(), { recursive: true });
  const space = fs.statfsSync(home());
  const checks = { node: Number(process.versions.node.split('.')[0]) >= 22, ffmpeg: await ok('ffmpeg', ['-version']), ffprobe: await ok('ffprobe', ['-version']), edge: Boolean(edgePath()),
    python: await ok(python(), ['-c', 'import mediapipe, faster_whisper']), space: space.bavail * space.bsize > 5e9 };
  return { ready: Object.values(checks).every(Boolean), checks };
}
