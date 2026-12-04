// Reads the family name of a TTF or OTF font, so subtitles can ask for it by name.
import fs from 'node:fs';
export function familyName(file) {
  try {
    const b = fs.readFileSync(file), tables = b.readUInt16BE(4);
    for (let i = 0; i < tables; i++) {
      const at = 12 + i * 16;
      if (b.toString('latin1', at, at + 4) !== 'name') continue;
      const start = b.readUInt32BE(at + 8), count = b.readUInt16BE(start + 2), strings = start + b.readUInt16BE(start + 4);
      for (let k = 0; k < count; k++) {
        const r = start + 6 + k * 12, platform = b.readUInt16BE(r), id = b.readUInt16BE(r + 6), len = b.readUInt16BE(r + 8), off = strings + b.readUInt16BE(r + 10);
        if (id !== 1) continue;
        const raw = b.subarray(off, off + len);
        return platform === 3 ? raw.swap16().toString('utf16le') : raw.toString('latin1');
      }
    }
  } catch { /* not a readable font */ }
  return null;
}
