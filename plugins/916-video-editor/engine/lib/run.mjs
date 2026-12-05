// Starts programs with a list of arguments. Text from the person never becomes a shell command.
import { spawn } from 'node:child_process';
import { UserError } from './errors.mjs';
import { programEnv } from './paths.mjs';

export function run(program, args, { timeout = 1_800_000, allowFail = false, cwd } = {}) {
  return new Promise((ok, bad) => {
    const child = spawn(program, args, { cwd, env: programEnv(), windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '', late = false;
    const timer = setTimeout(() => { late = true; child.kill(); }, timeout);
    const reject = (code, message) => bad(new UserError(code, message, { log: err.slice(-2000) }));
    child.stdout.setEncoding('utf8').on('data', (d) => { out += d; });
    child.stderr.setEncoding('utf8').on('data', (d) => { err = (err + d).slice(-200_000); });
    child.on('error', () => { clearTimeout(timer); reject('PROGRAM_MISSING', `Could not start ${program}.`); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (late) return reject('TIMEOUT', `${program} took too long.`);
      if (code !== 0 && !allowFail) return reject('PROGRAM_FAILED', `${program} failed.`);
      ok({ code, out, err });
    });
  });
}
export const ffmpeg = (args, options) => run('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], options);
