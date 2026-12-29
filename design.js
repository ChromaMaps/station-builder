// The builder's rules: which parts a station needs, how they connect, the settings and the parts list.
// No 3D here, so tests can read it.
// Sources: Campbell Scientific manuals and CRBasic help for the CR6, CR350, CR310, AVW200, AM16/32B, CH201, CELL205 and RF407.
export const defaults = { saavs: 1, vwps: 2, link: 'cell', logger: 'auto', via: 'auto', every: 6, name: '', place: 'mcmurray', depth: 29, stick: 1, more: [], serials: '', ant: 'omni', mant: 'in', panel: 'auto', scode: 'auto', sys: 'cs', gw: 'new', gant: 'omni', gpanel: 'auto' };
export const LIMITS = { saavs: 5, vwps: 32 };
const C = { WHT: 0xf1f1ec, GRN: 0x2b8f4c, RED: 0xc5221f, BLK: 0x1b1c1e, BLU: 0x2b62b5, CLR: 0xbfc8cb, CREAM: 0xe9e2cf, GRY: 0x767d82, VWP: 0xb8262a, ORG: 0xd9771e, YEL: 0xd9b400 };
export const colorName = Object.fromEntries(Object.entries({ WHT: 'White', GRN: 'Green', RED: 'Red', BLK: 'Black', BLU: 'Blue', CLR: 'Clear', CREAM: 'Cable', GRY: 'Cable', ORG: 'Orange', YEL: 'Yellow' }).map(([k, v]) => [C[k], v]));
const LOGGER = {
  cr6: { name: 'CR6', saa: ['C2', 'C1'], port: 'ComC1', saaPort: 5, sdi: 'C3', sw: 'SW12-1', ext: 'CR6' },
  cr350: { name: 'CR350', saa: ['COM3 Rx', 'COM3 Tx'], port: 'COM3', saaPort: 3, sdi: 'C1', sw: 'SW12-1', ext: 'CRB' },
  cr310: { name: 'CR310', saa: ['C2', 'C1'], port: 'COM1', saaPort: 1, sdi: 'C1', sw: 'SW12', ext: 'CR300' }
};

export function plan(c) {
  const why = [], { saavs, vwps, link } = c; let logger = c.logger;
  if (logger === 'auto') logger = vwps || link === 'both' ? 'cr6' : 'cr350';
  else if (logger !== 'cr6' && link === 'both') { logger = 'cr6'; why.push('Changed to a CR6. The small loggers hold a radio or a modem, not both.'); }
  else if (logger !== 'cr6' && vwps > 16) { logger = 'cr6'; why.push('Changed to a CR6. It takes more than 16 VWPs.'); }
  const L = LOGGER[logger], small = logger !== 'cr6';
  let via = !vwps ? '' : small || c.via === 'avw200' ? 'avw200' : 'direct';
  if (via === 'avw200' && vwps > 16) { via = 'direct'; why.push('More than 16 VWPs go straight to the CR6, through multiplexers.'); }
  const muxes = via === 'avw200' ? +(vwps > 2) : via === 'direct' && vwps > 3 ? Math.ceil(vwps / 16) : 0;
  if (via === 'direct') why.push(muxes ? `A CR6 reads VWPs itself. ${muxes > 1 ? 'Two AM16/32B multiplexers share' : 'One AM16/32B multiplexer shares'} its inputs.` : 'A CR6 reads up to three VWPs itself. No AVW200 needed.');
  if (via === 'avw200') why.push(muxes ? 'The AVW200 reads two VWPs. The AM16/32B multiplexer takes it to 16.' : 'The AVW200 reads up to two VWPs.');
  if (saavs > 1) why.push('An SAA232-5 joins two to five SAAVs on one logger port.');
  if (small && saavs > 1) why.push(`Long SAAVs can fill the ${L.name}'s memory. Check the segment count.`);
  const cell = link === 'cell' || link === 'both', radio = link === 'radio' || link === 'both';
  if (cell && !small) why.push('The CELL205 takes power and data from the CS I/O port. One cable does both.');
  // On a CR310 the SAAV already uses C1 and C2, so the charger has no SDI-12 terminal
  const sdi = logger === 'cr310' && saavs ? '' : L.sdi; if (!sdi) why.push('The CR310 has no terminal left for charger readings.');
  const model = L.name + (radio ? '-RF407' : cell && small ? '-CELL205' : '');
  return { logger, model, L, small, saavs, vwps, via, muxes, cell, radio, modem: cell && !small, saa: !saavs ? '' : saavs > 1 ? 'SAA232-5' : 'SAA232', sdi, why };
}

