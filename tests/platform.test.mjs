import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { findBrowsers, openBrowser } from '../plugins/916-video-editor/engine/lib/browser.mjs';
import { python } from '../plugins/916-video-editor/engine/lib/paths.mjs';

const withBrowser = async (value, fn) => {
  const old = process.env.VIDEO916_BROWSER;
  process.env.VIDEO916_BROWSER = value;
  try { return await fn(); } finally { if (old === undefined) delete process.env.VIDEO916_BROWSER; else process.env.VIDEO916_BROWSER = old; }
};

test('the chosen browser is the only one tried, and a missing one is reported', async () => {
  await withBrowser(process.execPath, () => assert.deepEqual(findBrowsers().map((b) => b.path), [process.execPath]));
  await withBrowser(path.join(os.tmpdir(), 'no-such-browser'), async () => {
    assert.deepEqual(findBrowsers(), []);
    await assert.rejects(openBrowser(), { code: 'PROGRAM_MISSING' });
  });
});

test('a browser that does not start fails clearly instead of waiting forever', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'browser-'));
  const fake = path.join(dir, process.platform === 'win32' ? 'fake.cmd' : 'fake.sh');
  fs.writeFileSync(fake, process.platform === 'win32' ? '@exit /b 1\r\n' : '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  try { await withBrowser(fake, () => assert.rejects(openBrowser(), { code: 'BROWSER_FAILED' })); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a program that starts but is not a browser fails clearly too', async () => {
  // Node itself refuses the browser options and ends at once, on every system.
  await withBrowser(process.execPath, () => assert.rejects(openBrowser(), { code: 'BROWSER_FAILED' }));
});

test('the Python environment is where setup made it on this system', { skip: Boolean(process.env.VIDEO916_PYTHON) && 'VIDEO916_PYTHON is set' }, () => {
  const tail = process.platform === 'win32' ? path.join('venv', 'Scripts', 'python.exe') : path.join('venv', 'bin', 'python');
  assert.ok(python().endsWith(tail), python());
});

test('on a Mac, Chromium browsers come first and Safari last', { skip: process.platform !== 'darwin' && 'Mac only' }, async () => {
  await withBrowser('', () => {
    const kinds = findBrowsers().map((b) => b.kind);
    assert.ok(kinds.indexOf('safari') === -1 || kinds.indexOf('safari') === kinds.length - 1, kinds.join(','));
  });
});
