import fs from 'node:fs';
import path from 'node:path';
import { readJson, writeJson } from './files.mjs';
import { describe } from './sources.mjs';
import { getBrand } from './brand.mjs';
import { check } from './schema.mjs';
import { fail } from './errors.mjs';

export const save = ({ dir, ...data }) => { writeJson(path.join(dir, 'project.json'), check('project', data)); return { dir, ...data }; };
export async function create(files, name) {
  if (!files?.length) fail('NO_VIDEO', 'Name at least one video.');
  const clean = String(name || path.parse(files[0]).name).normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').slice(0, 60).replace(/^\.+|[. ]+$/g, '');
  if (!clean) fail('BAD_NAME', 'The project needs a name.');
  const dir = path.join(path.dirname(path.resolve(files[0])), '916-projects', clean);
  if (fs.existsSync(path.join(dir, 'project.json'))) fail('PROJECT_EXISTS', `A project with this name exists: ${dir}`, { dir });
  const sources = [];
  for (const [i, f] of files.entries()) sources.push(await describe(f, `s${i + 1}`));
  writeJson(path.join(dir, 'recipe.json'), { version: 1, steps: [] });
  return save({ dir, version: 1, name: clean, createdAt: new Date().toISOString(), brand: getBrand(), sources, lastPreview: null });
}
export function open(dir) {
  const data = readJson(path.join(dir, 'project.json'), null);
  if (!data) fail('NO_PROJECT', `No project was found here: ${dir}`);
  return { dir: path.resolve(dir), ...check('project', data) };
}
export function list(folder) {
  const root = path.join(folder, '916-projects');
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root).map((n) => path.join(root, n, 'recipe.json')).filter((f) => fs.existsSync(f))
    .map((f) => ({ dir: path.dirname(f), changedAt: fs.statSync(f).mtime.toISOString() })).sort((a, b) => b.changedAt.localeCompare(a.changedAt));
}
// Adds more videos to a project. New ids continue the numbering.
export async function addSources(project, files) {
  if (!files?.length) fail('NO_VIDEO', 'Name at least one video.');
  const sources = [...project.sources];
  for (const f of files) sources.push(await describe(f, `s${sources.length + 1}`));
  return save({ ...project, sources });
}
