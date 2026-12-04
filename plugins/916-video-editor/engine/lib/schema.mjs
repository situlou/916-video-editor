// Checks the few JSON Schema features our files use.
import path from 'node:path';
import { ENGINE } from './paths.mjs';
import { readJson } from './files.mjs';
import { fail } from './errors.mjs';

const typeOf = (v) => v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v;
export function problems(schema, value, at = '$') {
  const out = [], type = typeOf(value), want = [].concat(schema.type ?? []);
  if (want.length && !want.includes(type) && !(type === 'integer' && want.includes('number'))) return [`${at} must be ${want.join(' or ')}`];
  if (schema.pattern && type === 'string' && !new RegExp(schema.pattern).test(value)) out.push(`${at} has a wrong format`);
  if (schema.minimum !== undefined && value < schema.minimum) out.push(`${at} must be at least ${schema.minimum}`);
  if (schema.minLength && type === 'string' && value.length < schema.minLength) out.push(`${at} must not be empty`);
  if (type === 'array') {
    if (schema.minItems && value.length < schema.minItems) out.push(`${at} needs at least ${schema.minItems} items`);
    if (schema.items) value.forEach((v, i) => out.push(...problems(schema.items, v, `${at}[${i}]`)));
  }
  if (type === 'object') {
    for (const k of schema.required ?? []) if (!(k in value)) out.push(`${at}.${k} is missing`);
    for (const [k, v] of Object.entries(value)) {
      if (schema.properties?.[k]) out.push(...problems(schema.properties[k], v, `${at}.${k}`));
      else if (schema.additionalProperties === false) out.push(`${at}.${k} is not allowed`);
    }
  }
  return out;
}
export function check(name, value) {
  const list = problems(readJson(path.join(ENGINE, 'schemas', `${name}.schema.json`)), value);
  if (list.length) fail('INVALID_DATA', `The ${name} data is not valid: ${list.join('; ')}.`, { problems: list });
  return value;
}
