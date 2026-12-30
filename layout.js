// Where each part sits and how each wire runs. No 3D here, so tests can check that every wire end lands on its terminal.
// Units: 1 = 10 cm. x right, y up, z towards the door. Terminal order on the parts is simplified.
import { tops } from './design.js';
const SIZE = { saa: .44, saa5: .5, avw: .54, mux: .54 };
const LOGX = { cr6: -.92, cr350: -1.25, cr310: -1.25 };
export const PIN = {
  // name, pitch and first x of each logger row, from the middle of the logger
  cr6: { top: ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'U10', 'U11', 'U12', 'GS1', 'GS2', 'GS3'], bottom: ['C1', 'C2', 'G1', 'C3', 'SW12-1', 'G2', 'G3', '+', '-'], pitch: .108, half: .6, w: 2.25, rs: .36, cs: .82, ant: [1.0, .66] },
  cr350: { top: [], bottom: ['COM3 Tx', 'COM3 Rx', 'G1', 'C1', 'SW12-1', 'G2', 'G3', '+', '-'], pitch: .108, half: .52, w: 1.6, rs: .52, ant: [.66, .57] },
  cr310: { top: [], bottom: ['C1', 'C2', 'G1', 'SW12', 'G2', 'G3', '+', '-'], pitch: .108, half: .52, w: 1.6, rs: .52, ant: [.66, .57] }
};
const LY = 1.95, GAP = .2, LEFT = -2.2, RAIL = [.73, -.3], CH = [1.62, -.08], BAT = [1.1, -2.02], k = .85;

