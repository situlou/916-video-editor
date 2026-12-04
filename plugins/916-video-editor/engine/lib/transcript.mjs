import path from 'node:path';
import { part } from './cache.mjs';
import { run } from './run.mjs';
import { readJson } from './files.mjs';
import { ENGINE, python } from './paths.mjs';
import { getBrand } from './brand.mjs';
import { needConsent } from './profile.mjs';
import { fail } from './errors.mjs';

// Words with times in the original video. The brand name helps the model spell it.
export async function transcript(project, sourceId, { from = 0, to = Infinity } = {}) {
  needConsent();
  const source = project.sources.find((s) => s.id === sourceId) ?? fail('NO_SOURCE', `There is no video named ${sourceId}.`);
  const hint = (project.brand ?? getBrand())?.name ?? '';
  if (!source.hasAudio) return [];
  // Tests give fixed words instead of running the speech model.
  if (process.env.VIDEO916_FAKE_WORDS) return readJson(process.env.VIDEO916_FAKE_WORDS).filter((w) => w.end > from && w.start < to);
  const file = await part(project, 'words', { hash: source.hash, hint, v: 1 }, '.json', (target) =>
    run(python(), [path.join(ENGINE, 'python', 'transcribe.py'), source.path, target, hint]));
  return readJson(file).filter((w) => w.end > from && w.start < to);
}
