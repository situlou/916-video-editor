// An error with a stable code that Claude can explain to the person.
export class UserError extends Error {
  constructor(code, message, data) { super(message); this.code = code; this.data = data; }
}
export const fail = (code, message, data) => { throw new UserError(code, message, data); };
