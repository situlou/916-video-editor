// Turns SVG frames into transparent PNG files with Edge (or Chrome on a Mac), 30 frames per call.
// Edge runs without a window and without network, with a throwaway profile.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { edgePath } from './doctor.mjs';
import { fail } from './errors.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function openEdge({ fontCss = '' } = {}) {
  const exe = edgePath() ?? fail('PROGRAM_MISSING', process.platform === 'darwin' ? 'Microsoft Edge or Google Chrome was not found.' : 'Microsoft Edge was not found.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), '916-edge-'));
  const child = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-background-networking', '--disable-sync', '--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND', 'about:blank'], { stdio: 'ignore', windowsHide: true });
  const exited = new Promise((ok) => child.once('exit', ok));
  // Waits for Edge to end before removing its folder. A folder left behind in temp is harmless.
  const close = async () => {
    try { child.kill(); } catch { /* already closed */ }
    await Promise.race([exited, wait(5000)]);
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* still in use */ }
  };
  try {
    let port;
    for (let i = 0; i < 80 && !port; i++) { await wait(150); try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* not yet */ } }
    if (!port) fail('EDGE_FAILED', 'Edge did not start.');
    let page;
    for (let i = 0; i < 40 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch { /* not yet */ } if (!page) await wait(150); }
    if (!page) fail('EDGE_FAILED', 'Edge did not open a page.');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = () => bad(new Error('Edge connection failed.')); });
    let id = 0;
    const pending = new Map();
    ws.onmessage = (e) => { const d = JSON.parse(e.data); pending.get(d.id)?.(d); pending.delete(d.id); };
    const call = (method, params = {}) => new Promise((ok) => { pending.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
    const evaluate = async (expression) => {
      const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.error || r.result?.exceptionDetails) fail('DRAW_FAILED', 'A drawing could not be made.', { detail: JSON.stringify(r.error ?? r.result.exceptionDetails).slice(0, 500) });
      return r.result.result.value;
    };
    // The font style is kept in the page and added to each frame there, so it crosses over only once.
    await evaluate(`window.FONT_CSS = ${JSON.stringify(fontCss)}; true`);
    return {
      async draw(frames, dir) {
        fs.mkdirSync(dir, { recursive: true });
        for (let s = 0; s < frames.length; s += 30) {
          const list = frames.slice(s, s + 30);
          const pngs = await evaluate(`(async () => {
            const cv = new OffscreenCanvas(1080, 1920), x = cv.getContext('2d'), out = [];
            for (const svg of ${JSON.stringify(list)}) {
              const im = new Image();
              im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<style id="font"></style>', '<style>' + window.FONT_CSS + '</style>'));
              await im.decode();
              x.clearRect(0, 0, 1080, 1920); x.drawImage(im, 0, 0, 1080, 1920);
              const u = new Uint8Array(await (await cv.convertToBlob({ type: 'image/png' })).arrayBuffer());
              let q = ''; for (let k = 0; k < u.length; k += 32768) q += String.fromCharCode(...u.subarray(k, k + 32768));
              out.push(btoa(q));
            }
            return out; })()`);
          pngs.forEach((b64, k) => fs.writeFileSync(path.join(dir, `${String(s + k).padStart(4, '0')}.png`), Buffer.from(b64, 'base64')));
        }
      },
      close: async () => { try { ws.close(); } catch { /* closed */ } await close(); },
    };
  } catch (e) { await close(); throw e; }
}
