// Turns a style file into one group of steps. A new style replaces the previous style; the person's own steps stay.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ENGINE } from './paths.mjs';
import { readJson } from './files.mjs';
import { check } from './schema.mjs';
import { add, read, replay } from './recipe.mjs';
import { getBrand } from './brand.mjs';
import { fail } from './errors.mjs';

export const list = () => fs.readdirSync(path.join(ENGINE, 'styles')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
export function load(name) {
  if (!list().includes(name)) fail('UNKNOWN_STYLE', `Use one of these styles: ${list().join(', ')}.`);
  return check('style', readJson(path.join(ENGINE, 'styles', `${name}.json`)));
}
const minutes = (project) => Math.max(1, Math.ceil(project.sources.reduce((n, s) => n + s.duration, 0) / 60 - 1e-9));

// input: { style, steps: [anchored steps Claude chose], options: { command: options the person asked for } }
export async function apply(project, input) {
  const style = load(input?.style);
  const brand = project.brand ?? getBrand();
  if (!brand || brand.colors?.length < 3) fail('BRAND_NEEDED', 'Every style needs the brand first: a logo (or no logo) and at least 3 colors. Run /916-brand.');
  const person = replay(read(project).steps).filter((i) => i.owner === 'person');
  const asked = input.options ?? {}, steps = [];
  // Whole-video effects. If the person already has one of these, theirs stays and the style does not add another.
  for (const [command, options] of Object.entries(style.whole)) {
    if (person.some((i) => i.command === command)) continue;
    steps.push({ command, options: { ...options, ...(asked[command] ?? {}) } });
  }
  // Moments Claude chose, within the style's own amount per minute.
  const count = {};
  for (const s of input.steps ?? []) {
    const rule = style.moments[s.command] ?? fail('NOT_IN_STYLE', `The ${style.name} style does not use ${s.command}. Add it as a separate effect if the person asks.`);
    count[s.command] = (count[s.command] ?? 0) + 1;
    if (count[s.command] > rule.perMinute * minutes(project)) fail('STYLE_LIMIT', `The ${style.name} style uses at most ${rule.perMinute} ${s.command} per minute.`);
    steps.push({ command: s.command, anchor: s.anchor, options: { ...rule.options, ...(asked[s.command] ?? {}), ...(s.options ?? {}) } });
  }
  if (!steps.length) fail('NO_STEPS', 'The style has nothing to add: the person already has these effects.');
  return add(project, steps, { owner: `style:${style.name}-${crypto.randomBytes(3).toString('hex')}` });
}
