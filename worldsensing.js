// The Worldsensing system: small battery loggers at the holes, and a gateway that sends the data home.
// Rules, wiring, parts, power and setup. No 3D here, so tests can read it.
// Sources: Worldsensing LS-G6-DIG-2 and LS-G6-VW datasheets, the 4G Rugged Gateway manual, Victron MPPT 100/15 and Tycon TP-DCDC-1248 specifications, Measurand support pages, and photos of working stations.
import { PLACES } from './power.js';
import { lengths } from './design.js';
const WS = 'Worldsensing', RED = 0xc5221f, BLK = 0x1b1c1e, GRN = 0x2b8f4c, WHT = 0xf1f1ec, BLU = 0x2b62b5, CLR = 0xbfc8cb, CABLE = 0x767d82;
export const MAX_SEGS = 200, GATEWAY_W = 4.5, POE = .75, MPPT_MA = 25, RESERVE_DAYS = 5;
export function planWS(c, segs, list) {
  list ??= Array.from({ length: c.saavs }, () => ({ segs, depth: c.depth, stick: c.stick }));
  const digs = c.saavs, one = c.vwps === 1, vws = Math.ceil(c.vwps / 5), why = [], bad = list.some(h => h.segs > MAX_SEGS);
  if (digs) why.push(`Each SAAV gets its own LS-G6-DIG-2 logger, up to ${MAX_SEGS} segments.`);
  if (vws) why.push(one ? 'One VWP needs only the 1-channel logger.' : `An LS-G6-VW reads five VWPs.${vws > 1 ? ` ${c.vwps} VWPs need ${vws}.` : ''}`);
  if (digs || vws) why.push('The loggers run on their own batteries. No solar panel at the hole.');
  if (c.gw === 'have') why.push('Your gateway must be within radio range. That is up to 15 km in the open, less with a SAAV or with hills and trees.');
  const names = [digs && `${digs > 1 ? digs + ' x ' : ''}LS-G6-DIG-2`, vws && `${vws > 1 ? vws + ' x ' : ''}${one ? 'LS-G6-VW-1M' : 'LS-G6-VW'}`, c.gw === 'new' && '4G gateway'].filter(Boolean);
  const p = { ws: true, digs, vws, one, gw: c.gw === 'new', omni: c.gant === 'omni', saavs: c.saavs, vwps: c.vwps, segs, holes: list, every: c.every, names, why, bad, name: c.name }; p.pw = powerWS(p, c); return p;
}
// Battery life of the loggers, in years, four Saft LSH14 cells. From the datasheets, in a laboratory. 12 and 24 h are not listed, so they get the 6 h figure as a minimum
const DIG = { 1: [[40, 2.7], [100, 1.4], [200, 11 / 12]], 6: [[40, 6.4], [100, 4.7], [200, 3.7]] };
export function digYears(segs, every) {
  const t = DIG[every >= 6 ? 6 : 1]; if (segs <= t[0][0]) return t[0][1]; const i = segs <= t[1][0] ? 0 : 1, [a, x] = t[i], [b, y] = t[i + 1]; return 1 / (1 / x + (1 / y - 1 / x) * (Math.min(segs, b) - a) / (b - a));
}
const life = (y, every) => `${every > 6 ? 'over ' : 'about '}${y >= 10 ? 10 : y.toFixed(1).replace('.0', '')} years`;
// True if the SAAVs are not all the same length
const mixed = p => p.holes.some(h => h.segs !== p.holes[0].segs);
// The gateway station. It stays on all day, so it needs far more than a logger does
export function powerWS(p, c) {
  const lives = []; if (p.digs) p.holes.forEach((h, i) => { if (!mixed(p) && i) return; lives.push([mixed(p) ? `SAAV logger ${i + 1}` : 'SAAV logger', life(digYears(h.segs, c.every), c.every)]); }); if (p.vws) lives.push(['VWP logger', life(p.one ? (c.every >= 6 ? 7.1 : 3.4) : c.every >= 6 ? 10 : 7, c.every)]);
  if (!p.gw) return { lives, small: false };
  const mA = GATEWAY_W / POE / 12 * 1000 + MPPT_MA, day = mA * 24 / 1000, needAh = day * RESERVE_DAYS / .8 / .7, ah = [100, 140].find(x => x >= needAh) || 140, needW = day * 12 * 1.2 / (PLACES[c.place][1] / 31 * .75), w = c.gpanel === 'auto' ? (needW <= 200 ? 100 : 200) : +c.gpanel;
  return { lives, mA, day, needAh, ah, bn: 1, dark: ah * .8 * .7 / day, needW, w, sn: 2, battery: `${ah} Ah`, panel: `2 x ${w} W`, place: PLACES[c.place][0], small: 2 * w < needW, rows: [['Gateway, through the PoE injector', GATEWAY_W / POE / 12 * 1000], ['Charge controller', MPPT_MA]] };
}
export function connectionsWS(p) {
  const w = [], add = (a, b, color, group) => w.push({ a, b, color, group, kind: 'wire' });
  for (let i = 1; i <= p.digs; i++) { const L = p.digs > 1 ? `SAAV logger ${i}` : 'SAAV logger', S = p.digs > 1 ? `SAAV ${i}` : 'SAAV'; [['A', 'A', WHT], ['B', 'B', BLU], ['ground', 'IGND', BLK], ['12 V', 'I12V', RED], ['shield', 'SHLD', CLR]].forEach(([s, t, k]) => add(`${S} ${s}`, `${L} ${t}`, k, 'SAAV')); }
  for (let i = 1; i <= p.vwps; i++) { const n = Math.ceil(i / 5), ch = (i - 1) % 5 + 1, L = p.vws > 1 ? `VWP logger ${n}` : 'VWP logger'; [['wire +', 'VW', '+', RED], ['wire \u2212', 'VW', '\u2212', BLK], ['temp +', 'TH', '+', GRN], ['temp \u2212', 'TH', '\u2212', WHT], ['shield', 'SHLD', '', CLR]].forEach(([s, t, sign, k]) => add(`VWP ${i} ${s}`, `${L} CH${ch} ${t}${sign ? ch + sign : ''}`, k, 'VWP')); }
  if (p.gw) {
    [['Solar panels +', '15 A breaker', RED], ['15 A breaker', 'Controller PV+', RED], ['Solar panels \u2212', 'Controller PV\u2212', BLK], ['Battery +', 'Battery fuse', RED], ['Battery fuse', 'Controller BATT+', RED], ['Battery \u2212', 'Controller BATT\u2212', BLK], ['Controller LOAD+', '2 A breaker', RED], ['2 A breaker', 'Injector V+', RED], ['Controller LOAD\u2212', 'Injector V\u2212', BLK], ['Injector frame ground', 'Ground bar', GRN]].forEach(x => add(...x, 'Gateway power'));
    add('Injector PoE out', 'Surge protector', CABLE, 'Gateway data'); add('Surge protector', 'Gateway Ethernet', CABLE, 'Gateway data'); if (p.omni) add('Gateway antenna port', 'Tall omni antenna', BLK, 'Gateway data');
  }
  return w;
}
export function shoppingWS(p) {
  const r = [], a = (qty, name, by, note = '') => r.push({ qty, name, by, note });
  if (p.digs) { a(p.digs, 'LS-G6-DIG-2 logger', WS, 'North America radio, 902 to 928 MHz'); for (const [s, n] of lengths(p)) a(n, `SAAV, ${s} segments`, 'Measurand', '0.5 m segments'); a(p.digs, 'SAAV casing cap', 'Measurand', 'Closes the top and lets the cable out'); }
  if (p.vws) a(p.vws, p.one ? 'LS-G6-VW-1M logger' : 'LS-G6-VW logger, 5 channel', WS, 'North America radio, 902 to 928 MHz');
  const cells = p.digs * 4 + p.vws * (p.one ? 1 : 4); if (cells) a(cells, 'LSH14 lithium cell, 3.6 V, C size', 'Saft', p.one && !p.digs ? 'One in the logger' : 'Four in each logger, one in a 1-channel logger');
  if (p.digs + p.vws) { a(p.digs + p.vws, 'Logger mounting plate', WS, 'Clamps to the SAAV casing, bolts to a steel one'); a(1, 'USB cable for the loggers', WS, 'Phone to logger, for setup'); }
  if (p.vws) a(p.vws, 'Steel casing with a locking lid', 'Any', 'Cable glands in the side'); if (p.digs) { a(p.digs * 2, 'Hose clamp', 'Any', 'Holds the plate on the SAAV casing'); a(p.digs, 'Marker pole', 'Any', 'Red and white, to find the hole under snow'); }
  if (!p.gw) return r;
  a(1, '4G Rugged Gateway, 915 MHz', WS, 'LoRa radio and modem in one'); a(1, 'SIM card', 'Your provider', 'Mini-SIM size'); if (p.omni) { a(1, '915 MHz omni antenna', 'Any', 'Tall one, clamped to the top of the pole'); a(1, 'Antenna cable and surge protector', 'Any'); }
  a(1, 'TP-DCDC-1248 PoE injector', 'Tycon', '12 V in, 48 V out on the network cable'); a(1, 'Ethernet surge protector', 'Any', 'For 48 V PoE'); a(2, 'Outdoor network cable', 'Any', 'Shielded');
  a(1, 'SmartSolar MPPT 100/15', 'Victron'); a(1, `12 V AGM battery, ${p.pw.ah} Ah`, 'Any', 'Deep cycle'); a(2, `Solar panel, ${p.pw.w} W`, 'Any', 'Wire the two in series'); a(1, 'Panel mount for two', 'Any');
  a(1, 'DC breaker, 15 A', 'Any', 'Solar side. Rated for at least 100 V DC'); a(1, 'DC breaker, 2 A', 'Any', 'Gateway side'); a(1, 'Battery fuse and holder', 'Any', 'At the battery'); a(1, 'Fibreglass enclosure', 'Any', 'Metal blocks the radio'); a(1, 'Steel pole', 'Any', 'Set in the ground, or on a base plate'); a(1, 'Pole brackets and hose clamps', 'Any', 'For the box and the antenna'); a(1, 'Ground rod and lug', 'Any', 'Not drawn, still needed'); return r;
}
export function settingsWS(p) {
  const s = [];
  if (p.gw) s.push(['1. Gateway', 'In its web page, called CMT', [['SIM card', 'Put it in before you close the gateway'], ['APN', 'From your SIM provider'], ['Network ID and password', 'On the sheet that came with the gateway'], ['Radio region', 'North America, 902 to 928 MHz'], ['Admin password', 'Set your own']]], ['2. Charge controller', 'VictronConnect app, Bluetooth', [['Battery type', 'AGM'], ['Battery size', `${p.pw.ah} Ah`], ['Load output', 'On. It feeds the gateway'], ['Bluetooth PIN', 'Change it from the one on the label']]]);
  const n = p.gw ? 3 : 1; if (p.digs + p.vws) s.push([`${n}. Every logger`, 'Worldsensing phone app, USB cable', [['Switch SW A', 'BATT'], ['Network ID and password', 'Same as the gateway'], ['Radio region', 'North America, 902 to 928 MHz'], ['Reading every', `${p.every} h`], ['Radio test', 'Run it at the hole, lid closed']]]);
  if (p.digs) s.push([`${n + 1}. SAAV logger`, 'Same app', [['Switch SW B', 'HALF'], ['Sensor', 'Measurand ShapeArray'], ['Mode', 'Low power, if the SAAV has it'], ...(mixed(p) ? p.holes.map((h, i) => [`Find segments, SAAV ${i + 1}`, `It should find ${h.segs}`]) : [['Find segments', `It should find ${p.segs}`]])]]);
  if (p.vws) s.push([`${n + 1 + !!p.digs}. VWP logger`, 'Same app', [['Channels on', p.vws > 1 ? 'The ones with a VWP' : `1${p.vwps > 1 ? ` to ${p.vwps}` : ''}`], ['Frequency sweep', 'From the VWP calibration sheet'], ['Thermistor', 'On']]]);
  s.push(['First day check', 'In CMT', [...(p.digs + p.vws ? [['Loggers listed', `All ${p.digs + p.vws}`], ['Newest reading', `Less than ${p.every} h old`], ['Logger battery', 'About 3.6 V']] : []), ...(p.digs ? (mixed(p) ? p.holes.map((h, i) => [`SAAV ${i + 1} segments`, `${h.segs}, none missing`]) : [['SAAV segments', `${p.segs}, none missing`]]) : []), ...(p.vws ? [['VWP frequency', 'Close to the hand reading'], ['VWP temperature', 'Close to ground temperature']] : []), ...(p.gw ? [['Station battery', 'Above 12 V'], ['Solar input', 'Above 0 W in daylight']] : [])]]);
  return s;
}
export const partTextWS = p => ({
  dig: ['LS-G6-DIG-2', 'Powers the SAAV, reads it and sends the readings by radio. Set switch SW B to HALF.'], vw: [p.one ? 'LS-G6-VW-1M' : 'LS-G6-VW', p.one ? 'Reads one VWP and its temperature.' : 'Reads five VWPs and their temperatures. It also has a barometer inside.'],
  cells: ['Lithium cells', 'Saft LSH14, 3.6 V. They sit in the lid and last for years. Never recharge them.'], gateway: ['4G gateway', 'Listens to every logger by LoRa radio and sends the data home over 4G. Always on.'],
  breakers: ['Breakers', '15 A for the solar panels and 2 A for the gateway. Turn the solar one off first when you work inside.'], wsbattery: ['Battery', `${p.pw.battery || ''} AGM. Runs the gateway about ${Math.floor(p.pw.dark || 0)} days with no sun.`], mppt: ['Charge controller', 'Victron SmartSolar 100/15. Shows the battery and solar on your phone.'],
  injector: ['PoE injector', 'Turns 12 V into the 48 V the gateway takes through its network cable.'], surge: ['Surge protector', 'Guards the network cable between the injector and the gateway.'], wspanel: ['Solar panels', 'Face south and tilt 60\u00b0 or more. Wire the two in series.'], wsomni: ['Omni antenna', 'Hears loggers in every direction. Higher is better.'],
  saacap: ['SAAV', 'The green cap closes the casing. The logger clamps on below it, and spare cable hangs in a coil.'], vcasing: ['VWP casing', 'Steel, with a lid that locks. The VWP cables come out through glands.'], wsbox: ['Gateway box', 'Fibreglass, so the radio gets out. Press Gateway to see inside.']
});