// The 12 V blocks, left to right. Each wire gets a clamp of its own
export const tops = p => [p.saa && 'a', p.muxes > 0 && 'c', p.muxes > 1 && 'd', 'b'].filter(Boolean);
// How many SAAVs there are of each length
export const lengths = p => { const m = new Map(); for (const h of p.holes ?? Array.from({ length: p.saavs }, () => ({ segs: p.segs }))) m.set(h.segs, (m.get(h.segs) || 0) + 1); return [...m]; };

// Every connection. a and b are 'part.terminal'.
export function connections(p) {
  const w = [], add = (a, b, color, group, kind = 'wire') => w.push({ a, b, color, group, kind }), L = p.L;
  if (p.saa) {
    add('saa.TX', 'logger.' + L.saa[0], C.GRN, 'SAAV'); add('saa.RX', 'logger.' + L.saa[1], C.WHT, 'SAAV'); add('saa.G', 'logger.G1', C.BLK, 'SAAV'); add('saa.12V', 'rail.12V a', C.RED, 'SAAV');
    for (let i = 1; i <= p.saavs; i++) [['A', C.WHT], ['B', C.BLU], ['12', C.RED], ['G', C.BLK], ['S', C.CLR]].forEach(([n, k]) => add(`SAAV ${i}.${n}`, `saa.${i}${n}`, k, 'SAAV', 'sensor'));
  }
  const vw = (i, pins) => ['V+', 'V-', 'T+', 'T-', 'S'].forEach((n, j) => add(`VWP ${i}.${n}`, pins[j], [C.RED, C.BLK, C.GRN, C.WHT, C.CLR][j], 'VWP', 'sensor'));
  const com = (m, pins) => ['OH', 'OL', 'EH', 'EL'].forEach((n, j) => add(`mux${m}.${n}`, pins[j], [C.RED, C.BLK, C.GRN, C.WHT][j], 'VWP', 'com'));
  if (p.via === 'direct') {
    if (!p.muxes) for (let i = 1; i <= p.vwps; i++) { const u = 4 * i - 3; vw(i, [0, 1, 2, 3].map(k => `logger.U${u + k}`).concat(`logger.GS${i}`)); }
    for (let m = 1; m <= p.muxes; m++) {
      com(m, [0, 1, 2, 3].map(k => `logger.U${m * 4 - 1 + k}`)); add(`mux${m}.CLK`, 'logger.U1', C.YEL, 'VWP', 'com'); add(`mux${m}.RES`, 'logger.' + (m > 1 ? 'U11' : 'U2'), C.ORG, 'VWP', 'com');
    }
  }
  if (p.via === 'avw200') {
    add('avw.12V', 'logger.' + L.sw, C.RED, 'VWP'); add('avw.G', 'logger.G2', C.BLK, 'VWP'); add('avw.RS232', 'logger.RS232', C.CREAM, 'VWP', 'cable');
    if (p.muxes) { com(1, ['avw.1V+', 'avw.1V-', 'avw.1T+', 'avw.1T-']); add('mux1.CLK', 'avw.C2', C.YEL, 'VWP', 'com'); add('mux1.RES', 'avw.C3', C.ORG, 'VWP', 'com'); }
    else for (let i = 1; i <= p.vwps; i++) vw(i, ['V+', 'V-', 'T+', 'T-', 'S'].map(n => 'avw.' + i + n));
  }
  for (let m = 1; m <= p.muxes; m++) { add(`mux${m}.12V`, 'rail.12V ' + (m > 1 ? 'd' : 'c'), C.RED, 'VWP'); add(`mux${m}.G`, p.via === 'direct' && m === 1 ? 'logger.G2' : 'logger.G3', C.BLK, 'VWP'); }
  if (p.muxes) for (let i = 1; i <= p.vwps; i++) { const m = Math.ceil(i / 16), ch = (i - 1) % 16 + 1, o = 2 * ch - 1; vw(i, [`mux${m}.${o}H`, `mux${m}.${o}L`, `mux${m}.${o + 1}H`, `mux${m}.${o + 1}L`, `mux${m}.${o}S`]); }
  add('Solar panel.+', 'charger.DC IN 1', C.RED, 'Power', 'sensor'); add('Solar panel.-', 'charger.G1', C.BLK, 'Power', 'sensor');
  add('charger.BAT+', 'rail.F2 top', C.RED, 'Power'); add('rail.F2 bottom', 'battery.+', C.RED, 'Power'); add('charger.BAT-', 'battery.-', C.BLK, 'Power');
  add('charger.12V', 'rail.F1 top', C.RED, 'Power'); add('rail.F1 bottom', 'rail.12V in', C.RED, 'Power'); add('rail.12V b', 'logger.+', C.RED, 'Power'); add('charger.G', 'logger.-', C.BLK, 'Power');
  if (p.sdi) add('charger.TX', 'logger.' + p.sdi, C.BLU, 'Power');
  if (p.modem) { add('modem.CSIO', 'logger.CSIO', C.BLK, 'Modem', 'cable'); add('modem.ANT', 'Antenna.cell', C.BLK, 'Modem', 'antenna'); } else if (p.cell) add('logger.ANT', 'Antenna.cell', C.BLK, 'Modem', 'antenna');
  if (p.radio) add('logger.ANT', 'Antenna.radio', C.BLK, 'Radio', 'antenna');
  return w;
}

