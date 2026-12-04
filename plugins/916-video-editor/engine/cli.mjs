#!/usr/bin/env node
// Every command prints one JSON object: { ok, code, message, data }.
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { fail, UserError } from './lib/errors.mjs';
import * as brand from './lib/brand.mjs';
import * as profile from './lib/profile.mjs';
import * as project from './lib/project.mjs';
import * as recipe from './lib/recipe.mjs';
import { compile } from './lib/compile.mjs';
import { preview, moment } from './lib/preview.mjs';
import { exportFinal } from './lib/export.mjs';
import { frames } from './lib/frames.mjs';
import { clean } from './lib/cache.mjs';
import { transcript } from './lib/transcript.mjs';
import { doctor } from './lib/doctor.mjs';
import * as styles from './lib/styles.mjs';

let o = {}, p = [];
// --input is a JSON file, or "-" to read JSON from standard input.
const input = () => { try { return JSON.parse(fs.readFileSync(!o.input || o.input === '-' ? 0 : o.input, 'utf8').replace(/^\uFEFF/, '')); } catch { return fail('BAD_INPUT', 'The input is not valid JSON.'); } };
const here = () => project.open(o.project ?? fail('NO_PROJECT', 'Name the project folder with --project.'));
const commands = {
  doctor,
  'brand get': () => brand.getBrand(),
  'brand set': () => brand.setBrand(input()),
  'consent get': () => profile.getProfile().consent,
  'consent yes': () => profile.setConsent(true),
  'consent no': () => profile.setConsent(false),
  'rules list': () => profile.getProfile().rules,
  'rules add': () => profile.addRule(input().text),
  'rules remove': () => profile.removeRule(Number(p[2])),
  'project new': () => project.create(p.slice(2), o.name),
  'project add': () => project.addSources(here(), p.slice(2)),
  'project list': () => project.list(p[2] ?? process.cwd()),
  'project status': async () => { const pr = here(), pl = await compile(pr); return { dir: pr.dir, sources: pr.sources, lastPreview: pr.lastPreview, duration: pl.duration, items: pl.items, inactive: pl.inactive }; },
  'step add': () => { const i = input(); return recipe.add(here(), i.steps, { owner: i.owner }); },
  'style list': () => styles.list().map((n) => ({ name: n, ...styles.load(n) })),
  'style apply': () => styles.apply(here(), input()),
  undo: () => recipe.undo(here()),
  compile: () => compile(here()),
  preview: () => preview(here()),
  moment: () => moment(here(), Number(p[1])),
  frames: () => frames(here(), p.slice(1).map(Number)),
  words: () => transcript(here(), o.source ?? 's1', { from: Number(o.from ?? 0), to: Number(o.to ?? Infinity) }),
  export: () => exportFinal(here()),
  clean: () => clean(here()),
};
let result;
try {
  const text = { type: 'string' };
  ({ values: o, positionals: p } = parseArgs({ allowPositionals: true, options: { project: text, input: text, name: text, source: text, from: text, to: text } }));
  const key = [p.slice(0, 2).join(' '), p[0]].find((k) => Object.hasOwn(commands, k)) ?? fail('UNKNOWN_COMMAND', `Use one of: ${Object.keys(commands).join(', ')}.`);
  result = { ok: true, code: 'OK', message: 'Done.', data: await commands[key]() ?? null };
} catch (e) {
  result = e instanceof UserError ? { ok: false, code: e.code, message: e.message, data: e.data ?? null } : { ok: false, code: 'INTERNAL', message: e.message, data: null };
  process.exitCode = 1;
}
console.log(JSON.stringify(result));
