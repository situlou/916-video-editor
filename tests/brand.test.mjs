import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isolate } from './helpers.mjs';
const { setBrand, getBrand } = await import('../plugins/916-video-editor/engine/lib/brand.mjs');
const profile = await import('../plugins/916-video-editor/engine/lib/profile.mjs');
const colors = ['#112233', '#445566', '#778899'];
test('needs 3 different valid colors and a logo answer', () => {
  isolate();
  assert.throws(() => setBrand({ name: 'A', logo: null, colors: ['#112233', '#112233', '#445566'] }), { code: 'BRAND_COLORS' });
  assert.throws(() => setBrand({ name: 'A', colors }), { code: 'BRAND_LOGO' });
  assert.throws(() => setBrand({ name: 'A', logo: null, colors: ['red', 'blue', 'green'] }), { code: 'INVALID_DATA' });
  assert.equal(getBrand(), null);
});
test('copies the logo; a bad change keeps the old brand', () => {
  const dir = isolate(), logo = path.join(dir, 'logo ñ.png'); fs.writeFileSync(logo, 'x');
  const b = setBrand({ name: 'Óptica', logo, colors });
  fs.rmSync(logo); assert.ok(fs.existsSync(b.logo));
  assert.throws(() => setBrand({ name: 'B', logo: path.join(dir, 'gone.png'), colors }), { code: 'FILE_MISSING' });
  assert.equal(getBrand().name, 'Óptica');
});
test('consent is needed and the newest rule is first', () => {
  isolate();
  assert.throws(() => profile.needConsent(), { code: 'CONSENT_NEEDED' });
  profile.setConsent(true); profile.needConsent();
  profile.addRule('old'); profile.addRule('new');
  assert.equal(profile.getProfile().rules[0].text, 'new');
});