export const partText = p => ({
  logger: [p.model, `Runs the program and stores the readings.${p.radio ? ' The radio is inside.' : p.cell && p.small ? ' The modem is inside.' : ''}`],
  saa: [p.saa, p.saavs > 1 ? 'Powers up to five SAAVs, one at a time, and passes their readings to the logger. Made by Measurand.' : 'Powers the SAAV and passes its readings to the logger. Made by Measurand.'],
  avw: ['AVW200', 'Plucks each VWP wire, measures its note and sends the result to the logger.'],
  mux1: ['AM16/32B', 'A switchboard. It connects one VWP at a time. Set its switch to 4x16.'], mux2: ['AM16/32B', 'The second switchboard, for VWPs 17 and up. Set its switch to 4x16.'],
  modem: ['CELL205', 'Sends data home over 4G LTE.'], charger: ['CH201', 'Takes solar power, charges the battery and feeds the station.'],
  rail: ['Terminals and fuses', 'Grey blocks share out 12 V. Black ones hold the fuses.'], battery: ['12 V battery', 'Sealed lead acid. The CH201 does not suit lithium.'],
  panel: ['Solar panel', 'Face it south and tilt it 60° or more. Snow slides off and it catches the low winter sun.'], casing: ['Borehole casing', 'The SAAV goes down here. The stick-up is drawn to size.'],
  antR: p.ant === 'yagi' ? ['Yagi antenna', 'Reaches further, one way only. Point it at the other station.'] : ['Omni antenna', 'Talks in every direction. Good for a station that several others report to.'],
  antC: p.mant === 'yagi' ? ['Yagi antenna', 'For weak signal. Point it at the cell tower.'] : ['Omni antenna', 'Finds the cell tower from any direction.']
});

