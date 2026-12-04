// A price tag: the old price is struck through, the new one rolls into place, and a discount stamp lands
// (behavior follows efectos-converzzo /precio-pop, MIT). Prices are shown exactly as the person wrote or said them.
import { number, choice, only, needAnchor } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
import { palette, esc, wrap, textLines, clamp, step, easeOut, backOut, heavyWidth, W, H } from '../../lib/draw.mjs';
import * as missingData from '../../templates/missing-data.mjs';
export const name = 'price-pop', version = 1, kind = 'layer', category = 'graphic';

// "$89.900" -> 89900, "$29.99" -> 29.99, "S/ 1.250,50" -> 1250.5. A separator followed by exactly 2 digits at the end is a decimal mark.
export function priceValue(text) {
  const s = String(text).replace(/[^\d.,]/g, '');
  if (!/\d/.test(s)) return null;
  const m = s.match(/^(.*)[.,](\d{2})$/);
  return m ? Number(m[1].replace(/[.,]/g, '') + '.' + m[2]) : Number(s.replace(/[.,]/g, ''));
}
const short = (t, max, name) => {
  if (t === undefined || t === null || t === '') return '';
  const s = String(t).trim();
  if (s.length > max) fail('BAD_DATA', `${name} must have at most ${max} letters.`);
  return s;
};

export function validate(o, { anchor, project }) {
  only(o, ['product', 'before', 'now', 'discount', 'note', 'side', 'duration', 'missing']);
  needAnchor(anchor, project);
  const base = { side: choice(o.side, 'side', ['left', 'right'], 'left'), duration: number(o.duration, 'duration', 2.5, 6, 3.5) };
  if (o.missing) {
    if (typeof o.missing.ask !== 'string' || !o.missing.ask.trim()) fail('BAD_OPTION', 'missing.ask must say which price is needed, in the person\'s language.');
    return { ...base, missing: { ask: o.missing.ask.trim() } };
  }
  const now = short(o.now, 14, 'now'), before = short(o.before, 14, 'before');
  if (!now || priceValue(now) === null) fail('BAD_DATA', 'now needs the price as it is written, for example "$59.900". Never invent it: ask.');
  if (before && priceValue(before) === null) fail('BAD_DATA', 'before must be a price, for example "$89.900".');
  let discount = short(o.discount, 8, 'discount');
  if (!discount && before && priceValue(before) > priceValue(now)) discount = `-${Math.round((1 - priceValue(now) / priceValue(before)) * 100)}%`;
  return { ...base, product: short(o.product, 28, 'product'), before, now, discount, note: short(o.note, 22, 'note'), missing: null };
}

// The new price rolls: each digit spins down to its value, left to right, then stops.
// The delays are spread so the last digit always stops by the end, however long the price is.
function rolling(text, p) {
  const digits = [...text].filter((c) => /\d/.test(c)).length, gap = 0.4 / Math.max(1, digits - 1);
  let k = 0;
  return [...text].map((c) => {
    if (!/\d/.test(c)) return c;
    const settle = clamp((p - k++ * gap) / 0.6);
    return String((Number(c) + Math.round((1 - easeOut(settle)) * 17)) % 10);
  }).join('');
}

// The tag grows to fit the price, up to the screen width; past that the price gets smaller.
// The new price grows 8% when it lands, so it gets that much room too. Nothing may leave the card.
const PAD = 40, POP = 1.08, MAX_CARD = W - 120;
export function layout(o) {
  let size = 118, cw = 560;
  const need = (s) => 2 * PAD + heavyWidth(o.now, s, -3) * POP;
  cw = Math.min(MAX_CARD, Math.max(cw, need(size), o.before ? 2 * PAD + heavyWidth(o.before, 44) + 14 : 0));
  while (size > 40 && need(size) > cw) size -= 2;
  return { cw, size };
}

