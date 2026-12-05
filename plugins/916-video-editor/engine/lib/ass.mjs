// Writes subtitle files that FFmpeg draws with libass. Files are named by their content.
import fs from 'node:fs';
import path from 'node:path';
import { hashText } from './files.mjs';
import { familyName } from './fonts.mjs';

const stamp = (t) => { const c = Math.max(0, Math.round(t * 100)); return `${Math.floor(c / 360000)}:${String(Math.floor(c / 6000) % 60).padStart(2, '0')}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`; };

// styles: [{name, size, color, secondary (karaoke color before a word is said), outline, outlineColor, align, marginV, bold}]; events: [{start,end,style,text}]
export function writeAss(workDir, brand, styles, events) {
  const fonts = path.join(workDir, 'fonts');
  fs.mkdirSync(fonts, { recursive: true });
  let font = 'Arial';
  if (brand?.font && fs.existsSync(brand.font)) {
    const copy = path.join(fonts, `brand${path.extname(brand.font)}`);
    fs.copyFileSync(brand.font, copy);
    font = familyName(copy) ?? 'Arial';
  }
  const arial = path.join(fonts, 'arial.ttf');
  const system = arialFiles();
  if (!fs.existsSync(arial) && system && fs.existsSync(system.regular) && fs.existsSync(system.bold)) { fs.copyFileSync(system.regular, arial); fs.copyFileSync(system.bold, path.join(fonts, 'arialbd.ttf')); }
  const head = ['[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1080', 'PlayResY: 1920', 'WrapStyle: 0', '', '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding'];
  for (const s of styles) head.push(`Style: ${s.name},${font},${s.size},${s.color},${s.secondary ?? s.color},${s.outlineColor ?? '&H00000000'},&H80000000,${s.bold === false ? 0 : -1},0,0,0,100,100,0,0,1,${s.outline ?? 6},0,${s.align ?? 2},60,60,${s.marginV ?? 440},1`);
  head.push('', '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text');
  for (const e of events) head.push(`Dialogue: ${e.layer ?? 0},${stamp(e.start)},${stamp(e.end)},${e.style},,0,0,0,,${e.text}`);
  const text = head.join('\n') + '\n', name = `subs-${hashText(text)}.ass`;
  fs.writeFileSync(path.join(workDir, name), '\uFEFF' + text);
  return name; // relative to workDir, which is FFmpeg's folder while rendering
}
// Where the system keeps Arial, which both Windows and macOS include.
export function arialFiles(platform = process.platform) {
  if (platform === 'win32') return { regular: 'C:/Windows/Fonts/arial.ttf', bold: 'C:/Windows/Fonts/arialbd.ttf' };
  if (platform === 'darwin') return { regular: '/System/Library/Fonts/Supplemental/Arial.ttf', bold: '/System/Library/Fonts/Supplemental/Arial Bold.ttf' };
  return null;
}
export const assFilter = (name) => `ass=${name}:fontsdir=fonts`;
