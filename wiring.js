// Every wire in the box: which terminal it leaves, which it lands on, its colour and its path.
// Connections and colours for the SAA232, AVW200, piezometers, charger, fuses and 12 V blocks follow a real station schematic.
// CELL205 and RF407: Campbell CS I/O cable, one after the other. No 3D here, so tests can read it.
// Units: 1 = 10 cm. x right, y up, z towards the door.

const row = (names, x, y, z, dx, dy) => Object.fromEntries(names.map((n, i) => [n, [x + dx * i, y + dy * i, z]]));
const group = (p, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [p + '.' + k, v]));
export const terminals = {
  ...group('logger', { ...row(['C1', 'C2', 'G1', 'SW1', 'G2', 'BAT+', 'BAT-', 'SW2', 'G3', 'spare'], -1.926, 1.66, .6, .108, 0), RS232: [-.6, 1.62, .58], CSIO: [-.16, 1.62, .56], EARTH: [-2.1, 1.75, .12] }),
  ...group('saa232', { ...row(['12V', 'G', 'TX', 'RX'], -1.84, .336, 1.0, 0, -.088), ...row(['A', 'B', '12', 'GND', 'S'], -1.83, -.184, 1.0, 0, -.088), EARTH: [-1.7, -.7, .2] }),
  ...group('avw200', { ...row(['S1', '1V+', '1V-', '1T+', '1T-', 'S2', '2V+', '2V-', '2T+', '2T-'], -1.25, .4595, 1.1, 0, -.083), '12V': [-1.2, -1.1585, 1.1], G: [-1.2, -1.2415, 1.1], RS232: [-1.21, -.9, 1.1], EARTH: [-1.0, -1.6, .1] }),
  ...group('charger', row(['LOAD-', 'LOAD+', 'BAT+', 'BAT-', 'SOL-', 'SOL+'], 1.37, .555, .55, 0, -.19)),
  ...group('rail', { '12V-1 top': [-.05, -.11, .5], '12V-1 bottom': [-.05, -.59, .5], '12V-2 top': [.075, -.11, .5], 'F1 top': [.215, -.06, .5], 'F1 bottom': [.215, -.64, .5], 'F2 top': [.355, -.06, .5], 'F2 bottom': [.355, -.64, .5] }),
  ...group('battery', { '+': [.17, -1.04, 1.05], '-': [1.53, -1.04, 1.05] }),
  ...group('radio', { 'CSIO in': [.53, 1.69, .42], 'CSIO out': [.61, 1.69, .42], ANT: [.55, 2.58, .16] }),
  ...group('cell205', { CSIO: [1.34, 1.69, 1.0], ANT: [1.4, 2.83, .5], '12V': [1.35, 1.41, .4], G: [1.27, 1.41, .4] }),
  ...group('gland', { SAAV: [-1.85, -3.2, .75], VWP: [-1.53, -3.2, .75], right: [2.12, -3.2, .75] }), 'stud.EARTH': [-.7, -2.6, .12]
};
const RED = 0xc5221f, BLK = 0x1b1c1e, GRN = 0x2b8f4c, WHT = 0xf1f1ec, BLU = 0x2b62b5, CLR = 0xbfc8cb, CREAM = 0xe9e2cf, GRY = 0x767d82, VWP = 0xb8262a, EARTH = 0x6aa332;
const T = terminals, up = (x, y, z = .2) => [[x, y, z], [x, 1.44, z], [x, 1.44, .6]], down = (x, y, z = .2) => up(x, y, z).reverse();
const thin = .0135, cable = .028, lx = n => T['logger.' + n][0];
export const wires = [];
const add = (from, to, color, r, via, need = from.split('.')[0].replace('rail', 'fuses')) => wires.push({ from, to, color, r, need, path: [T[from], ...via, T[to]].filter((p, i, a) => !i || p.some((v, k) => Math.abs(v - a[i - 1][k]) > 1e-4)) });

// SAA232 to the logger: TX goes to C2 (receive), RX to C1 (transmit). 12 V comes from the terminal block.
const left = (n, x, y) => { const s = T['saa232.' + n]; return [[x, s[1], 1.0], [x, .92, 1.0], [x, .92, .2], [x, y, .2]]; };
add('saa232.RX', 'logger.C1', WHT, thin, [...left('RX', -2.14, 1.34), ...up(lx('C1'), 1.34)]);
add('saa232.TX', 'logger.C2', GRN, thin, [...left('TX', -2.10, 1.29), ...up(lx('C2'), 1.29)]);
add('saa232.G', 'logger.G1', BLK, thin, [...left('G', -2.06, 1.24), ...up(lx('G1'), 1.24)]);
add('saa232.12V', 'rail.12V-1 top', RED, thin, [...left('12V', -2.02, 1.1), [-.42, 1.1, .2], [-.42, .41, .2], [-.05, .41, .2], [-.05, .41, .5]]);
// SAAV cable
const saavEnd = [-1.85, -.74, 1.08];
wires.push({ from: 'gland.SAAV', to: 'SAAV cable end', color: BLK, r: .036, need: 'saa232', path: [T['gland.SAAV'], [-1.85, -1.05, .75], [-1.85, -1.05, 1.08], saavEnd] });
[['A', WHT], ['B', BLU], ['12', RED], ['GND', BLK], ['S', CLR]].forEach(([n, c], i) => { const t = T['saa232.' + n], x = -1.905 + i * .026; wires.push({ from: 'SAAV cable end', to: 'saa232.' + n, color: c, r: .011, need: 'saa232', path: [[x, -.76, 1.08], [x, t[1], 1.08], t] }); });

