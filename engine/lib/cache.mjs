import fs from 'node:fs';
import path from 'node:path';
import { hashText } from './files.mjs';

// Makes a file once for each set of inputs, then reuses it.
export async function part(project, kind, inputs, ext, make) {
  const dir = path.join(project.dir, 'cache');
  const target = path.join(dir, `${kind}-${hashText(JSON.stringify(inputs))}${ext}`);
  if (fs.existsSync(target)) { touch(target); return target; }
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${target}.${process.pid}.part${ext}`;
  try { await make(tmp); fs.renameSync(tmp, target); } finally { fs.rmSync(tmp, { force: true }); }
  return target;
}
// Marks a cache entry as used, so cleaning keeps it.
export const touch = (file) => { const now = new Date(); try { fs.utimesSync(file, now, now); } catch { /* gone: nothing to keep */ } };

// Big pieces are only worth keeping while they may be used again: the last 2 renders.
// Pictures and bases keep the 2 newest; drawings and masks keep what the last 2 renders used.
export function trim(project, startedAt) {
  const dir = path.join(project.dir, 'cache'), log = path.join(dir, 'renders.json');
  if (!fs.existsSync(dir)) return;
  let starts = [];
  try { starts = JSON.parse(fs.readFileSync(log, 'utf8')); } catch { /* first render */ }
  starts = [...starts, startedAt].slice(-2);
  fs.writeFileSync(log, JSON.stringify(starts));
  const entries = fs.readdirSync(dir).map((name) => ({ name, at: fs.statSync(path.join(dir, name)).mtimeMs }));
  const remove = (e) => fs.rmSync(path.join(dir, e.name), { recursive: true, force: true });
  for (const kind of ['picture-', 'base-']) entries.filter((e) => e.name.startsWith(kind) && !e.name.includes('.part')).sort((a, b) => b.at - a.at).slice(2).forEach(remove);
  // A small margin: file times on some disks are rounded.
  entries.filter((e) => /^(draw|mask)-[0-9a-f]+$/.test(e.name) && e.at < starts[0] - 2000).forEach(remove);
}

// When a project is done: removes everything that can be made again, except the transcript, which is slow to make.
export function clean(project) {
  let freed = 0;
  const size = (p) => { const s = fs.statSync(p); return s.isDirectory() ? fs.readdirSync(p).reduce((t, n) => t + size(path.join(p, n)), 0) : s.size; };
  for (const sub of ['cache', 'previews']) {
    const dir = path.join(project.dir, sub);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (sub === 'cache' && /^words-.*\.json$/.test(name)) continue;
      const p = path.join(dir, name); freed += size(p); fs.rmSync(p, { recursive: true, force: true });
    }
  }
  return { freedMB: Math.round(freed / 1048576) };
}

export const keepLast = (dir, pattern, count) => {
  const names = fs.readdirSync(dir).filter((n) => pattern.test(n)).sort();
  for (const n of names.slice(0, Math.max(0, names.length - count))) fs.rmSync(path.join(dir, n));
};
export const nextName = (dir, prefix, ext) => {
  fs.mkdirSync(dir, { recursive: true });
  const used = fs.readdirSync(dir).map((n) => Number(n.match(new RegExp(`^${prefix}-(\\d+)`))?.[1] ?? 0));
  return `${prefix}-${String(Math.max(0, ...used) + 1).padStart(3, '0')}${ext}`;
};
