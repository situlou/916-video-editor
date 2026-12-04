import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ENGINE, home } from './paths.mjs';
import { fail } from './errors.mjs';

const roots = () => {
  if (process.env.VIDEO916_EFFECTS) return [process.env.VIDEO916_EFFECTS];
  const engines = path.join(home(), 'engine');
  return [path.join(ENGINE, 'effects'), ...(fs.existsSync(engines) ? fs.readdirSync(engines).map((v) => path.join(engines, v, 'effects')) : [])];
};
const safe = (command) => /^[a-z-]+$/.test(command ?? '') ? command : fail('UNKNOWN_EFFECT', `There is no effect named ${command}.`);
export function latest(command) {
  const dir = path.join(roots()[0], safe(command));
  const versions = fs.existsSync(dir) ? fs.readdirSync(dir).map((n) => Number(n.match(/^v(\d+)\.mjs$/)?.[1] ?? 0)) : [];
  return Math.max(0, ...versions) || fail('UNKNOWN_EFFECT', `There is no effect named ${command}.`);
}
// Loads the exact version. A newer one is never used in its place.
export async function load(command, version) {
  for (const root of roots()) {
    const file = path.join(root, safe(command), `v${Number(version)}.mjs`);
    if (fs.existsSync(file)) return import(pathToFileURL(file).href);
  }
  return fail('EFFECT_VERSION_MISSING', `Version ${version} of ${command} is not installed.`);
}
