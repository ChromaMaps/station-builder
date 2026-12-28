// Station files, and the sheet to print. Everything stays on the person's computer.
import { check, FIELDS } from './calibration.js';
import { shopping, settings, defaults, LIMITS, colorName } from './design.js';
export const fileName = n => (String(n || '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'station').slice(0, 60);
export const pack = (c, cal, file) => JSON.stringify({ app: 'StationPartPicker', version: 1, choices: c, calibration: cal.slice(0, c.vwps).map(r => Object.fromEntries(FIELDS.map(([k]) => [k, r[k] || '']))), generator: file ? { name: file.name, text: file.text } : null }, null, 1);
// Only known choices with allowed values get in. Anything else falls back to the default
export function clean(s, options) {
  const c = { ...defaults }; if (s && typeof s === 'object') for (const k in defaults) if (typeof s[k] === typeof defaults[k]) c[k] = s[k];
  for (const k of ['saavs', 'vwps']) c[k] = Math.min(Math.max(c[k] | 0, 0), LIMITS[k]); for (const k in options) if (!options[k].some(o => o[0] === c[k])) c[k] = defaults[k]; c.name = c.name.slice(0, 60); return c;
}
export const cleanCal = a => Array.from({ length: LIMITS.vwps }, (_, i) => Object.fromEntries(FIELDS.map(([k]) => [k, String(a?.[i]?.[k] ?? '').slice(0, 24)])));
export function unpack(text, options) {
  let s; try { s = JSON.parse(text); } catch { return null; } if (s?.app !== 'StationPartPicker' || !s.choices) return null;
  const g = s.generator; return { c: clean(s.choices, options), cal: cleanCal(s.calibration), file: g && typeof g.text === 'string' ? { name: String(g.name || 'program').slice(0, 80), text: g.text } : null };
}
export function fieldSheet({ p, c, conns, cal, pw, picture, nice: full, esc }) {
  const nice = t => full(t).replace(/^AM16\/32B no\. /, 'Mux '); // short enough to stay on one line
  const box = '<i class="tick"></i>', tab = (rows, cls = '') => `<table class="${cls}">${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`, sets = settings(p), day = sets.find(s => s[0] === 'First day check'), groups = [...new Set(conns.map(x => x.group))];
  return `<header><h1>${esc(c.name || 'Station')}</h1><p>${esc([p.model, p.saa, p.via === 'avw200' && 'AVW200', p.muxes && `${p.muxes} x AM16/32B`, p.modem && 'CELL205', 'CH201'].filter(Boolean).join(' + '))}. ${c.saavs} SAAV, ${c.vwps} VWP, a reading every ${c.every} h.</p><p class="who"><span>Installed by</span><span>Date</span></p></header>
<div class="top"><img src="${picture}" alt="The finished box"><div><h2>Parts</h2>${tab(shopping(p).map(q => [box, q.qty, `<b>${esc(q.name)}</b> ${esc(q.note)}`]))}</div></div>
<h2>Wiring</h2><div class="cols">${groups.map(g => `<section><h3>${esc(g)}</h3>${tab(conns.filter(x => x.group === g).map(x => [box, colorName[x.color] || '', esc(nice(x.a)), esc(nice(x.b))]))}</section>`).join('')}</div>
${c.vwps ? `<h2>VWP calibration</h2><table class="grid"><tr><th>VWP</th>${FIELDS.map(f => `<th>${f[1]}</th>`).join('')}</tr>${Array.from({ length: c.vwps }, (_, i) => `<tr><td>${i + 1}</td>${FIELDS.map(([k]) => `<td>${esc(cal[i][k] || '')}</td>`).join('')}</tr>`).join('')}</table><p>L0 in B units and T0 in °C are the site zero readings.${cal.slice(0, c.vwps).some(r => !check(r).ready) ? ' kPa needs CF and L0. Fill in the empty boxes by hand on site.' : ''}</p>` : ''}
<h2>Power</h2><p>${pw.battery} battery and ${pw.panel} panel for winter near ${pw.place}. Draw ${pw.mA.toFixed(0)} mA. About ${Math.floor(pw.dark)} days with no sun.</p>
<h2>Settings</h2><div class="cols">${sets.filter(s => s !== day).map(([a, w, r]) => `<section><h3>${esc(a)} <small>${esc(w)}</small></h3>${tab(r.map(([k, v]) => [box, esc(k), `<b>${esc(v)}</b>`]))}</section>`).join('')}</div>
<section class="keep"><h2>First day check</h2>${tab(day[2].map(([k, v]) => [box, esc(k), `<b>${esc(v)}</b>`, '<u></u>']), 'day')}</section>
<p class="end">Made with StationPartPicker. Cable colours differ by maker, so go by the terminal name. Earth wires are not listed.</p>`;
}
