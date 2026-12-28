import test from 'node:test';
import assert from 'node:assert/strict';
import { check, readSheet, pasteCells, plain } from '../calibration.js';
import { plan, defaults } from '../design.js';
import { program } from '../crbasic.js';
// Made-up values
const RST = { sn: 'VW000001', cf: '2.0e-01', l0: '8500', tk: '-1.5e-01', t0: '6.5' };
const kPa = (v, b, t) => v.cf * (v.l0 - b) - v.tk * (v.t0 - t);
test('RST values follow the formula on the sheet', () => { const v = check(RST); assert.ok(v.ready); assert.ok(Math.abs(kPa(v, 8000, 5.5) - (100 + .15)) < 1e-9); });
test('a Geokon sheet, with its negative factor, gives the same pressure', () => { const v = check({ cf: '-0.1192', l0: '9101' }); assert.ok(Math.abs(kPa(v, 7390, 0) - (7390 - 9101) * -0.1192) < 1e-9); });
test('an incomplete or wrong row is never used', () => {
  for (const o of [{ l0: '' }, { cf: '' }, { l0: '2900 Hz' }, { l0: '850' }, { t0: '' }, { tk: '' }]) { const v = check({ ...RST, ...o }); assert.equal(v.ready, false); assert.equal(v.cf, 0); assert.ok(v.bad.length); }
  assert.deepEqual(check({}).bad, []); assert.equal(check({ ...RST, tk: '', t0: '' }).ready, true);
});
test('values reach the code, and an empty row gives NAN', () => {
  const p = plan({ ...defaults, saavs: 0, vwps: 2 }); p.cal = [{ ...RST, sn: "A'1\nEndProg" }, {}]; const t = program(p);
  assert.match(t, /VWP_CF\(1\) = 0\.2 : VWP_B0\(1\) = 8500 : VWP_TK\(1\) = -0\.15 : VWP_T0\(1\) = 6\.5 'Serial A1EndProg\n/); assert.match(t, /VWP_CF\(2\) = 0 : /); assert.match(t, /If VWP_CF\(VWP_n\) = 0 Then VWP_kPa\(VWP_n\) = NAN/); assert.equal(t.match(/^EndProg$/gm).length, 1);
});
test('a pasted sheet fills the serial number and factors, not the zero readings', () => assert.deepEqual(readSheet('Serial Number:   VW000001\nLinear Calibration Factor:  CF = 2.1000e-01 kPa/B unit\nTemperature Correction Factor: Tk = -1.5000e-01 kPa/\u00b0C rise\nShipped Zero Readings: 8526'), { sn: 'VW000001', cf: '2.1000e-01', tk: '-1.5000e-01' }));
test('spreadsheet cells land in the right boxes', () => assert.deepEqual(pasteCells('0.2\t8500\r\n0.3\t8600\r\n9\t9\r\n', 1, 1, 3), [[1, 'cf', '0.2'], [1, 'l0', '8500'], [2, 'cf', '0.3'], [2, 'l0', '8600']]));
test('small numbers are shown in full', () => { assert.equal(plain('2.1234e-01'), '0.21234'); assert.equal(plain('0.2123'), '0.2123'); assert.equal(plain('abc e'), 'abc e'); });
