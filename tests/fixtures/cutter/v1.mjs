export const name = 'cutter', version = 1, kind = 'time';
export const validate = (o) => o;
export const plan = (item) => ({ cuts: item.options.cuts ?? [], slows: item.options.slows ?? [] });
