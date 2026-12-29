// The SAAV part of the program. One proven SAAV program is the base. This fills in the segments, serial numbers, name, port and reading interval.
// The base is Measurand's code, so it is not in this repository. The page uses its own copy if it has one, or a program the person opens once.
export const SEG = .5;
// The segment next to the cable has no sensor, so a 30 m string has 59
export const segments = c => Math.max(0, Math.floor((c.depth + c.stick) / SEG + 1e-6) - 1);
// Every SAAV hole with its own depth and stick-up. The first is in c, the rest in c.more. A hole with no numbers yet gets the ones before it
export function holes(c) {
  const list = []; for (let i = 0; i < c.saavs; i++) { const q = i ? c.more?.[i - 1] ?? list[i - 1] : c; list.push({ depth: q.depth, stick: q.stick, segs: segments(q) }); } return list;
}
// Serial numbers from a list, a table or a whole program, in order, each one once
export function serials(text) {
  const t = String(text || ''), p = [...t.matchAll(/^[ \t]*SERIAL_NUMS\(1,\s*(\d+)\)\s*=\s*(\d+)/gim)].map(m => [+m[1], m[2]]).filter(m => +m[1] >= 66000).sort((a, b) => a[0] - b[0]).map(m => m[1]);
  return [...new Set(p.length ? p : (t.match(/(?<![\d.])\d{5,7}(?![\d.])/g) || []).filter(n => +n >= 66000))];
}
const one = (s, re, to) => { let n = 0; const r = s.replace(re, (...a) => { n++; return typeof to === 'function' ? to(...a) : to; }); if (!n) throw new Error('part missing'); return r; };
// Takes a real program down to a base with no names and no serial numbers. Returns null if it is not one we can use
export function toBase(source) {
  let s = String(source || '').replace(/\r\n?/g, '\n'); if (!/Measurand/i.test(s) || !/^\s*Const NUM_SAAS\s*=\s*1\b/mi.test(s) || !/^\s*Const SAA1_232_5_PORT\s*=\s*0\b/mi.test(s) || !/^\s*Const SAA1_SAATOP\s*=\s*1\b/mi.test(s) || /^\s*SlowSequence\b/mi.test(s)) return null;
  try {
    // Empty the USER blocks. An opening mark has START two lines later, a closing one does not
    const L = s.split('\n'), out = []; for (let i = 0; i < L.length; i++) { out.push(L[i]); if (!/^\s*' USER /i.test(L[i])) continue; const a = L.findIndex((l, j) => j > i && j < i + 3 && /> START </.test(l)); if (a < 0) continue; const z = L.findIndex((l, j) => j > a && /> END </.test(l)); if (z < 0) return null; out.push(...L.slice(i + 1, a + 1), ''); i = z - 1; } s = out.join('\n');
    s = one(s, /(PROJECT_NAME\s*=\s*")[^"]*"/i, (m, a) => a + 'STATION"'); s = s.replace(/^[ \t]*' SAA1 - S\/N:.*\n/gim, ''); let k = 0; s = one(s, /^([ \t]*)SERIAL_NUMS\(1,\s*\d+\)\s*=\s*\d+.*\n/gim, (m, a) => k++ ? '' : a + 'SERIAL_NUMS(1,1) = 0\n');
    return /generated Main Scan Loop/i.test(s) ? s : null;
  } catch { return null; }
}
// Drop the long history at the top. The copyright line stays
const trim = s => { const i = s.search(/^' FileGenerator declared Constants/m), who = s.match(/\(c\) Measurand[^\n]*/)?.[0].trim() || '(c) Measurand'; return i < 0 ? s : `'SAAV code ${who}\n\n` + s.slice(i); };
export function fill(base, p, c) {
  const n = segments(c), list = serials(c.serials), errors = [], warnings = [], port = p.L.saaPort, com = p.L.port;
  if (n < 1) errors.push('The borehole is too short for a SAAV.'); const segs = list.length || n;
  if (segs > 200) errors.push('Over 100 m the SAAV has two top units. This code is for one.');
  if (list.length && list.length !== n) warnings.push(`${list.length} serial numbers, but the depth and stick-up give ${n} segments. The code uses ${list.length}. Check the SAAV or the depth.`);
  if (!list.length) warnings.push('Add the SAAV serial numbers. The code will not compile without them.');
  if (errors.length) return { text: '', errors, warnings };
  let s = trim(base); try {
    for (const k of ['MAX_NUM_PNP_SEGMENTS', 'MAX_NUM_PICS', 'SAA1_NUM_PICS']) s = one(s, new RegExp(`(^\\s*Const ${k}\\s*=\\s*)\\d+`, 'mi'), (m, a) => a + segs);
    s = one(s, /(SAA1_SEGS_IN_SECTION\(1\)\s*=\s*)\d+/i, (m, a) => a + segs); s = one(s, /(^\s*Const SAA1_COM_PORT\s*=\s*)\d+/mi, (m, a) => a + port);
    s = one(s, /(COM_PORT_NUM\s*=\s*)\d+(\s*Then)/gi, (m, a, b) => a + port + b); s = one(s, /(\bSerial(?:Open|Close|InChk|InBlock|OutBlock|Flush)\s*\(\s*)Com[A-Z]?\d+\b/gi, (m, a) => a + com);
    s = one(s, /(PROJECT_NAME\s*=\s*")[^"]*"/i, (m, a) => a + ((c.name || 'STATION-01').replace(/[*:<>?"|,]/g, '').slice(0, 63)) + '"');
    s = one(s, /^([ \t]*)SERIAL_NUMS\(1,1\) = 0$/m, (m, a) => list.length ? list.map((x, i) => `${a}SERIAL_NUMS(1,${i + 1}) = ${x}`).join('\n') : `${a}'Put one line here for each of the ${n} segments, in order from Measurand\n${a}SERIAL_NUMS(1,1) = ADD_THE_SERIAL_NUMBERS`);
    const at = s.lastIndexOf('generated Main Scan Loop', s.lastIndexOf('generated Main Scan Loop') - 1); s = s.slice(0, at) + one(s.slice(at), /Scan\s*\(\s*\d+\s*,\s*\w+/i, `Scan(${c.every},Hr`);
  } catch { return { text: '', errors: ['This SAAV program has a layout the tool does not know.'], warnings }; }
  return { text: `'${p.model} station: 1 SAAV, ${p.vwps} VWP. Written by StationPartPicker.\n'Borehole ${c.depth} m, stick-up ${c.stick} m, SAAV with ${segs} segments of 0.5 m.\n` + s, errors, warnings, segs };
}
