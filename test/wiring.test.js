import test from 'node:test';
import assert from 'node:assert/strict';
import { wires, terminals } from '../wiring.js';
const near = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])) < .09;
test('every wire starts and ends on a terminal', () => {
  for (const w of wires) for (const [name, p] of [[w.from, w.path[0]], [w.to, w.path.at(-1)]]) assert.ok(terminals[name] ? near(p, terminals[name]) : name.endsWith('cable end'), `${w.from} to ${w.to} misses ${name}`);
});
const joined = (a, b) => wires.some(w => (w.from === a && w.to === b) || (w.from === b && w.to === a));
test('main connections', () => {
  for (const [a, b] of [['saa232.TX', 'logger.C2'], ['saa232.RX', 'logger.C1'], ['avw200.RS232', 'logger.RS232'], ['avw200.12V', 'logger.SW1'], ['charger.BAT+', 'rail.F2 top'], ['rail.F2 bottom', 'battery.+'], ['charger.BAT-', 'battery.-'], ['charger.12V', 'rail.F1 top'], ['rail.12V-2 top', 'logger.BAT+'], ['charger.G', 'logger.BAT-']]) assert.ok(joined(a, b), `${a} to ${b}`);
});
test('solar panel lands on one CH201 input and the ground beside it', () => assert.deepEqual(wires.filter(w => w.from === 'solar cable end').map(w => w.to).sort(), ['charger.DC IN 1', 'charger.G1']));
