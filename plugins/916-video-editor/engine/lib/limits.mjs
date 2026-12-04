// Per 60 seconds of final video, rounded up: 8 graphics, 3 sounds, 3 objects.
// Items a style added are left out past the limit. Items the person asked for always stay.
export const LIMITS = { graphic: 8, sound: 3, object: 3 };
export function applyLimits(items, duration) {
  const minutes = Math.max(1, Math.ceil(duration / 60 - 1e-9)), kept = [], over = [];
  const used = Object.fromEntries(Object.keys(LIMITS).map((k) => [k, items.filter((i) => i.category === k && i.owner === 'person').length]));
  for (const item of items) {
    const max = LIMITS[item.category] * minutes;
    if (!item.category || item.owner === 'person') kept.push(item);
    else if (used[item.category] < max) { used[item.category]++; kept.push(item); }
    else over.push({ id: item.id, command: item.command, reason: `More than ${LIMITS[item.category]} per minute.` });
  }
  return { kept, over };
}
