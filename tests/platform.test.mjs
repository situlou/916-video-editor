// Windows and Mac: where the engine finds its Python, browser, and Arial, and that both setup scripts agree.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { root, isolate } from './helpers.mjs';

const plugin = path.join(root, 'plugins/916-video-editor');
const lib = (name) => import(`../plugins/916-video-editor/engine/lib/${name}.mjs`);
isolate();

test('python: Scripts/python.exe on Windows, bin/python3 on a Mac', async () => {
  const { python, home } = await lib('paths');
  const saved = process.env.VIDEO916_PYTHON;
  delete process.env.VIDEO916_PYTHON;
  try {
    assert.equal(python('win32'), path.join(home(), 'venv', 'Scripts', 'python.exe'));
    assert.equal(python('darwin'), path.join(home(), 'venv', 'bin', 'python3'));
  } finally { if (saved !== undefined) process.env.VIDEO916_PYTHON = saved; }
});

test('python: VIDEO916_PYTHON wins on every system', async () => {
  const { python } = await lib('paths');
  const saved = process.env.VIDEO916_PYTHON;
  process.env.VIDEO916_PYTHON = 'custom-python';
  try { assert.equal(python('win32'), 'custom-python'); assert.equal(python('darwin'), 'custom-python'); }
  finally { if (saved === undefined) delete process.env.VIDEO916_PYTHON; else process.env.VIDEO916_PYTHON = saved; }
});

test('browser: Edge on Windows; Edge first, then Chrome, on a Mac; none on Linux', async () => {
  const { browserCandidates } = await lib('doctor');
  assert.ok(browserCandidates('win32').every((f) => f.endsWith('msedge.exe')));
  const mac = browserCandidates('darwin', '/Users/ana');
  assert.equal(mac[0], path.join('/Applications', 'Microsoft Edge.app/Contents/MacOS/Microsoft Edge'));
  assert.equal(mac[1], path.join('/Applications', 'Google Chrome.app/Contents/MacOS/Google Chrome'));
  assert.ok(mac.includes(path.join('/Users/ana/Applications', 'Google Chrome.app/Contents/MacOS/Google Chrome')));
  assert.deepEqual(browserCandidates('linux'), []);
});

test('Arial: Windows and Mac system folders; none elsewhere', async () => {
  const { arialFiles } = await lib('ass');
  assert.deepEqual(arialFiles('win32'), { regular: 'C:/Windows/Fonts/arial.ttf', bold: 'C:/Windows/Fonts/arialbd.ttf' });
  assert.match(arialFiles('darwin').bold, /^\/System\/Library\/Fonts\/Supplemental\/Arial Bold\.ttf$/);
  assert.equal(arialFiles('linux'), null);
});

test('setup.sh and setup.ps1 download the same models and print the same lines', () => {
  const sh = fs.readFileSync(path.join(plugin, 'setup.sh'), 'utf8'), ps = fs.readFileSync(path.join(plugin, 'setup.ps1'), 'utf8');
  const hashes = (t) => [...t.matchAll(/\b[0-9A-F]{64}\b/g)].map((m) => m[0]);
  assert.deepEqual(hashes(sh), hashes(ps));
  assert.equal(hashes(sh).length, 2);
  for (const line of ['READY', 'MISSING', 'NEEDS_SETUP', 'FAILED']) { assert.ok(sh.includes(line), line); assert.ok(ps.includes(line), line); }
  assert.ok(!sh.includes('\r'), 'setup.sh must have LF line ends');
});

test('the guide checks for Windows or a Mac and names both setup scripts', () => {
  const guide = fs.readFileSync(path.join(plugin, 'engine/GUIDE.md'), 'utf8');
  for (const text of ['Win32NT', 'uname -s', 'Darwin', 'setup.ps1', 'setup.sh', '--install', '-Install']) assert.ok(guide.includes(text), text);
  for (const dir of fs.readdirSync(path.join(plugin, 'skills'))) {
    assert.match(fs.readFileSync(path.join(plugin, 'skills', dir, 'SKILL.md'), 'utf8'), /Windows PC or Mac/, dir);
  }
});
