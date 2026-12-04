import path from 'node:path';
import crypto from 'node:crypto';
import { readJson, writeJson } from './files.mjs';
import { check } from './schema.mjs';
import { load, latest } from './effects.mjs';
import { fail } from './errors.mjs';

const file = (p) => path.join(p.dir, 'recipe.json');
const newId = (prefix) => `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
export const read = (p) => check('recipe', readJson(file(p), null));

// Replays the steps in order and returns the current items.
export function replay(steps) {
  const items = new Map();
  for (const s of steps) {
    if (s.owner.startsWith('style:') && !s.replaces)
      for (const [id, it] of items) if (it.owner.startsWith('style:') && it.group !== s.group) items.delete(id);
    if (!s.replaces) { items.set(s.id, { ...s }); continue; }
    const old = items.get(s.replaces);
    if (!old) continue; // its target was removed by a later style
    if (s.remove) items.delete(s.replaces);
    else items.set(s.replaces, { ...old, effectVersion: s.effectVersion, options: s.options, anchor: s.anchor ?? old.anchor, changedByPerson: s.owner === 'person' });
  }
  return [...items.values()];
}

// Adds all steps as one group, or adds nothing.
export async function add(project, inputs, { owner = 'person' } = {}) {
  const recipe = read(project), group = newId('g'), current = new Map(replay(recipe.steps).map((i) => [i.id, i]));
  if (!inputs?.length) fail('NO_STEPS', 'There is nothing to add.');
  const steps = [];
  for (const input of inputs) {
    const old = input.replaces ? current.get(input.replaces) ?? fail('NO_ITEM', `There is no item named ${input.replaces}.`) : null;
    const command = old?.command ?? input.command, effectVersion = latest(command);
    const step = { id: newId('i'), command, effectVersion, owner, group, anchor: input.anchor ?? null, options: input.remove ? null : { ...(old?.options ?? {}), ...(input.options ?? {}) }, replaces: input.replaces ?? null, remove: Boolean(input.remove) };
    if (!step.remove) step.options = await (await load(command, effectVersion)).validate(step.options, { project, anchor: step.anchor ?? old?.anchor ?? null, items: [...current.values()], replaces: step.replaces });
    steps.push(step);
    if (!step.replaces) current.set(step.id, step);
  }
  writeJson(file(project), check('recipe', { ...recipe, steps: [...recipe.steps, ...steps] }));
  return steps;
}

export function undo(project) {
  const recipe = read(project), last = recipe.steps.at(-1);
  if (!last) fail('NOTHING_TO_UNDO', 'There is no change to undo.');
  writeJson(file(project), { ...recipe, steps: recipe.steps.filter((s) => s.group !== last.group) });
  return recipe.steps.filter((s) => s.group === last.group);
}
