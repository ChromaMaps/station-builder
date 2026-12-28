// VWP calibration values, as printed on the maker's sheet. RST: P = CF(L0 - L) - Tk(T0 - T). L in B units, which is Hz squared / 1000.
// Geokon turns the pressure part round, (R1 - R0) x G, and prints G as a negative number. The size is the same, so the sign of CF is dropped.
export const FIELDS = [['sn', 'Serial'], ['cf', 'CF'], ['l0', 'L0'], ['tk', 'Tk'], ['t0', 'T0']];
const num = s => { const t = String(s ?? '').trim().replace(/\u2212/g, '-'); return t === '' ? null : /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t) ? +t : NaN; };
export function check(row = {}) {
  const v = Object.fromEntries(['cf', 'l0', 'tk', 't0'].map(k => [k, num(row[k])])), bad = [], sn = String(row.sn ?? '').replace(/[^\w .\/-]/g, '').trim().slice(0, 24), say = (k, t) => bad.push([k, t]);
  for (const k in v) if (Number.isNaN(v[k])) say(k, `${FIELDS.find(f => f[0] === k)[1]} is not a number`);
  if (!bad.length && Object.values(v).some(x => x !== null)) {
    if (!v.cf) say('cf', 'CF is missing'); if (v.l0 === null) say('l0', 'L0 is missing');
    else if (v.l0 < 1000 || v.l0 > 40000) say('l0', 'L0 should be in B units, about 2,000 to 12,000');
    if (v.tk && v.t0 === null) say('t0', 'T0 is missing'); if (v.t0 !== null && v.tk === null) say('tk', 'Tk is missing');
  }
  const ready = !bad.length && !!v.cf; return { sn, bad, ready, cf: ready ? Math.abs(v.cf) : 0, l0: ready ? v.l0 : 0, tk: ready ? v.tk || 0 : 0, t0: ready ? v.t0 || 0 : 0 };
}
export const code = n => String(n).toUpperCase();
// The text of a whole RST sheet. The zero readings are left out: they come from site, not from the sheet.
export function readSheet(text) {
  const g = re => text.match(re)?.[1], N = '([+-\u2212]?\\d*\\.?\\d+(?:e[+-]?\\d+)?)', cf = g(new RegExp('\\bCF\\s*=\\s*' + N, 'i')); if (!cf) return null;
  return { sn: g(/Serial Number:?\s*(\S+)/i) || '', cf, tk: g(new RegExp('\\bTk\\s*=\\s*' + N, 'i')) || '' };
}
// 2.1234e-01 becomes 0.21234, so the whole number shows in its box
export const plain = s => { const v = num(s); return /e/i.test(s ?? '') && v !== null && !Number.isNaN(v) ? String(v) : String(s ?? '').trim(); };
// Cells copied from a spreadsheet, starting at one box
export function pasteCells(text, row, col, count) {
  const out = []; text.replace(/\r/g, '').replace(/\n+$/, '').split('\n').forEach((l, i) => l.split('\t').forEach((c, j) => { if (row + i < count && FIELDS[col + j]) out.push([row + i, FIELDS[col + j][0], c.trim()]); })); return out;
}
