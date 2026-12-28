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
    const used = c.map(k => k.b).filter(t => /^logger\.(C|U|COM|SW)/.test(t) && t !== 'logger.U1'); assert.equal(new Set(used).size, used.length, id + ' uses a terminal twice');
  }
});
test('multiplexers are switched on before reading and off after', () => { const t = program(P({ saavs: 0, vwps: 20 })); for (const r of ['U2', 'U11']) assert.ok(t.indexOf(`PortSet(${r},1)`) > 0 && t.indexOf(`PortSet(${r},0)`) > t.indexOf(`PortSet(${r},1)`)); });
test('the code uses the terminals in the wiring list', () => { assert.match(program(P({ saavs: 0, vwps: 2 })), /VibratingWire\(VWP_Raw\(1,1\),VWP_COUNT,U1,/); assert.match(program(P({ saavs: 0, vwps: 2, logger: 'cr310' })), /SW12\(1\)/); assert.match(program(P({ saavs: 0, vwps: 2, logger: 'cr350' })), /SW12\(SW12_1,1\)/); });
const MADE_UP = ["' Measurand", 'Const NUM_SAAS = 1', 'Const SAA1_COM_PORT = 5', ...['USER declared Constants', 'USER declared Variables', 'USER declared Data Tables', 'USER program initializations', 'USER program code to execute in Main Scan Loop'].flatMap(m => ["' " + m, "' >>>>>>>>> START <<<<<<<<<", '', "' >>>>>>>>> END <<<<<<<<<", "' " + m])].join('\r\n');
test('station code goes inside the USER blocks and nothing else changes', () => {
  const p = P({ vwps: 5 }), r = merge(MADE_UP, p), b = blocks(p); assert.deepEqual(r.errors, []); assert.deepEqual(r.warnings, []);
  const rest = r.text.split('\r\n').filter(l => !Object.values(b).join('\n').split('\n').includes(l) || !l); assert.deepEqual(rest.filter(Boolean), MADE_UP.split('\r\n').filter(Boolean));
});
test('a wrong or edited file is refused or warned about', () => { assert.ok(merge('hello', P({})).errors.length); assert.equal(merge('hello', P({})).text, ''); assert.ok(merge(MADE_UP, P({ saavs: 3 })).warnings.length); assert.ok(merge(MADE_UP, P({ logger: 'cr350' })).warnings.length); });
test('lists are never empty', () => { for (const link of ['none', 'cell', 'radio', 'both']) { assert.ok(shopping(P({ link })).length > 6); assert.ok(settings(P({ link })).length > 2); } });
