// Station files, and the sheet to print. Everything stays on the person's computer.
import { defaults, LIMITS, colorName } from './design.js';
import { holes } from './saav.js';
export const fileName = n => (String(n || '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'station').slice(0, 60);
export const pack = c => JSON.stringify({ app: 'StationPartPicker', version: 2, choices: c }, null, 1);
// Only known choices with allowed values get in. Anything else falls back to the default
export function clean(s, options) {
  const c = { ...defaults }; if (s && typeof s === 'object') for (const k in defaults) if (typeof s[k] === typeof defaults[k]) c[k] = s[k];
  for (const k of ['saavs', 'vwps']) c[k] = Math.min(Math.max(c[k] | 0, 0), LIMITS[k]); for (const k in options) if (c[k] !== defaults[k] && !options[k].some(o => o[0] === c[k])) c[k] = defaults[k]; c.name = c.name.slice(0, 60); c.serials = c.serials.slice(0, 20000);
  const num = (v, hi, or) => Number.isFinite(v) ? Math.min(Math.max(v, 0), hi) : or; for (const [k, hi] of [['depth', 200], ['stick', 5]]) c[k] = num(c[k], hi, defaults[k]); c.more = (Array.isArray(s?.more) ? s.more : []).slice(0, LIMITS.saavs - 1).map(q => ({ depth: num(q?.depth, 200, c.depth), stick: num(q?.stick, 5, c.stick) })); return c;
}
export function unpack(text, options) {
  let s; try { s = JSON.parse(text); } catch { return null; } if (s?.app !== 'StationPartPicker' || !s.choices) return null;
  return clean(s.choices, options);
}
export function fieldSheet({ p, c, conns, pw, picture, nice: full, esc, shopping, settings }) {
  const nice = t => full(t).replace(/^AM16\/32B no\. /, 'Mux '); // short enough to stay on one line
  const box = '<i class="tick"></i>', tab = (rows, cls = '') => `<table class="${cls}">${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`, sets = settings(p), day = sets.find(s => s[0] === 'First day check'), groups = [...new Set(conns.map(x => x.group))];
  return `<header><h1>${esc(c.name || 'Station')}</h1><p>${p.ws ? esc(p.names.join(' + ')) : esc([p.model, p.saa, p.via === 'avw200' && 'AVW200', p.muxes && `${p.muxes} x AM16/32B`, p.modem && 'CELL205', 'CH201'].filter(Boolean).join(' + '))}. ${c.saavs} SAAV, ${c.vwps} VWP, a reading every ${c.every} h.</p>${holes(c).map((h, i, a) => `<p>${a.length > 1 ? `SAAV ${i + 1}: borehole` : 'Borehole'} ${h.depth} m, stick-up ${h.stick} m, ${h.segs} segments.</p>`).join('')}<p class="who"><span>Installed by</span><span>Date</span></p></header>
<div class="top"><img src="${picture}" alt="The finished station"><div><h2>Parts</h2>${tab(shopping(p).map(q => [box, q.qty, `<b>${esc(q.name)}</b> ${esc(q.note)}`]))}</div></div>
<h2>Wiring</h2><div class="cols">${groups.map(g => `<section><h3>${esc(g)}</h3>${tab(conns.filter(x => x.group === g).map(x => [box, colorName[x.color] || '', esc(nice(x.a)), esc(nice(x.b))]))}</section>`).join('')}</div>
<h2>Power</h2><p>${p.ws ? esc(pw.lives.map(([n, y]) => `${n} cells: ${y}.`).join(' ') + (p.gw ? ` Gateway: ${pw.battery} battery, ${pw.panel} in series, about ${Math.floor(pw.dark)} days with no sun.` : ' The gateway has its own power.')) : `${pw.battery} battery and ${pw.panel} panel for winter near ${pw.place}. Draw ${pw.mA.toFixed(0)} mA. About ${Math.floor(pw.dark)} days with no sun.`}</p>
<h2>Settings</h2><div class="cols">${sets.filter(s => s !== day).map(([a, w, r]) => `<section><h3>${esc(a)} <small>${esc(w)}</small></h3>${tab(r.map(([k, v]) => [box, esc(k), `<b>${esc(v)}</b>`]))}</section>`).join('')}</div>
<section class="keep"><h2>First day check</h2>${tab(day[2].map(([k, v]) => [box, esc(k), `<b>${esc(v)}</b>`, '<u></u>']), 'day')}</section>
<p class="end">Made with StationPartPicker. Cable colours differ by maker, so go by the terminal name. Earth wires are not listed.</p>`;
}

// A zip with one file, not squeezed. claude.ai pages may not save a .CR6 or .CRB on its own
export function zip(name, text) {
  const enc = new TextEncoder(), n = enc.encode(name), d = enc.encode(text); let crc = -1;
  for (const b of d) { crc ^= b; for (let k = 0; k < 8; k++) crc = crc >>> 1 ^ (crc & 1 ? 0xEDB88320 : 0); } crc = ~crc >>> 0;
  const now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, date = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
  const head = (size, put) => { const b = new Uint8Array(size); put(new DataView(b.buffer)); return b; };
  const same = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true); v.setUint32(o + 10, crc, true); v.setUint32(o + 14, d.length, true); v.setUint32(o + 18, d.length, true); v.setUint16(o + 22, n.length, true); };
  const a = head(30, v => { v.setUint32(0, 0x04034b50, true); same(v, 4); }), c = head(46, v => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); same(v, 6); });
  const e = head(22, v => { v.setUint32(0, 0x06054b50, true); v.setUint16(8, 1, true); v.setUint16(10, 1, true); v.setUint32(12, 46 + n.length, true); v.setUint32(16, 30 + n.length + d.length, true); });
  const out = new Uint8Array(30 + 46 + 22 + n.length * 2 + d.length); let o = 0; for (const q of [a, n, d, c, n, e]) { out.set(q, o); o += q.length; } return out;
}
