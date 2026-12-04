import path from 'node:path';
import { profileDir } from './paths.mjs';
import { readJson, writeJson } from './files.mjs';
import { check } from './schema.mjs';
import { fail } from './errors.mjs';

const file = () => path.join(profileDir(), 'profile.json');
export const getProfile = () => readJson(file(), { version: 1, consent: null, rules: [] });
const save = (p) => { writeJson(file(), check('profile', p)); return p; };
export const setConsent = (yes) => save({ ...getProfile(), consent: yes });
// Newest first, so the newest rule wins.
export const addRule = (text) => { const p = getProfile(); return save({ ...p, rules: [{ text: String(text ?? '').trim(), savedAt: new Date().toISOString() }, ...p.rules] }); };
export const removeRule = (index) => { const p = getProfile(); return save({ ...p, rules: p.rules.filter((_, i) => i !== index) }); };
export const needConsent = () => { if (getProfile().consent !== true) fail('CONSENT_NEEDED', 'Tell the person that the transcript and some frames go to Claude, and ask if they agree.'); };
