import test from 'node:test';
import assert from 'node:assert/strict';
import { plan } from '../rules.js';
const all = { saa: true, vwp: true, logger: 'cr6', link: 'both', built: false };
test('CR6 with everything separate', () => { const q = plan(all); assert.ok(q.p.saa232 && q.p.avw200 && q.p.radio && q.p.cell205 && !q.full); });
test('CR6 with the radio built in drops the RF407 module', () => { const q = plan({ ...all, built: true }); assert.equal(q.name, 'CR6-RF407'); assert.ok(!q.p.radio); });
test('CR310 runs out of serial ports', () => { assert.ok(plan({ ...all, logger: 'cr310' }).full); });
test('CR310 with a built-in modem fits', () => { const q = plan({ ...all, logger: 'cr310', link: 'cell', built: true }); assert.equal(q.name, 'CR310-CELL205'); assert.ok(!q.full); });
test('no VWPs, no AVW200', () => assert.ok(!plan({ ...all, vwp: false }).p.avw200));