export function render(item, { plan, brand }) {
  const o = item.options, duration = Math.min(o.duration, plan.duration - item.start), p = palette(brand?.colors), frames = [];
  for (let n = 0; n < Math.round(duration * 30); n++) {
    const t = n / 30;
    if (o.missing) {
      const { h, body } = missingData.draw(o.missing, { t, p });
      frames.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style id="font"></style><g transform="translate(0 ${1370 - h})">${body}</g></svg>`);
      continue;
    }
    const { cw, size } = layout(o), x = o.side === 'left' ? 60 : W - cw - 60;
    const product = o.product ? wrap(o.product.toUpperCase(), 34, cw - 80, 2) : [];
    const lift = Math.round(size * 0.93), ch = 70 + product.length * 40 + (o.before ? 60 : 0) + lift + 20 + (o.note ? 80 : 0), y = 1360 - ch;
    const enter = backOut(step(t, 0, 0.45)), leave = clamp((duration - t) / 0.3), float = Math.sin(t * 2.2) * 6 * clamp(t / 0.5);
    const strike = easeOut(step(t, 0.55, 0.25)), roll = step(t, o.before ? 0.75 : 0.35, 1), stamp = backOut(step(t, 1.4, 0.3)), note = backOut(step(t, 1.6, 0.3));
    let yy = 60, body = `<rect x="0" y="0" width="${cw}" height="${ch}" rx="34" fill="#FFFFFF"/>`;
    if (product.length) { body += textLines(product, { x: 40, y: yy, size: 34, color: '#555555', weight: 700 }); yy += product.length * 40; }
    if (o.before) {
      const w = heavyWidth(o.before, 44) / 1.1;
      body += `<text x="40" y="${yy + 40}" font-size="44" font-weight="700" fill="#888888" font-family="Brand, Arial, sans-serif">${esc(o.before)}</text>`
        + `<rect x="34" y="${yy + 20}" width="${((w + 14) * strike).toFixed(1)}" height="7" rx="3" fill="${p.accent}" transform="rotate(-4 34 ${yy + 24})"/>`;
      yy += 60;
    }
    const pop = 1 + 0.08 * Math.sin(Math.PI * clamp((roll - 0.85) / 0.15));
    body += `<g transform="translate(${PAD} ${yy + lift}) scale(${pop.toFixed(4)}) translate(${-PAD} ${-(yy + lift)})"><text x="${PAD}" y="${yy + lift}" font-size="${size}" font-weight="900" fill="#111111" letter-spacing="-3" font-family="Brand, 'Arial Black', Arial, sans-serif">${esc(rolling(o.now, roll))}</text></g>`;
    yy += lift + 20;
    if (o.note) {
      const w = Math.min(cw - 2 * PAD, 50 + heavyWidth(o.note, 30));
      body += `<g transform="translate(40 ${yy + 10}) scale(${Math.max(0, note).toFixed(4)})"><rect x="0" y="0" width="${w.toFixed(0)}" height="56" rx="28" fill="${p.accent}"/>`
        + `<text x="${(w / 2).toFixed(0)}" y="39" font-size="30" font-weight="800" fill="${p.onAccent}" text-anchor="middle" font-family="Brand, Arial, sans-serif">${esc(o.note)}</text></g>`;
    }
    if (o.discount && t >= 1.4) {
      const s = Math.max(0, 2.2 - 1.2 * stamp), turn = 25 - 39 * stamp;
      body += `<g opacity="${clamp(stamp * 4).toFixed(3)}" transform="translate(${cw - 30} 10) rotate(${turn.toFixed(2)}) scale(${s.toFixed(4)})"><circle r="86" fill="${p.accent}" stroke="#FFFFFF" stroke-width="8"/>`
        + `<text y="${o.discount.length > 4 ? 14 : 17}" font-size="${o.discount.length > 4 ? 40 : 50}" font-weight="900" fill="${p.onAccent}" text-anchor="middle" font-family="Brand, 'Arial Black', Arial, sans-serif">${esc(o.discount)}</text></g>`;
    }
    const turn = -7 + 5 * enter, s = 0.85 + 0.15 * enter, cx = x + cw / 2, cy = y + ch / 2;
    frames.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style id="font"></style>`
      + `<g opacity="${(clamp(enter * 2) * leave).toFixed(3)}" transform="translate(${cx} ${(cy + (1 - enter) * 90 + float).toFixed(1)}) rotate(${turn.toFixed(2)}) scale(${s.toFixed(4)}) translate(${-cx} ${-cy}) translate(${x} ${y})">${body}</g></svg>`);
  }
  // Sounds: a pop when it enters and a stamp when the discount lands.
  const sounds = o.missing ? [] : [{ name: 'appear', at: item.start, volume: 0.35 }, ...(o.discount ? [{ name: 'stamp', at: item.start + 1.4, volume: 0.55 }] : [])];
  return { stage: 4, at: item.start, frames, soundNames: sounds };
}
