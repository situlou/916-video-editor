import path from 'node:path';
import { read, replay } from './recipe.mjs';
import { load } from './effects.mjs';
import * as timeline from './timeline.mjs';
import { writeJson } from './files.mjs';
import { check } from './schema.mjs';
import { fail } from './errors.mjs';
import { applyLimits } from './limits.mjs';

export async function compile(project) {
  const loaded = [];
  for (const item of replay(read(project).steps)) loaded.push({ item, effect: await load(item.command, item.effectVersion) });
  const time = { order: project.sources.map((s) => s.id), cuts: [], slows: [] };
  for (const { item, effect } of loaded) if (effect.kind === 'time') {
    const t = await effect.plan(item, { project, items: loaded.map((l) => l.item) });
    if (t.order) time.order = t.order;
    time.cuts.push(...(t.cuts ?? [])); time.slows.push(...(t.slows ?? []));
  }
  const segments = timeline.build(project.sources, time);
  if (!segments.length) fail('EMPTY_VIDEO', 'These cuts remove the whole video.');
  const items = [], inactive = [];
  for (const { item, effect } of loaded) if (effect.kind !== 'time') {
    const range = item.anchor ? timeline.rangeToFinal(segments, item.anchor) : { start: 0, end: timeline.length(segments) };
    if (!range) inactive.push({ id: item.id, command: item.command, reason: 'Its moment was cut.' });
    else items.push({ id: item.id, command: item.command, effectVersion: item.effectVersion, kind: effect.kind, category: effect.category ?? null, owner: item.owner, anchor: item.anchor, options: item.options, ...range });
  }
  const limited = applyLimits(items.sort((a, b) => a.start - b.start), timeline.length(segments));
  const plan = { version: 1, duration: timeline.length(segments), segments, items: limited.kept, inactive: [...inactive, ...limited.over] };
  writeJson(path.join(project.dir, 'plan.json'), check('plan', plan));
  return plan;
}