export function shopping(p) {
  const r = [], a = (qty, name, by, note = '') => r.push({ qty, name, by, note }), CS = 'Campbell Scientific';
  a(1, p.model + ' logger', CS); if (p.saa) { a(1, p.saa, 'Measurand', 'SAAV interface'); for (const [s, n] of lengths(p)) a(n, s ? `SAAV, ${s} segments` : 'SAAV', 'Measurand', '0.5 m segments'); }
  if (p.via === 'avw200') { a(1, 'AVW200', CS); a(1, 'Null modem cable', CS, 'AVW200 to logger'); if (!p.small) a(1, 'RJ45 to DB9 cable (31056)', CS, 'For the CR6 RS-232/CPI port'); }
  if (p.muxes) { a(p.muxes, 'AM16/32B multiplexer', CS, 'Set to 4x16'); a(2 * p.muxes, 'CABLE4CBL cable', CS, 'Multiplexer signal, and power with control'); }
  if (p.modem) { a(1, 'CELL205', CS); a(1, 'SC12 cable', CS, 'Modem to logger CS I/O'); }
  const far = p.ant === 'yagi';
  if (p.cell) { if (p.mant === 'yagi') a(1, 'Modem antenna, Yagi (31128)', CS, 'Point it at the cell tower'); else if (p.mant === 'omni') a(1, 'Modem antenna, omni (32262)', CS, 'Works in every direction'); else a(1, 'Modem antenna, inside the box', 'Any', 'SMA plug. A metal box blocks the signal'); if (p.mant === 'yagi' || p.mant === 'omni') a(1, 'COAXSMA antenna cable', CS); }
  if (p.radio) { far ? a(1, 'Radio antenna, Yagi (14201)', CS, 'Point it at the other station') : a(1, 'Radio antenna, omni (14221)', CS, 'Works in every direction'); a(1, 'COAXNTN antenna cable', CS); a(1, 'Antenna surge protector', CS); }
  a(1, 'CH201 charge controller', CS); a(1, 'Battery cable for the CH201', CS); a(1, 'Enclosure', CS, 'Measure the parts before you order');
  a(p.pw?.bn || 1, `12 V sealed lead acid battery${p.pw ? `, ${p.pw.ah} Ah` : ''}`, 'Any', p.pw?.bn > 1 ? 'Same type and age, wired in parallel' : ''); a(p.pw?.sn || 1, `Solar panel${p.pw ? `, ${p.pw.w} W` : ''}`, 'Any', 'With its mount'); a(1, 'Pole or tripod', 'Any'); a(2, 'Fuse and holder', 'Any'); a(1, 'DIN rail', 'Any'); a(Math.max(2, tops(p).length), 'Terminal block, 12 V', 'Any', 'Joined with a jumper bar'); a(1, 'Ground rod and lug', 'Any', 'Not drawn, still needed');
  return r;
}

export function settings(p) {
  const s = [['Logger', 'Device Config', [['Station Name', p.name || 'STATION-01'], ['PakBus Address', '101'], ['PakBus Encryption Key', 'Set your own']]]];
  if (p.via === 'avw200') s.push(['AVW200', 'Device Config', [['PakBus Address', '200'], ['Baud Rate RS232', '38400 Fixed'], ...(p.muxes ? [['Multiplexer Type', 'AM16/32B Mux (low power)']] : [])]]);
  if (p.radio) s.push(['Radio', 'Logger, RF407 tab', [['Protocol', 'PakBus Aware'], ['Network ID', 'Same at every station'], ['RF Hop Sequence', 'Same at every station'], ['Power Mode', '1 Sec'], ['Retry Level', 'Low']]]);
  if (p.modem) s.push(['Modem', 'Logger, PPP tab', [['Config/Port Used', 'CS I/O SDC8'], ['Modem Dial String', 'Leave blank']]], ['CELL205', 'Device Config', [['APN', 'From your SIM provider']]]);
  else if (p.cell) s.push(['Modem', 'Logger, Cellular tab', [['APN', 'From your SIM provider']]]);
  s.push(['CH201', 'Device Config', [['Battery Capacity', p.pw ? `${p.pw.bn * p.pw.ah} Ah, or what the label says` : 'From the battery label'], ['Battery Family', 'From the battery label']]]);
  s.push(['LoggerNet', 'Setup, Standard view', p.cell ? [['Root', 'IPPort'], ['Internet IP Address', 'Your SIM address, then :6785'], ['Then add', 'PakBusPort'], ['Then add', p.L.name + ' at PakBus Address 101']] : p.radio ? [['Root', 'ComPort of the base radio'], ['Then add', 'PakBusPort'], ['Then add', p.L.name + ' at PakBus Address 101']] : [['Root', 'ComPort of the USB cable'], ['Then add', 'PakBusPort'], ['Then add', p.L.name + ' at PakBus Address 101']]]);
  s.push(['First day check', 'LoggerNet, Connect screen', [
    ...(p.saavs ? [['SERIAL_ERRORS, NUM_COM_ERRORS', 'Same number at each reading'], ['SAA_DIAGNOSTICS, SAATOP voltage', 'Not 0']] : []),
    ...(p.vwps ? [['VWP_BUnits', 'A number, not NAN'], ['VWP_TempC', 'Close to ground temperature']] : []), ...(p.via === 'avw200' ? [['VWP_Result', '0 from the second reading on']] : []),
    ['Station_Batt', 'Above 12 V'], ...(p.sdi ? [['Charger_State', '1, 2 or 3 in daylight']] : []), ...(p.cell ? [['Cell_Signal', 'A number, not NAN']] : [])
  ]]);
  return s;
}
