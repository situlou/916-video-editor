// Moves the camera closer during a moment, then back.
import { number, only, needAnchor } from '../../lib/options.mjs';
import { fail } from '../../lib/errors.mjs';
export const name = 'zoom', version = 1, kind = 'picture';
export function validate(o, { anchor, project, items, replaces }) {
  only(o, ['amount', 'speed', 'center', 'return']);
  needAnchor(anchor, project);
  const c = o.center ?? { x: 0.5, y: 0.4 };
  const center = { x: number(c.x, 'center.x', 0, 1, 0.5), y: number(c.y, 'center.y', 0, 1, 0.4) };
  const clash = items.find((i) => i.command === 'zoom' && i.id !== replaces && i.anchor?.source === anchor.source && i.anchor.start < anchor.end && anchor.start < i.anchor.end);
  if (clash) fail('ZOOM_OVERLAP', 'Another zoom already uses this moment. Change that zoom instead.', { id: clash.id });
  return { amount: number(o.amount, 'amount', 1.05, 2, 1.25), speed: number(o.speed, 'speed', 0.1, 2, 0.45), center, return: o.return !== false };
}
export function render(item) {
  const { amount, speed, center } = item.options, s = item.start, e = item.end;
  const sp = Math.min(speed, (e - s) / 2), back = item.options.return ? `*min(1,max(0,(${e.toFixed(3)}-t)/${sp.toFixed(3)}))` : '';
  return { zoom: { start: s, end: e, expr: `1+${(amount - 1).toFixed(3)}*min(1,max(0,(t-${s.toFixed(3)})/${sp.toFixed(3)}))${back}`, cx: center.x.toFixed(3), cy: center.y.toFixed(3) } };
}
