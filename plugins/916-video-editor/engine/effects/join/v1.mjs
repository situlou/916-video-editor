// Joins the project's videos in the order the person confirmed.
import { fail } from '../../lib/errors.mjs';
import { only } from '../../lib/options.mjs';
export const name = 'join', version = 1, kind = 'time';
export function validate(o, { project }) {
  only(o, ['sources']);
  const ids = o.sources;
  if (!Array.isArray(ids) || ids.length < 2) fail('BAD_OPTION', 'Name at least 2 videos, in order.');
  if (new Set(ids).size !== ids.length) fail('BAD_OPTION', 'A video appears twice.');
  for (const id of ids) if (!project.sources.some((s) => s.id === id)) fail('NO_SOURCE', `There is no video named ${id}. Add it to the project first.`);
  return { sources: ids };
}
export const plan = (item) => ({ order: item.options.sources });
