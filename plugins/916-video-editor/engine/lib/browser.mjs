// Turns SVG frames into transparent PNG files in a browser, 30 frames per call.
// Chromium browsers (Edge, Chrome, Brave, Chromium) run without a window and without network, with a throwaway profile.
// On a Mac with none of them, Safari is used through safaridriver: it shows a window and needs
// "Allow remote automation" turned on once.
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fail } from './errors.mjs';

const WINDOWS = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'];
const MAC_APPS = ['Microsoft Edge', 'Google Chrome', 'Brave Browser', 'Chromium'];
const SAFARI_DRIVER = '/usr/bin/safaridriver';

// Browsers to draw with, best first: [{ kind: 'chromium' | 'safari', name, path }].
// VIDEO916_BROWSER may be 'safari' or the path of a Chromium browser, to use only that one.
export function findBrowsers() {
  const wanted = process.env.VIDEO916_BROWSER;
  if (wanted === 'safari') return fs.existsSync(SAFARI_DRIVER) ? [{ kind: 'safari', name: 'Safari', path: SAFARI_DRIVER }] : [];
  if (wanted) return fs.existsSync(wanted) ? [{ kind: 'chromium', name: path.basename(wanted), path: wanted }] : [];
  if (process.platform === 'win32') return WINDOWS.filter((f) => fs.existsSync(f)).slice(0, 1).map((exe) => ({ kind: 'chromium', name: 'Microsoft Edge', path: exe }));
  if (process.platform !== 'darwin') return [];
  const found = [];
  for (const name of MAC_APPS) {
    const exe = ['/Applications', path.join(os.homedir(), 'Applications')].map((apps) => path.join(apps, `${name}.app`, 'Contents', 'MacOS', name)).find((f) => fs.existsSync(f));
    if (exe) found.push({ kind: 'chromium', name, path: exe });
  }
  if (fs.existsSync(SAFARI_DRIVER)) found.push({ kind: 'safari', name: 'Safari', path: SAFARI_DRIVER });
  return found;
}
export const findBrowser = () => findBrowsers()[0] ?? null;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Waits for a program to end, at most ms. The timer is cleared so it does not keep Node running.
const waitExit = (exited, ms) => { let t; return Promise.race([exited, new Promise((r) => { t = setTimeout(r, ms); })]).finally(() => clearTimeout(t)); };
const MISSING = 'No browser to draw with was found. Install Microsoft Edge or Google Chrome.';

// Defined once in the page. The font style stays there and is added to each frame, so it crosses over only once.
const pageCode = (fontCss) => `window.FONT_CSS = ${JSON.stringify(fontCss)};
window.drawFrames = async (svgs) => {
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
  const x = cv.getContext('2d'), out = [];
  for (const svg of svgs) {
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<style id="font"></style>', '<style>' + window.FONT_CSS + '</style>'));
    await im.decode();
    x.clearRect(0, 0, 1080, 1920); x.drawImage(im, 0, 0, 1080, 1920);
    out.push(cv.toDataURL('image/png').slice('data:image/png;base64,'.length));
  }
  return out;
};
true`;

// Returns { draw(frames, dir), close() } for the browser findBrowser() picks.
export async function openBrowser({ fontCss = '' } = {}) {
  const browsers = findBrowsers();
  if (!browsers.length) fail('PROGRAM_MISSING', MISSING);
  // A browser that does not start (for example an old or broken install) gives way to the next one.
  let page, last;
  for (const b of browsers) {
    try { page = b.kind === 'safari' ? await openSafari() : await openChromium(b.path); break; } catch (e) { last = e; }
  }
  if (!page) throw last;
  try {
    await page.evaluate(pageCode(fontCss));
  } catch (e) { await page.close(); throw e; }
  return {
    async draw(frames, dir) {
      fs.mkdirSync(dir, { recursive: true });
      for (let s = 0; s < frames.length; s += 30) {
        const pngs = await page.evaluate(`window.drawFrames(${JSON.stringify(frames.slice(s, s + 30))})`);
        pngs.forEach((b64, k) => fs.writeFileSync(path.join(dir, `${String(s + k).padStart(4, '0')}.png`), Buffer.from(b64, 'base64')));
      }
    },
    close: page.close,
  };
}

