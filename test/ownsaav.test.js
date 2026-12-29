import test from 'node:test';
import assert from 'node:assert/strict';
import { ownSaav } from '../ownsaav.js';
import { program } from '../crbasic.js';
import { plan, defaults } from '../design.js';
const list = n => Array.from({ length: n }, (_, i) => 700001 + i * 7).join('\n');
const make = o => { const c = { ...defaults, serials: list(59), ...o }, p = plan(c), s = ownSaav(p, c); return { s, text: s.errors.length ? '' : program(p, c.every, s) }; };
test('our SAAV code is a whole program with every serial number and the right port', () => {
  for (const [logger, port] of [['cr6', 'ComC1'], ['cr350', 'COM3'], ['cr310', 'COM1']]) { const { text } = make({ logger, vwps: logger === 'cr6' ? 2 : 0 }); assert.match(text, new RegExp(`SerialOpen\\(${port},38400,3,0,105\\)`, 'i')); assert.equal((text.match(/SERIAL_NUMS\(1,\d+\) = \d+/g) || []).length, 59); assert.match(text, /SlowSequence\n  Scan\(6,Hr/); assert.match(text, /has not run on a real SAAV/); }
});
test('blocks open and close in pairs, and every called part exists', () => {
  const { text } = make({ vwps: 2 }), n = re => (text.match(re) || []).length; assert.equal(n(/^Sub /gm), n(/^EndSub/gm)); assert.equal(n(/^\s*For /gm), n(/^\s*Next /gm)); assert.equal(n(/^\s*Scan\(/gm), n(/^\s*NextScan/gm)); assert.equal(n(/^\s*If .*Then$/gm), n(/^\s*EndIf/gm));
  const subs = new Set([...text.matchAll(/^Sub (\w+)/gm)].map(m => m[1])); for (const m of text.matchAll(/Call (\w+)/g)) assert.ok(subs.has(m[1]), m[1]);
});
test("the tables keep the columns Measurand's software reads", () => { const { text } = make({}), t = n => text.split(`DataTable(${n},`)[1].split('EndTable')[0]; assert.match(t('SAA1_DATA'), /SERIAL_NUMS\(1,1\)[\s\S]*SAA1_ACC_VALUES[\s\S]*SAA1_TEMP_VALUES/); assert.match(t('SAA_DIAGNOSTICS'), /SERIAL_NUMS\(1,1\)[\s\S]*VOLTAGE[\s\S]*CURRENT[\s\S]*TEMPERATURE/); assert.match(t('SERIAL_ERRORS'), /SERIAL_NUMS\(1,1\)[\s\S]*CRC[\s\S]*COM/); });
test('no serial numbers, an older SAA and over 100 m are caught', () => { assert.match(make({ serials: '' }).text, /ADD_THE_SERIAL_NUMBERS/); assert.ok(make({ serials: '67001 67002' }).s.errors.length); assert.ok(make({ serials: '', depth: 120 }).s.errors.length); });
