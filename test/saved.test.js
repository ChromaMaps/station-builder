import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack, fileName, fieldSheet } from '../saved.js';
import { plan, connections, defaults, shopping, settings } from '../design.js';
import { power } from '../power.js';
const OPT = { link: [['cell'], ['radio'], ['both'], ['none']], logger: [['auto'], ['cr6'], ['cr350'], ['cr310']], via: [['auto'], ['avw200']], every: [[1], [6], [12], [24]], place: [['mcmurray'], ['edmonton'], ['calgary']] };
const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
test('a saved station opens the same', () => { const c = { ...defaults, name: 'Made up 1', saavs: 2, vwps: 3, every: 12, depth: 40.5, stick: .8, serials: '700001\n700002' }; assert.deepEqual(unpack(pack(c), OPT), c); });
test('a wrong or damaged file is refused or made safe', () => { assert.equal(unpack('hello', OPT), null); assert.equal(unpack('{"a":1}', OPT), null); const o = unpack(JSON.stringify({ app: 'StationPartPicker', choices: { saavs: 99, vwps: -4, link: 'x', every: 7, logger: 5, depth: 1e9, stick: null } }), OPT); assert.deepEqual(o, { ...defaults, saavs: 5, vwps: 0, depth: 200 }); });
test('file names are safe', () => { assert.equal(fileName('A/B: 1*'), 'AB 1'); assert.equal(fileName(''), 'station'); });
test('the field sheet has every wire and cannot be broken by a name', () => { const c = { ...defaults, name: '<img src=x>' }, p = plan(c); p.name = c.name; p.segs = 59; const conns = connections(p), h = fieldSheet({ shopping, settings, p, c, conns, pw: power(p, c), picture: '', nice: t => t, esc }); assert.ok(!h.includes('<img src=x>')); for (const w of conns) assert.ok(h.includes(esc(w.a))); assert.match(h, /First day check/); assert.ok(!/undefined|NaN/.test(h)); });
test('the zip opens and holds the same program', async () => {
  const { zip } = await import('../saved.js'), { execFileSync } = await import('node:child_process'), fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spp-')), f = path.join(dir, 'a.zip'), text = "'Test 60° program\r\nBeginProg\r\nEndProg\r\n"; fs.writeFileSync(f, zip('TEST-01.CR6', text));
  assert.equal(execFileSync('python3', ['-c', 'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;sys.stdout.buffer.write(z.namelist()[0].encode()+b"|"+z.read(z.namelist()[0]))', f]).toString(), 'TEST-01.CR6|' + text);
});