async function openChromium(exe) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), '916-browser-'));
  // On a Mac, Chrome would otherwise ask for the keychain password for its throwaway profile.
  const mac = process.platform === 'darwin' ? ['--use-mock-keychain', '--password-store=basic'] : [];
  let child;
  // spawn throws at once for some files it cannot start (on Windows, for example a .cmd file): report it like any browser that does not start.
  try {
    child = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', ...mac,
      '--disable-extensions', '--disable-background-networking', '--disable-sync', '--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND', 'about:blank'], { stdio: 'ignore', windowsHide: true });
  } catch {
    fs.rmSync(profile, { recursive: true, force: true });
    fail('BROWSER_FAILED', 'The browser did not start.');
  }
  let gone = false;
  const exited = new Promise((ok) => { child.once('exit', () => { gone = true; ok(); }); child.once('error', () => { gone = true; ok(); }); });
  let ws;
  // Waits for the browser to end before removing its folder. A folder left behind in temp is harmless.
  const close = async () => {
    try { ws?.close(); } catch { /* closed */ }
    try { child.kill(); } catch { /* already closed */ }
    await waitExit(exited, 5000);
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* still in use */ }
  };
  try {
    let port;
    for (let i = 0; i < 80 && !port && !gone; i++) { await wait(150); try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* not yet */ } }
    if (!port) fail('BROWSER_FAILED', 'The browser did not start.');
    let target;
    for (let i = 0; i < 40 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch { /* not yet */ } if (!target) await wait(150); }
    if (!target) fail('BROWSER_FAILED', 'The browser did not open a page.');
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = () => bad(new Error('Browser connection failed.')); });
    let id = 0;
    const pending = new Map();
    ws.onmessage = (e) => { const d = JSON.parse(e.data); pending.get(d.id)?.(d); pending.delete(d.id); };
    const call = (method, params = {}) => new Promise((ok) => { pending.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
    const evaluate = async (expression) => {
      const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.error || r.result?.exceptionDetails) fail('DRAW_FAILED', 'A drawing could not be made.', { detail: JSON.stringify(r.error ?? r.result.exceptionDetails).slice(0, 500) });
      return r.result.result.value;
    };
    return { evaluate, close };
  } catch (e) { await close(); throw e; }
}

const freePort = () => new Promise((ok, bad) => {
  const s = net.createServer().once('error', bad).listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
});

// Safari through WebDriver (safaridriver ships with macOS). Only one Safari session can run at a time.
async function openSafari() {
  const port = await freePort();
  const child = spawn(SAFARI_DRIVER, ['-p', String(port)], { stdio: 'ignore' });
  let gone = false;
  const exited = new Promise((ok) => { child.once('exit', () => { gone = true; ok(); }); child.once('error', () => { gone = true; ok(); }); });
  const base = `http://127.0.0.1:${port}`;
  const send = async (method, url, body) => {
    const r = await fetch(base + url, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    return (await r.json()).value;
  };
  let session;
  const close = async () => {
    if (session) { try { await send('DELETE', `/session/${session}`); } catch { /* already closed */ } }
    try { child.kill(); } catch { /* already closed */ }
    await waitExit(exited, 5000);
  };
  try {
    let ready = false;
    for (let i = 0; i < 60 && !ready && !gone; i++) { await wait(150); try { ready = (await send('GET', '/status')).ready === true; } catch { /* not yet */ } }
    if (!ready) fail('BROWSER_FAILED', 'Safari automation did not start.');
    const made = await send('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } });
    if (!made.sessionId) {
      if (/remote automation/i.test(made.message ?? '')) {
        fail('SAFARI_AUTOMATION_OFF', 'Safari does not allow drawing yet. In Safari, open Settings > Advanced and turn on "Show features for web developers", then in the Developer tab turn on "Allow remote automation". Or install Google Chrome or Microsoft Edge.');
      }
      fail('BROWSER_FAILED', 'Safari could not be opened for drawing.', { detail: String(made.message ?? '').slice(0, 500) });
    }
    session = made.sessionId;
    await send('POST', `/session/${session}/timeouts`, { script: 600_000 });
    const evaluate = async (expression) => {
      const v = await send('POST', `/session/${session}/execute/async`, {
        script: `const done = arguments[arguments.length - 1]; Promise.resolve().then(() => (0, eval)(arguments[0])).then((value) => done({ value }), (e) => done({ failed: String(e) }));`,
        args: [expression],
      });
      if (!v || v.error || v.failed) fail('DRAW_FAILED', 'A drawing could not be made.', { detail: String(v?.failed ?? v?.message ?? '').slice(0, 500) });
      return v.value;
    };
    return { evaluate, close };
  } catch (e) { await close(); throw e; }
}
