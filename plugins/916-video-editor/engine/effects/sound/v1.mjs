// One sound effect at a moment. Sounds are made with FFmpeg.
import { number, choice, only, needAnchor } from '../../lib/options.mjs';
import { names } from '../../lib/sounds.mjs';
export const name = 'sound', version = 1, kind = 'audio', category = 'sound';
export function validate(o, { anchor, project }) {
  only(o, ['sound', 'volume']);
  needAnchor(anchor, project);
  return { sound: choice(o.sound, 'sound', names(), 'appear'), volume: number(o.volume, 'volume', 0.05, 1, 0.35) };
}
export const render = async (item, { soundFile }) => ({ sounds: [{ file: await soundFile(item.options.sound), at: item.start, volume: item.options.volume }] });
