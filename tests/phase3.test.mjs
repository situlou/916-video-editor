import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { isolate, root } from './helpers.mjs';
const dir = isolate();
process.env.VIDEO916_EFFECTS = path.join(root, 'plugins/916-video-editor/engine/effects');
const words = [['Hola', 0.3, 0.6], ['somos', 0.7, 1.0], ['Óptica', 1.05, 1.5], ['Grunning', 1.55, 2.0], ['tres', 2.5, 2.9], ['mil', 3.0, 3.4], ['clientes', 3.5, 4.0]]
  .map(([text, start, end], i) => ({ id: `w${i + 1}`, text, start, end, confidence: 0.9 }));
fs.writeFileSync(path.join(dir, 'words.json'), JSON.stringify(words));
process.env.VIDEO916_FAKE_WORDS = path.join(dir, 'words.json');
const project = await import('../plugins/916-video-editor/engine/lib/project.mjs');
const { add } = await import('../plugins/916-video-editor/engine/lib/recipe.mjs');
const { compile } = await import('../plugins/916-video-editor/engine/lib/compile.mjs');
const { preview } = await import('../plugins/916-video-editor/engine/lib/preview.mjs');
const { exportFinal } = await import('../plugins/916-video-editor/engine/lib/export.mjs');
const { setBrand } = await import('../plugins/916-video-editor/engine/lib/brand.mjs');
const { setConsent } = await import('../plugins/916-video-editor/engine/lib/profile.mjs');
const { toFinal } = await import('../plugins/916-video-editor/engine/lib/timeline.mjs');
const { probe } = await import('../plugins/916-video-editor/engine/lib/sources.mjs');
const anchor = (start, end) => ({ source: 's1', start, end });
const video = (file) => { execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=720x1280:r=30:d=6', '-f', 'lavfi', '-i', 'sine=frequency=300:d=6', '-pix_fmt', 'yuv420p', '-shortest', file]); return file; };
setConsent(true);
setBrand({ name: 'Óptica Grunning', logo: null, colors: ['#0B1F3A', '#F2C14E', '#FFFFFF'] });

test('bad phase 3 steps add nothing', async () => {
  const p = await project.create([video(path.join(dir, 'a.mp4'))], 'bad3');
  const evil = path.join(dir, 'evil.svg'); fs.writeFileSync(evil, '<svg><script>x</script></svg>');
  for (const [step, code] of [
    [{ command: 'infographic', anchor: anchor(1, 2), options: { template: 'counter', data: { value: 'mucho', label: 'x' } } }, 'BAD_DATA'],
    [{ command: 'infographic', anchor: anchor(1, 2), options: { template: 'map', data: {} } }, 'BAD_OPTION'],
    [{ command: 'object', anchor: anchor(1, 2), options: { name: 'dragon' } }, 'BAD_OPTION'],
    [{ command: 'object', anchor: anchor(1, 2), options: { svgFile: evil } }, 'UNSAFE_SVG'],
    [{ command: 'slow-motion', anchor: anchor(1, 1.1), options: {} }, 'BAD_TIME'],
    [{ command: 'slow-motion', anchor: anchor(1, 2), options: { speed: 0.05 } }, 'BAD_OPTION'],
  ]) await assert.rejects(add(p, [step]), { code }, JSON.stringify(step));
  await add(p, [{ command: 'slow-motion', anchor: anchor(1, 2), options: {} }]);
  await assert.rejects(add(p, [{ command: 'slow-motion', anchor: anchor(1.5, 3), options: {} }]), { code: 'SLOW_OVERLAP' });
});

test('infographic, object, and slow motion with earlier effects; captions stay with their words', async () => {
  const own = path.join(dir, 'mine.svg'); fs.writeFileSync(own, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#22C55E"/></svg>');
  const p = await project.create([video(path.join(dir, 'b ñ.mp4'))], 'todo3');
  await add(p, [{ command: 'captions', options: { mode: 'karaoke' } }, { command: 'zoom', anchor: anchor(0.2, 1.0), options: {} }, { command: 'look', options: { look: 'vivid' } }]);
  await add(p, [{ command: 'slow-motion', anchor: anchor(1.0, 2.0), options: { speed: 0.5 } }]);
  await add(p, [{ command: 'infographic', anchor: anchor(2.5, 3.4), options: { template: 'counter', data: { value: 3000, label: 'clientes' }, duration: 2 } },
    { command: 'infographic', anchor: anchor(4.0, 4.5), options: { template: 'bar', missing: { ask: '¿Qué números van en la barra?' }, duration: 1.5 } },
    { command: 'object', anchor: anchor(0.3, 0.6), options: { name: 'glasses' } }, { command: 'object', anchor: anchor(4.5, 5), options: { svgFile: own, position: 'top-left' } },
    { command: 'sound', anchor: anchor(2.5, 2.6), options: { sound: 'appear' } }]);
  fs.writeFileSync(own, 'changed later');
  const plan = await compile(p);
  assert.ok(Math.abs(plan.duration - 7) < 0.04, `length ${plan.duration}`);
  // Each word inside or after the slow part lands on the frame where its sound is.
  for (const w of words) {
    const expected = w.start < 1 ? w.start : w.start < 2 ? 1 + (w.start - 1) * 2 : w.start + 1;
    assert.ok(Math.abs(toFinal(plan.segments, 's1', w.start) - expected) <= 1 / 30 + 1e-9, `${w.text}`);
  }
  const counter = plan.items.find((i) => i.options.template === 'counter');
  assert.ok(Math.abs(counter.start - 3.5) < 0.04);
  const pv = await preview(p);
  const drawn = fs.readdirSync(path.join(p.dir, 'cache')).filter((n) => n.startsWith('draw-'));
  assert.equal(drawn.length, 4);
  const out = await exportFinal(project.open(p.dir)), v = await probe(out.file);
  assert.deepEqual([v.width, v.height, v.hasAudio], [1080, 1920, true]);
  assert.ok(Math.abs(v.duration - plan.duration) < 0.1);
  assert.deepEqual(out.inactive.map((i) => i.reason), ['It has no data yet.']);
  assert.ok(fs.existsSync(pv.file));
});
