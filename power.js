// Battery and solar panel size, for winter in Alberta.
// Draw in mA at 12 V: Campbell and Measurand specification sheets, except the SAAV interface, which is measured at a working station.
// Battery: Campbell's power supply paper. 432 hours without sun at 50 to 60 degrees north, and use no more than 80%. Cold is this tool's own allowance.
// Sun: kWh per kW of panel in December, facing south at 35 degrees, after 14% losses (PVGIS typical year, clear panel). Snow is this tool's own allowance, set so that a normal SAAV station comes out at 50 W, which works at real stations.
export const PLACES = { mcmurray: ['Fort McMurray', 17], edmonton: ['Edmonton', 36], calgary: ['Calgary', 49] };
export const RESERVE_H = 432, DEPTH = .8, COLD = .7, SNOW = .75, CHARGE_LOSS = 1.2, SEGMENTS = 100;
const BATT = [12, 24, 35, 55, 75, 100], PANEL = [50, 100, 200]; // common sizes. The CH201 manual suggests 170 W or less
const size = (need, list) => { const top = list.at(-1), one = list.find(x => x >= need); return one ? [1, one] : [Math.ceil(need / top), top]; };
export function power(p, c) {
  const rows = [], a = (name, mA) => rows.push([name, mA]), reads = 24 / c.every;
  a(p.L.name + ' logger', p.small ? 1.5 : 3); a('CH201', .3);
  if (p.cell) a('CELL205 modem, always on', 15); if (p.radio) a('RF407 radio, 1 second mode', 3);
  if (p.saavs) { a(p.saa + ', always on', 36); a('SAAV readings', (p.holes ?? Array.from({ length: p.saavs }, () => p)).reduce((t, h) => { const n = h.segs || SEGMENTS; return t + n * 2 * (n * .5); }, 0) * reads / 86400); }
  if (p.vwps) a('VWP readings' + (p.via === 'avw200' ? ' and AVW200' : ''), (p.via === 'avw200' ? .3 : 0) + p.muxes * .21 + reads * p.vwps * 3 * 40 / 86400);
  const mA = rows.reduce((s, r) => s + r[1], 0), day = mA * 24 / 1000, needAh = mA * RESERVE_H / 1000 / DEPTH / COLD, [bn, ah] = size(needAh, BATT);
  const needW = day * 12 * CHARGE_LOSS / (PLACES[c.place][1] / 31 * SNOW), [sn, w] = c.panel && c.panel !== 'auto' ? [1, +c.panel] : size(needW, PANEL);
  return { rows, mA, day, needAh, bn, ah, dark: bn * ah * DEPTH * COLD / day, needW, sn, w, battery: `${bn > 1 ? bn + ' x ' : ''}${ah} Ah`, panel: `${sn > 1 ? sn + ' x ' : ''}${w} W`, place: PLACES[c.place][0], small: sn * w < needW, big: sn * w > 170 };
}
