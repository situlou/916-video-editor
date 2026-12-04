import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { checkSvg } from '../plugins/916-video-editor/engine/lib/svg-check.mjs';
import { root } from './helpers.mjs';
test('library drawings pass the check', () => {
  const dir = path.join(root, 'plugins/916-video-editor/engine/objects');
  for (const f of fs.readdirSync(dir)) assert.ok(checkSvg(fs.readFileSync(path.join(dir, f), 'utf8')), f);
});
test('scripts, links, outside files, and odd markup are refused', () => {
  const ok = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs><linearGradient id="a"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect width="10" height="10" fill="url(#a)"/></svg>';
  assert.ok(checkSvg(ok));
  for (const bad of [
    '<svg><script>alert(1)</script></svg>',
    '<svg onload="alert(1)"></svg>',
    '<svg><image href="http://x/a.png"/></svg>',
    '<svg><use href="file:///c:/x.svg#a"/></svg>',
    '<svg><rect fill="url(http://x/a)"/></svg>',
    '<svg><foreignObject><div/></foreignObject></svg>',
    '<!DOCTYPE svg [<!ENTITY x "y">]><svg>&x;</svg>',
    '<svg><style>@import url(x.css)</style></svg>',
    '<svg><rect style="fill:red"/></svg>',
    '<svg><a xlink:href="javascript:alert(1)"><rect/></a></svg>',
    '<rect/>',
    '<svg><rect x="1" <script>/></svg>',
  ]) assert.throws(() => checkSvg(bad), { code: 'UNSAFE_SVG' }, bad);
});
