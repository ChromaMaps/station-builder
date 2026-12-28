import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, defaults, shopping } from '../design.js';
import { power } from '../power.js';
const P = o => { const c = { ...defaults, ...o }; return power(plan(c), c); };
test('a SAAV station with no modem gets what Measurand recommends', () => { const w = P({ link: 'none', vwps: 0 }); assert.equal(w.battery, '35 Ah'); assert.equal(w.panel, '50 W'); });
test('the size always covers the need', () => { for (const saavs of [0, 1, 5]) for (const vwps of [0, 2, 32]) for (const link of ['none', 'cell', 'radio', 'both']) for (const every of [1, 24]) for (const place of ['mcmurray', 'edmonton', 'calgary']) { const w = P({ saavs, vwps, link, every, place }); assert.ok(w.bn * w.ah >= w.needAh && w.sn * w.w >= w.needW && w.dark >= 18, JSON.stringify(w)); } });
test('more load and less sun never give a smaller size', () => { assert.ok(P({ link: 'cell' }).needAh > P({ link: 'none' }).needAh); assert.ok(P({ every: 1 }).mA > P({ every: 24 }).mA); assert.ok(P({ place: 'mcmurray' }).needW > P({ place: 'calgary' }).needW); });
test('the sizes reach the parts list', () => { const c = { ...defaults }, p = plan(c); p.pw = power(p, c); const t = shopping(p).map(q => q.name).join('|'); assert.match(t, /battery, 55 Ah/); assert.match(t, /panel, 50 W/); });
test('antenna and panel choices reach the parts list and the power check', () => {
  const list = o => { const c = { ...defaults, ...o }, p = plan(c); p.ant = c.ant; p.mant = c.mant; p.pw = power(p, c); return [shopping(p).map(q => q.name).join('|'), p]; };
  const [omni] = list({ link: 'radio' }), [yagi] = list({ link: 'radio', ant: 'yagi' }), [both] = list({ link: 'both', ant: 'yagi', mant: 'omni' }), [inside] = list({}), [, small] = list({ panel: '50', link: 'both', saavs: 5, vwps: 32 });
  assert.match(omni, /omni \(14221\)/); assert.match(yagi, /Yagi \(14201\)/); assert.match(both, /Yagi \(14201\)/); assert.match(both, /omni \(32262\)/); assert.match(inside, /inside the box/); assert.doesNotMatch(inside, /COAXSMA/);
  assert.equal(small.pw.small, true); assert.equal(list({})[1].pw.small, false);
});
