import fs from 'node:fs';
import { run } from './run.mjs';
import { home, python } from './paths.mjs';
import { findBrowser } from './browser.mjs';

export async function doctor() {
  const ok = async (program, args) => { try { return (await run(program, args, { timeout: 90_000 })).code === 0; } catch { return false; } };
  fs.mkdirSync(home(), { recursive: true });
  const space = fs.statfsSync(home());
  // Captions need FFmpeg built with libass (its `ass` filter).
  const filters = await run('ffmpeg', ['-hide_banner', '-filters'], { timeout: 90_000 }).then((r) => r.out, () => '');
  const checks = { node: Number(process.versions.node.split('.')[0]) >= 22, ffmpeg: /^\s*\S+\s+ass\s/m.test(filters), ffprobe: await ok('ffprobe', ['-version']), browser: findBrowser()?.name ?? false,
    python: await ok(python(), ['-c', 'import mediapipe, faster_whisper']), space: space.bavail * space.bsize > 5e9 };
  return { ready: Object.values(checks).every(Boolean), checks };
}
