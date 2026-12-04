import fs from 'node:fs';
import path from 'node:path';
import { profileDir } from './paths.mjs';
import { readJson, writeJson } from './files.mjs';
import { check } from './schema.mjs';
import { fail } from './errors.mjs';

const file = () => path.join(profileDir(), 'brand.json');
export const getBrand = () => readJson(file(), null);

// logo: a file path, or null when the person said they have none.
export function setBrand(input) {
  const colors = [...new Set((input.colors ?? []).map((c) => String(c).trim().toUpperCase()))];
  if (colors.length < 3) fail('BRAND_COLORS', 'The brand needs at least 3 different colors.');
  if (input.logo === undefined) fail('BRAND_LOGO', 'Ask for a logo file, or save null when there is no logo.');
  const copy = (source, kinds, name) => {
    const ext = path.extname(source).toLowerCase();
    if (!fs.existsSync(source)) fail('FILE_MISSING', `This file does not exist: ${source}`);
    if (!kinds.includes(ext)) fail('FILE_TYPE', `Use one of these file types: ${kinds.join(', ')}.`);
    return { source, target: path.join(profileDir(), `${name}-${Date.now()}${ext}`) };
  };
  const logo = input.logo === null ? null : copy(input.logo, ['.png', '.jpg', '.jpeg', '.webp'], 'logo');
  const font = input.font ? copy(input.font, ['.ttf', '.otf'], 'font') : null;
  const brand = check('brand', { version: 1, name: String(input.name ?? '').trim(), logo: logo?.target ?? null, colors, font: font?.target ?? null });
  fs.mkdirSync(profileDir(), { recursive: true });
  for (const f of [logo, font]) if (f) fs.copyFileSync(f.source, f.target);
  writeJson(file(), brand);
  return brand;
}