// Piezometer: shield, V+, V-, T+, T-. The cable runs straight up from its gland.
wires.push({ from: 'gland.VWP', to: 'VWP cable end', color: VWP, r: .028, need: 'avw200', path: [T['gland.VWP'], [-1.53, -1.62, .75], [-1.53, -1.62, 1.06], [-1.53, -.02, 1.06]] });
['S1', '1V+', '1V-', '1T+', '1T-'].forEach((n, i) => { const t = T['avw200.' + n], x = -1.53 + (2 - i) * -.015; wires.push({ from: 'VWP cable end', to: 'avw200.' + n, color: [CLR, RED, BLK, GRN, WHT][i], r: .0105, need: 'avw200', path: [[x, -.04, 1.07], [x, t[1], 1.07], [-1.36, t[1], 1.07], t] }); });
// AVW200 power from the logger's switched 12 V, data over RS-232
add('avw200.12V', 'logger.SW1', RED, thin, [[-.80, -1.1585, 1.1], [-.80, -1.1585, .14], [-.80, .95, .14], ...up(lx('SW1'), .95, .14)]);
add('avw200.G', 'logger.G2', BLK, thin, [[-.755, -1.2415, 1.1], [-.755, -1.2415, .14], [-.755, 1.0, .14], ...up(lx('G2'), 1.0, .14)]);
add('avw200.RS232', 'logger.RS232', CREAM, cable, [[-1.21, -.9, 1.26], [-.6, -.9, 1.26], [-.6, -.9, .34], [-.6, 1.44, .34], [-.6, 1.44, .58]]);

// Power sits together at the bottom right. Solar panel to charger:
wires.push({ from: 'gland.right', to: 'solar cable end', color: GRY, r: .03, need: 'charger', path: [[2.2, -3.2, .75], [2.2, -2.72, .75], [2.24, -2.72, .16], [2.24, -.95, .16]] });
[['SOL-', BLK, 1.21, -.79, 2.218], ['SOL+', WHT, 1.255, -.745, 2.262]].forEach(([n, c, x, y, s]) => { const t = T['charger.' + n]; wires.push({ from: 'solar cable end', to: 'charger.' + n, color: c, r: thin, need: 'charger', path: [[s, -.96, .16], [s, y, .16], [x, y, .16], [x, y, .55], [x, t[1], .55], t] }); });
const across = (n, x) => { const y = T['charger.' + n][1]; return [[1.2, y, .55], [1.2, y, .3], [x, y, .3]]; };
// Charger, battery fuse, battery
add('charger.BAT+', 'rail.F2 top', RED, .017, [...across('BAT+', .355), [.355, .175, .5]]);
add('rail.F2 bottom', 'battery.+', RED, .022, [[.355, -1.04, .5], [.355, -1.04, 1.05]]);
add('charger.BAT-', 'battery.-', BLK, .022, [[1.16, -.015, .55], [1.16, -1.04, .55], [1.16, -1.04, 1.05]]);
// Charger load, through its fuse, to the 12 V blocks and the logger
add('charger.LOAD+', 'rail.F1 top', RED, .017, [...across('LOAD+', .215), [.215, .365, .5]]);
add('rail.F1 bottom', 'rail.12V-1 bottom', RED, .017, [[.215, -.72, .5], [-.05, -.72, .5]]);
add('rail.12V-2 top', 'logger.BAT+', RED, .017, [[.075, .46, .5], [.075, .46, .2], [-.37, .46, .2], [-.37, 1.15, .2], ...up(lx('BAT+'), 1.15)]);
add('charger.LOAD-', 'logger.BAT-', BLK, .017, [[1.2, .555, .55], [1.2, .555, .2], [-.32, .555, .2], [-.32, 1.2, .2], ...up(lx('BAT-'), 1.2)]);

// Radio, then modem, on the CS I/O cable. Modem power is switched by the logger.
add('radio.CSIO in', 'logger.CSIO', BLK, cable, [[.53, 1.69, .6], [.53, 1.4, .6], [-.16, 1.4, .6], [-.16, 1.4, .56]]);
add('radio.CSIO out', 'cell205.CSIO', BLK, cable, [[.61, 1.69, .62], [.94, 1.69, .62], [.94, 1.69, 1.16], [1.34, 1.69, 1.16]], 'cell205');
add('cell205.12V', 'logger.SW2', RED, thin, [[1.35, 1.27, .4], [1.35, 1.27, .15], ...up(lx('SW2'), 1.27, .15)]);
add('cell205.G', 'logger.G3', BLK, thin, [[1.27, 1.315, .4], [1.27, 1.315, .15], ...up(lx('G3'), 1.315, .15)]);
// Antenna leads, down the right edge
wires.push({ from: 'cell205.ANT', to: 'gland.right', color: BLK, r: .021, need: 'cell205', path: [T['cell205.ANT'], [1.4, 2.9, .5], [2.1, 2.9, .5], [2.1, 2.9, .16], [2.1, -2.72, .16], [2.06, -2.72, .75], [2.06, -3.2, .75]] });
wires.push({ from: 'radio.ANT', to: 'gland.right', color: BLK, r: .021, need: 'radio', path: [T['radio.ANT'], [.55, 2.7, .16], [.55, 2.7, .09], [2.165, 2.7, .09], [2.165, -2.72, .09], [2.13, -2.72, .75], [2.13, -3.2, .75]] });
// Earth
add('avw200.EARTH', 'stud.EARTH', EARTH, .011, [[-1.0, -2.6, .1]], 'avw200');
add('saa232.EARTH', 'stud.EARTH', EARTH, .011, [[-1.7, -2.6, .1]], 'saa232');
add('logger.EARTH', 'stud.EARTH', EARTH, .011, [[-2.2, 1.75, .1], [-2.2, -2.6, .1]]);
