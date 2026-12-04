export const name = 'mark', version = 1, kind = 'layer';
export const validate = (o) => { if (o.bad) throw new Error('bad'); return o; };
export const plan = () => ({});
