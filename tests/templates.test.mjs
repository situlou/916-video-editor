import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { TEMPLATES } from '../plugins/916-video-editor/engine/effects/infographic/v1.mjs';
import { palette, formatNumber } from '../plugins/916-video-editor/engine/lib/draw.mjs';
import { checkSvg } from '../plugins/916-video-editor/engine/lib/svg-check.mjs';
const good = {
  counter: { value: 3000, label: 'clientes', suffix: '+' },
  list: { title: 'Pasos', items: ['Uno', 'Dos', 'Tres'] },
  comparison: { top: { label: 'Antes', value: 3000 }, bottom: { label: 'Ahora', value: 2000 } },
  bar: { bars: [{ label: 'A', value: 10 }, { label: 'B', value: 4.5 }] },
  cards: { cards: [{ title: 'Lentes', text: 'Recetados' }] },
  chat: { messages: [{ from: 'them', text: '¿Precio?' }, { from: 'me', text: 'Desde 20' }] },
  bubble: { text: '¿Todavía no nos conoces?' },
};
test('every template draws valid frames from good data and refuses bad data', () => {
  const p = palette(['#0B1F3A', '#F2C14E', '#FFFFFF']);
  for (const [name, tpl] of Object.entries(TEMPLATES)) {
    const data = tpl.check(good[name]);
    for (const t of [0, 0.5, 3.9]) {
      const { h, body } = tpl.draw(data, { t, duration: 4, p });
      assert.ok(h > 50 && h < 1400, `${name} height ${h}`);
      assert.ok(checkSvg(`<svg>${body.replace(/<text[\s\S]*?<\/text>/g, '')}</svg>`), name);
    }
    assert.throws(() => tpl.check({}), { code: 'BAD_DATA' }, name);
  }
});
test('the counter ends on the exact number and never makes one up', () => {
  const { body } = TEMPLATES.counter.draw(TEMPLATES.counter.check(good.counter), { t: 3.9, duration: 4, p: palette() });
  assert.match(body, />3\.000\+</);
  assert.equal(formatNumber(2.5, 1), '2,5');
  assert.throws(() => TEMPLATES.counter.check({ value: '3000', label: 'x' }), { code: 'BAD_DATA' });
});
test('text is escaped', () => {
  const { body } = TEMPLATES.bubble.draw(TEMPLATES.bubble.check({ text: '<script>x</script> & "y"' }), { t: 1, duration: 4, p: palette() });
  assert.doesNotMatch(body, /<script/);
});
test('list items wait for their words', () => {
  const data = TEMPLATES.list.check(good.list), p = palette();
  const at = (t) => (TEMPLATES.list.draw(data, { t, duration: 4, p, reveal: [0, 1.5, 3] }).body.match(/opacity="1\.000"/g) ?? []).length;
  assert.equal(at(1.0), 1); assert.equal(at(2.0), 2); assert.equal(at(3.6), 3);
});
test('price tag: prices kept as written, discount worked out, nothing invented', async () => {
  const price = await import('../plugins/916-video-editor/engine/effects/price-pop/v1.mjs');
  assert.equal(price.priceValue('$89.900'), 89900); assert.equal(price.priceValue('$29.99'), 29.99); assert.equal(price.priceValue('S/ 1.250,50'), 1250.5);
  const ctx = { anchor: { source: 's1', start: 1, end: 2 }, project: { sources: [{ id: 's1', duration: 10 }] } };
  const o = price.validate({ product: 'Lentes', before: '$89.900', now: '$59.900' }, ctx);
  assert.equal(o.discount, '-33%');
  assert.throws(() => price.validate({ now: 'muy barato' }, ctx), { code: 'BAD_DATA' });
  assert.throws(() => price.validate({ before: '$10' }, ctx), { code: 'BAD_DATA' });
  const frames = price.render({ start: 1, options: o }, { plan: { duration: 10 }, brand: null }).frames;
  assert.match(frames.at(-1), />\$59\.900</);
  assert.ok(checkSvg(frames[60].replace(/<style id="font"><\/style>/, '').replace(/<text[\s\S]*?<\/text>/g, '')));
});

test('price tag: long prices stay inside the card when drawn', { skip: !(await import('../plugins/916-video-editor/engine/lib/browser.mjs')).findBrowser() && 'needs a browser' }, async () => {
  const price = await import('../plugins/916-video-editor/engine/effects/price-pop/v1.mjs');
  const { openBrowser } = await import('../plugins/916-video-editor/engine/lib/browser.mjs');
  const { spawnSync } = await import('node:child_process');
  const ctx = { anchor: { source: 's1', start: 1, end: 2 }, project: { sources: [{ id: 's1', duration: 10 }] } };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'price-'));
  const browser = await openBrowser({ fontCss: '' });
  try {
    for (const [k, now] of ['$99', '$1.250.000', 'S/ 12.999,90', '€ 1.299,99', '$10.000.000,00'].entries()) {
      const o = price.validate({ product: 'Lentes recetados', now }, ctx);
      const { cw } = price.layout(o);
      assert.ok(cw <= 960, `card fits the screen: ${cw}`);
      // A frame after the price has landed and grown, before the tag leaves.
      const frames = price.render({ start: 1, options: o }, { plan: { duration: 10 }, brand: null }).frames;
      // Every digit has stopped on its real value once the roll is over.
      assert.ok(frames[45].includes(`>${now}<`), `${now} has stopped rolling`);
      const frame = frames[60];
      const out = path.join(dir, String(k));
      await browser.draw([frame], out);
      // Any visible pixel to the right of the card means the price left it (12 px allow for the slight tilt).
      const right = 60 + cw + 12;
      const err = spawnSync('ffmpeg', ['-v', 'info', '-i', path.join(out, '0000.png'), '-vf', `alphaextract,crop=${1080 - right}:1920:${right}:0,signalstats,metadata=print:key=lavfi.signalstats.YMAX`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
      assert.equal(Number(err.match(/YMAX=(\d+)/)?.[1]), 0, `${now} leaves the card`);
    }
  } finally { await browser.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
