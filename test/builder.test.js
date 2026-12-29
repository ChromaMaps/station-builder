import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, connections, shopping, settings, defaults } from '../design.js';
import { layout } from '../layout.js';
import { program, merge, blocks } from '../crbasic.js';
const P = o => plan({ ...defaults, ...o });
test('the parts follow the sensors', () => {
  assert.equal(P({ saavs: 0, vwps: 3 }).via, 'direct'); assert.equal(P({ vwps: 3 }).muxes, 0); assert.equal(P({ vwps: 4 }).muxes, 1); assert.equal(P({ vwps: 17 }).muxes, 2);
  assert.equal(P({ vwps: 2, logger: 'cr350' }).via, 'avw200'); assert.equal(P({ vwps: 3, logger: 'cr350' }).muxes, 1); assert.equal(P({ saavs: 1 }).saa, 'SAA232'); assert.equal(P({ saavs: 2 }).saa, 'SAA232-5');
  assert.equal(P({ link: 'both', logger: 'cr310' }).logger, 'cr6'); assert.equal(P({ vwps: 20, logger: 'cr350' }).logger, 'cr6'); assert.equal(P({ vwps: 0 }).model, 'CR350-CELL205');
});
test('every wire lands on its terminal, for every station', () => {
  const near = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])) < .02;
  for (const saavs of [0, 1, 2, 5]) for (const vwps of [0, 1, 2, 3, 4, 9, 16, 17, 32]) for (const link of ['none', 'radio', 'cell', 'both']) for (const logger of ['auto', 'cr6', 'cr350', 'cr310']) for (const via of ['auto', 'avw200']) {
    const p = P({ saavs, vwps, link, logger, via }), c = connections(p), L = layout(p, c), id = JSON.stringify({ saavs, vwps, link, logger, via });
    for (const k of c) { const ends = L.wires.filter(w => !w.jacket && w.a === k.a && w.b === k.b).flatMap(w => [w.path[0], w.path.at(-1)]); for (const t of [k.a, k.b]) assert.ok(L.T[t] ? ends.some(e => near(e, L.T[t])) : /^(SAAV|VWP|Solar|Antenna)/.test(t), `${id} ${k.a} to ${k.b}`); }
    const used = c.map(k => k.b).filter(t => /^logger\.(C|U|COM|SW|G)|^rail/.test(t) && t !== 'logger.U1'); assert.equal(new Set(used).size, used.length, id + ' uses a terminal twice');
  }
});
test('multiplexers are switched on before reading and off after', () => { const t = program(P({ saavs: 0, vwps: 20 })); for (const r of ['U2', 'U11']) assert.ok(t.indexOf(`PortSet(${r},1)`) > 0 && t.indexOf(`PortSet(${r},0)`) > t.indexOf(`PortSet(${r},1)`)); });
test('the code uses the terminals in the wiring list', () => { assert.match(program(P({ saavs: 0, vwps: 2 })), /VibratingWire\(VWP_Raw\(1,1\),VWP_COUNT,U1,/); assert.match(program(P({ saavs: 0, vwps: 2, logger: 'cr310' })), /SW12\(1\)/); assert.match(program(P({ saavs: 0, vwps: 2, logger: 'cr350' })), /SW12\(SW12_1,1\)/); });
const MADE_UP = ["' Measurand", 'Const NUM_SAAS = 1', 'Const SAA1_COM_PORT = 5', ...['USER declared Constants', 'USER declared Variables', 'USER declared Data Tables', 'USER program initializations', 'USER program code to execute in Main Scan Loop'].flatMap(m => ["' " + m, "' >>>>>>>>> START <<<<<<<<<", '', "' >>>>>>>>> END <<<<<<<<<", "' " + m]), "' FileGenerator generated Main Scan Loop", '  Scan(6,hr,0,0)', '    Call GetArrayData()', '  NextScan', 'EndProg'].join('\r\n');
test('station code goes inside the USER blocks and nothing else changes', () => {
  const p = P({ vwps: 5 }), r = merge(MADE_UP, p), b = blocks(p); assert.deepEqual(r.errors, []); assert.deepEqual(r.warnings, []);
  const rest = r.text.split('\r\n').filter(l => !Object.values(b).join('\n').split('\n').includes(l.trimStart()) && !Object.values(b).join('\n').split('\n').includes(l) || !l); assert.deepEqual(rest.filter(l => l && !/^\s*(Scan\(15,Min,0,0\)|SlowSequence)$/.test(l)).join('\n').replace(/\n  NextScan(?=\n  Scan)/, ''), MADE_UP.split('\r\n').filter(Boolean).join('\n'));
});
test('a wrong or edited file is refused or warned about', () => { assert.ok(merge('hello', P({})).errors.length); assert.equal(merge('hello', P({})).text, ''); assert.ok(merge(MADE_UP, P({ saavs: 3 })).warnings.length); assert.ok(merge(MADE_UP, P({ logger: 'cr350' })).warnings.length); });
test('lists are never empty', () => { for (const link of ['none', 'cell', 'radio', 'both']) { assert.ok(shopping(P({ link })).length > 6); assert.ok(settings(P({ link })).length > 2); } });
test('the health scan comes first and the sensors go in the second scan', () => {
  for (const t of [program(P({ saavs: 0, vwps: 2 })), merge(MADE_UP, P({})).text]) assert.ok(t.indexOf('Scan(15,Min,0,0)') > 0 && t.indexOf('SlowSequence') > t.indexOf('CallTable STATION') && t.search(/Scan\(6,hr,0,0\)/i) > t.indexOf('SlowSequence'));
  assert.ok(merge(MADE_UP.replace('EndProg', 'SlowSequence\r\nEndProg'), P({})).errors.length); assert.ok(merge(MADE_UP, P({}), 24).warnings.length);
});
test('each multiplexer has its own file name, or the CR6 compiler refuses the program', () => { const t = program(P({ saavs: 0, vwps: 17 })); assert.match(t, /VWP_File1,60/); assert.match(t, /VWP_File2,60/); assert.match(t, /Dim VWP_File1 As String, VWP_File2 As String/); assert.match(program(P({ saavs: 0, vwps: 5 })), /0\.01,"",60/); });
test('the AVW200 is exempt from encryption, and a missed reading is never stored as the last one', () => { for (const o of [{ vwps: 1 }, { vwps: 2 }, { vwps: 9 }]) { const t = program(P({ saavs: 0, logger: 'cr350', ...o })); assert.match(t, /EncryptExempt\(200,200\)/); assert.ok(t.indexOf('SerialOpen(ComRS232') < t.indexOf('AVW200(VWP_Result') && t.indexOf('SerialClose(ComRS232') > t.lastIndexOf('AVW200(VWP_Result')); assert.match(t, /<> 0 Then\n\s+VWP_Raw\(.+,1\) = NAN/); } });
test('the first day check covers every sensor', () => { const s = JSON.stringify(settings(P({ vwps: 2, logger: 'cr350' }))); for (const k of ['NUM_COM_ERRORS', 'VWP_Result', 'Station_Batt', 'Cell_Signal']) assert.ok(s.includes(k)); });