export function layout(p, conns) {
  const place = {}, T = {}, P = PIN[p.logger], lx = LOGX[p.logger];
  place.logger = [lx, LY]; const bx = i => lx - P.w / 2 + .17 + i * P.pitch;
  P.top.forEach((n, i) => T['logger.' + n] = [bx(i), LY + .42, .62]); P.bottom.forEach((n, i) => T['logger.' + n] = [bx(i), LY - P.half + .18, .6]);
  T['logger.RS232'] = [lx + P.rs, LY - P.half + .16, .56]; if (P.cs) T['logger.CSIO'] = [lx + P.cs, LY - P.half + .16, .56]; T['logger.ANT'] = [lx + P.ant[0], LY + P.ant[1], .3];
  // Sensor modules, left to right, with a gap before each for wires
  const cols = [p.saa && ['saa', p.saavs > 1 ? SIZE.saa5 : SIZE.saa], p.via === 'avw200' && ['avw', SIZE.avw], ...Array.from({ length: p.muxes }, (_, i) => ['mux' + (i + 1), SIZE.mux])].filter(Boolean); let x = LEFT; const gap = {};
  cols.forEach(([n, w], i) => { gap[n] = x; x += GAP + (cols[i - 1]?.[0] === 'avw' ? .06 : 0) + (n === 'avw' && !p.muxes ? .14 : 0); /* the AVW200 sends more wires to its right */ place[n] = [x + w / 2, n === 'saa' ? (p.saavs > 1 ? -.35 : -.1) : -.45]; x += w; }); gap.end = x;
  const row = (part, names, x0, y0, z, dy) => names.forEach((n, i) => T[`${part}.${n}`] = [place[part][0] + x0, place[part][1] + y0 + dy * i, z]);
  if (p.saa) { if (p.saavs > 1) { row('saa', ['12V', 'G', 'TX', 'RX'], .0, .74, 1.0, -.075); for (let i = 1; i <= 5; i++) row('saa', ['A', 'B', '12', 'G', 'S'].map(n => i + n), .0, .4 - (i - 1) * .28, 1.0, -.045); } else { row('saa', ['12V', 'G', 'TX', 'RX'], .02, .336, 1.0, -.088); row('saa', ['1A', '1B', '112', '1G', '1S'], .02, -.184, 1.0, -.088); } }
  if (place.avw) { row('avw', ['1S', '1V+', '1V-', '1T+', '1T-', '2S', '2V+', '2V-', '2T+', '2T-', 'C1', 'C2', 'C3'], -.06, .8595, 1.12, -.083); row('avw', ['12V', 'G'], -.06, -.7585, 1.12, -.083); T['avw.RS232'] = [place.avw[0] - .06, place.avw[1] - .5, 1.12]; }
  for (let m = 1; m <= p.muxes; m++) { const n = 'mux' + m, [mx, my] = place[n]; ['12V', 'G', 'CLK', 'RES', 'OH', 'OL', 'EH', 'EL'].forEach((t, i) => T[`${n}.${t}`] = [mx - .21 + i * .06, my + .98, .74]); for (let ch = 1; ch <= 16; ch++) { const left = ch <= 8, y = my + .72 - ((ch - 1) % 8) * .225; [`${2 * ch - 1}H`, `${2 * ch - 1}L`, `${2 * ch}H`, `${2 * ch}L`, `${2 * ch - 1}S`].forEach((t, j) => T[`${n}.${t}`] = [mx + (left ? -.17 : .17), y - j * .036, .74]); } }
  const rl = (n, dx, y) => T['rail.' + n] = [RAIL[0] + dx * k, RAIL[1] + y * k, .5]; tops(p).forEach((n, i, a) => rl('12V ' + n, -.075 - (a.length - 1 - i) * .125, .24)); rl('12V in', -.075, -.24); rl('F1 top', .065, .29); rl('F1 bottom', .065, -.29); rl('F2 top', .205, .29); rl('F2 bottom', .205, -.29);
  ['TX', 'RX', 'COM G', 'G', '12V', '12V-2'].forEach((n, i) => T['charger.' + n] = [CH[0], CH[1] + .55 - i * .088, .8]); ['DC IN 1', 'G1', 'DC IN 2', 'G2'].forEach((n, i) => T['charger.' + n] = [CH[0], CH[1] - .19 - i * .088, .8]); T['charger.BAT+'] = [CH[0] - .06, CH[1] - .66, .82]; T['charger.BAT-'] = [CH[0] + .02, CH[1] - .66, .82];
  T['battery.+'] = [BAT[0] - .8 * k, BAT[1] + .94 * k, .9]; T['battery.-'] = [BAT[0] + .8 * k, BAT[1] + .94 * k, .9]; place.rail = RAIL; place.charger = CH; place.battery = BAT;
  if (p.modem) { place.modem = [1.32, 1.72]; T['modem.CSIO'] = [1.36, 1.32, 1.0]; T['modem.ANT'] = [1.42, 2.46, .5]; }

  // Lanes keep wires apart. Rows run across under the logger. Columns run up the gaps between parts.
  const rows = [], cl = {}, wires = [];
  const lane = (a, b) => { const lo = Math.min(a, b) - .03, hi = Math.max(a, b) + .03; let i = 0; while ((rows[i] ??= []).some(([l, h]) => lo < h && hi > l)) i++; rows[i].push([lo, hi]); return [1.2 - (i % 9) * .044, .2 + Math.floor(i / 9) * .07]; };
  const col = (n, r = .03) => { const c = cl[n] ??= { i: 0 }, i = c.i++; return [gap[n] + .045 + (i % 4) * .036, .24 + Math.floor(i / 4) * .06, r]; };
  const down = (n, y, z) => { const t = T[n]; return [[t[0], y, z], [t[0], LY - P.half - .06, z], [t[0], LY - P.half - .06, t[2]]]; };
  const push = (c, path, r, name) => wires.push({ ...c, id: c.a + '>' + c.b, r, path: path.filter((q, i, a) => !i || q.some((v, j) => Math.abs(v - a[i - 1][j]) > 1e-4)) });
  const glands = [], gland = x => { if (!glands.some(g => Math.abs(g - x) < .3)) glands.push(x); return x; };
  const jacket = (id, group, path, r, color) => wires.push({ id, a: id, b: id, jacket: true, group, color, r, path });
  const by = Object.fromEntries(conns.map(c => [c.a + '>' + c.b, c])), done = new Set();
  // A sensor cable: a jacket to the side of its terminals, then bare wires fanning out
  const sensor = (name, list, gx, gz, r, color, group, zf) => {
    const ts = list.map(c => T[c.b]), my = ts.reduce((s, t) => s + t[1], 0) / ts.length, side = Math.sign(gx - ts[0][0]) || -1, ex = gx - side * .02;
    jacket(name, group, [[gx, -3.2, gz], [gx, my, gz], [gx, my, zf], [ex, my, zf]], r, color);
    list.forEach((c, i) => { const t = ts[i], o = (i - (ts.length - 1) / 2) * r * .4; push(c, [[ex, my + o, zf], [ex - side * .03, t[1], zf + .02], [t[0] + side * .06, t[1], zf + .02], t], Math.min(.0105, r * .5)); });
  };

  const groups = {}; for (const c of conns) if (c.kind === 'sensor') (groups[c.a.split('.')[0]] ??= []).push(c);
  const SAAV = 0x1b1c1e, VWP = 0xb8262a;
  // Rows and columns are shared out in this order, so that wires nest inside each other and seldom cross
  const pick = q => conns.find(c => c.a === q), at = {}, X = q => T[q][0], mux = Array.from({ length: p.muxes }, (_, i) => 'mux' + (i + 1));
  for (const q of ['saa.RX', 'saa.TX', 'saa.G', 'saa.12V', 'avw.12V', 'avw.G', 'avw.RS232']) if (pick(q)) at[q] = { col: col(q.split('.')[0]) };
  for (const q of ['saa.RX', 'saa.TX', 'saa.G', 'avw.12V', 'avw.G', 'avw.RS232', 'charger.G', 'rail.12V b', ...mux.map(m => m + '.G').reverse(), 'saa.12V', ...mux.map(m => m + '.12V').reverse(), 'charger.TX']) { const c = pick(q); if (c) { at[q] ??= {}; at[q].row = lane(at[q].col?.[0] ?? { 'charger.G': 1.27, 'charger.TX': 1.23 }[q] ?? X(q), X(c.b)); } }
  // Module wires to the logger and the 12 V blocks
  for (const c of conns) {
    const [pa, na] = c.a.split('.'), t = T[c.a];
    if (pa === 'saa') { const [gx, gz] = at[c.a].col, end = c.b.startsWith('rail') ? null : c.b, [y, z] = at[c.a].row; push(c, [t, [gx, t[1], t[2]], [gx, t[1], gz], [gx, y, gz], [gx, y, z], ...(end ? down(c.b, y, z) : [[T[c.b][0], y, z], [T[c.b][0], .02, z], [T[c.b][0], .02, .5]]), T[c.b]], .0135); }
    else if (/^mux/.test(pa) && c.kind === 'wire') { const [y, z] = at[c.a].row; push(c, [t, [t[0], .8, t[2] + .04], [t[0], .8, z], [t[0], y, z], ...(c.b.startsWith('logger') ? down(c.b, y, z) : [[T[c.b][0], y, z], [T[c.b][0], .02, z], [T[c.b][0], .02, .5]]), T[c.b]], .0135); }
    else if (pa === 'avw') { const gx = at[c.a].col[0], gz = c.kind === 'cable' ? .95 : .6, [y, z] = at[c.a].row, f = c.kind === 'cable'; push(c, [t, [t[0], t[1], t[2] + (f ? .12 : 0)], [gx, t[1], t[2] + (f ? .12 : 0)], [gx, t[1], gz], [gx, y, gz], [gx, y, z], ...down(c.b, y, z), T[c.b]], f ? .026 : .0135); }
  }
  // Multiplexer signal wires, as one jacket each
  for (let m = 1; m <= p.muxes; m++) {
    const list = conns.filter(c => c.kind === 'com' && c.a.startsWith(`mux${m}.`)), sx = place['mux' + m][0], hub = [sx + .06, .84, .78];
    list.forEach(c => { const t = T[c.a]; if (p.via === 'direct') push({ ...c, half: true }, [t, [t[0], .78, .78], hub], .0105); });
    if (p.via === 'direct') {
      const [y] = lane(-2.38, hub[0]), mx = -2.4 + (m - 1) * .06, top = LY + .74 + (m - 1) * .05, us = list.map(c => T[c.b]), cx = us.filter((_, i) => i < 4).reduce((s, t) => s + t[0], 0) / 4, end = [cx, LY + .68, .74];
      jacket(`mux ${m} signal`, 'VWP', [hub, [hub[0], y, .7], [mx, y, .7], [mx, top, .72], [cx, top, .74], end], .026, 0x767d82);
      list.forEach((c, i) => push({ ...c, second: true }, [end, [us[i][0], LY + .6 - (i > 3 ? .02 : 0), .74], us[i]], .0105));
    } else list.forEach((c, i) => { const [gx, gz] = [gap.mux1 + .04 + (i % 4) * .035, .86 + (i > 3 ? .06 : 0)], b = T[c.b], t = T[c.a]; push(c, [b, [gx, b[1], b[2]], [gx, b[1], gz], [gx, .8, gz], [t[0], .8, gz], t], .0115); });
  }
  // Sensor cables
  for (const [name, list] of Object.entries(groups)) {
    if (name.startsWith('SAAV')) { const i = +name.slice(5), g = p.saavs > 1 ? gap.saa + .02 + ((i - 1) % 3) * .055 : 0; if (p.saavs > 1) { gland(LEFT + .1); sensor(name, list, g, .86 + Math.floor((i - 1) / 3) * .07, .024, SAAV, 'SAAV', 1.02); } else { const x = gland(place.saa[0]); jacket(name, 'SAAV', [[x, -3.2, .92], [x, -1.2, .92], [x, -.86, 1.04]], .036, SAAV); list.forEach((c, j) => { const t = T[c.b], q = x - .055 + j * .026; push(c, [[q, -.88, 1.08], [q, t[1], 1.08], t], .011); }); } }
    else if (name.startsWith('VWP')) {
      const i = +name.slice(4), to = list[0].b.split('.')[0];
      if (to === 'logger') { const x = -2.4 + (i - 1) * .055, top = LY + .76 + (i - 1) * .055, us = list.map(c => T[c.b]), cx = (us[0][0] + us[3][0]) / 2; gland(-2.22); const e = [cx, LY + .68, .74]; jacket(name, 'VWP', [[x, -3.2, .72], [x, top, .72], [cx, top, .74], e], .022, VWP); list.forEach((c, j) => push(c, [e, [us[j][0], LY + .58, .74], us[j]], .0105)); }
      else if (to === 'avw') { gland(gap.avw + .24); sensor(name, list, gap.avw + .21 + (i - 1) * .06, .8, .026, VWP, 'VWP', 1.14); }
      else { const ch = (i - 1) % 16, right = ch > 7, m = to, nx = right ? cols[cols.findIndex(q => q[0] === m) + 1]?.[0] ?? 'end' : m, off = right ? .03 : nx === 'mux1' && place.avw ? .15 : .085, /* next to its own multiplexer, so fans do not cross */ g = gap[nx] + off + (ch % 4) * .024; gland(gap[nx] + .1); sensor(name, list, g, .66 + Math.floor((ch % 8) / 4) * .05 + (right ? .03 : 0), .0125, VWP, 'VWP', .76); }
    } else { gland(2.18); const s = { 'Solar panel.+': 2.106, 'Solar panel.-': 2.074 }; jacket(name, 'Power', [[2.09, -3.2, .72], [2.09, -.75, .72]], .03, 0x767d82); list.forEach(c => { const t = T[c.b]; push(c, [[s[c.a], -.76, .72], [s[c.a], t[1], .72], [t[0], t[1], .86], t], .0135); }); }
  }
  // Power, on the right
  const g = n => by[Object.keys(by).find(q => q.startsWith(n))], out = (n, x) => { const t = T['charger.' + n]; return [t, [t[0], t[1], .86], [x, t[1], .86], [x, t[1], .3]]; };
  { let c = g('charger.12V>'), b = T[c.b]; push(c, [...out('12V', 1.31), [b[0], T['charger.12V'][1], .3], [b[0], T['charger.12V'][1], .5], b], .017);
    c = g('charger.BAT+>'); b = T[c.b]; const q = T['charger.BAT+']; push(c, [q, [q[0], q[1] - .16, .82], [1.29, q[1] - .16, .82], [1.29, q[1] - .16, .3], [1.29, .05, .3], [b[0], .05, .3], [b[0], .05, .5], b], .02);
    c = g('charger.BAT->'); b = T[c.b]; const r = T['charger.BAT-']; push(c, [r, [r[0], r[1] - .2, .82], [b[0], r[1] - .2, .82], [b[0], r[1] - .2, .9], b], .02);
    c = g('rail.F2 bottom>'); b = T[c.b]; const f = T[c.a]; push(c, [f, [f[0], b[1], .5], [f[0], b[1], .9], b], .022);
    c = g('rail.F1 bottom>'); push(c, [T[c.a], [T[c.a][0], -.64, .5], [T[c.b][0], -.64, .5], T[c.b]], .017);
    c = g('rail.12V b>'); { const a = T[c.a], [y, z] = at[c.a].row; push(c, [a, [a[0], .06, .5], [a[0], .06, z], [a[0], y, z], ...down(c.b, y, z), T[c.b]], .017); }
    c = g('charger.G>'); { const [y, z] = at[c.a].row; push(c, [...out('G', 1.27).slice(0, 3), [1.27, T['charger.G'][1], z], [1.27, y, z], ...down(c.b, y, z), T[c.b]], .017); }
    c = g('charger.TX>'); if (c) { const [y, z] = at[c.a].row; push(c, [...out('TX', 1.23).slice(0, 3), [1.23, T['charger.TX'][1], z], [1.23, y, z], ...down(c.b, y, z), T[c.b]], .0135); } }
  if (p.modem) { const a = T['modem.CSIO'], b = T['logger.CSIO']; push(g('modem.CSIO>'), [a, [a[0], a[1], 1.16], [b[0], a[1], b[2]], b], .028); }
  // A modem antenna inside the box screws straight onto the modem, so it needs no lead. The builder draws it with the modem
  const indoor = c => c.b === 'Antenna.cell' && p.mant !== 'omni' && p.mant !== 'yagi';
  conns.filter(indoor).forEach(c => { const t = T[c.a]; push(c, [t, [t[0], t[1] + .1, t[2]]], .03); });
  // Antenna leads run as one pair, the one from furthest left on the outside
  conns.filter(c => c.kind === 'antenna' && !indoor(c)).sort((a, b) => T[b.a][0] - T[a.a][0]).forEach((c, i) => { gland(2.18); const t = T[c.a], x = 2.2 + i * .055, y = 2.8 + i * .055; push(c, [t, [t[0], y, t[2]], [x, y, .62], [x, -3.2, .7]], .021); });
  return { place, T, wires, glands, gap };
}
