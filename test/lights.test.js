import test from 'node:test';
import assert from 'node:assert/strict';
import { level } from '../lights.js';
const all = ['logger.run', 'saa232.data', 'avw200.measure', 'avw200.power', 'radio.data', 'cell205.power', 'cell205.signal', 'cell205.data', 'charger.charging', 'charger.check battery'];
test('everything is dark until the box is wired', () => { for (const n of all) assert.equal(level(n, -1), 0, n); });
test('the check battery light stays off', () => { for (let t = 0; t < 20; t += .05) assert.equal(level('charger.check battery', t), 0); });
test('no light flashes more than three times in any second', () => {
  for (const n of all) { const ups = []; let last = 0; for (let t = 0; t < 20; t += .01) { const v = level(n, t); if (v && !last) ups.push(t); last = v; } for (const u of ups) assert.ok(ups.filter(x => x >= u && x < u + 1).length <= 3, n); }
});
