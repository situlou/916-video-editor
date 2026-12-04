// Slows one moment. The sound is slowed too (same pitch) or muted.
import { number, choice, only, needAnchor } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
export const name = 'slow-motion', version = 1, kind = 'time';
export function validate(o, { anchor, project, items, replaces }) {
  only(o, ['speed', 'audio']);
  needAnchor(anchor, project);
  if (anchor.end - anchor.start < 0.3) fail('BAD_TIME', 'The moment must last at least 0.3 seconds.');
  const clash = items.find((i) => i.command === 'slow-motion' && i.id !== replaces && i.anchor?.source === anchor.source && i.anchor.start < anchor.end && anchor.start < i.anchor.end);
  if (clash) fail('SLOW_OVERLAP', 'Another slow motion already uses this moment. Change that one instead.', { id: clash.id });
  return { speed: number(o.speed, 'speed', 0.2, 0.9, 0.5), audio: choice(o.audio, 'audio', ['slow', 'silent'], 'slow') };
}
export const plan = (item) => ({ slows: [{ ...item.anchor, speed: item.options.speed, audio: item.options.audio }] });
