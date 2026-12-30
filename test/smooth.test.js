import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, connections, defaults } from '../design.js';
import { layout } from '../layout.js';
import { wires } from '../wiring.js';
import { smooth } from '../smooth.js';
const all = () => { const out = wires.map(w => w.path); for (const saavs of [0, 1, 3, 5]) for (const vwps of [0, 2, 5, 32]) for (const logger of ['auto', 'cr350', 'cr310']) { const p = plan({ ...defaults, saavs, vwps, logger, link: 'both' }); out.push(...layout(p, connections(p)).wires.map(w => w.path)); const q = plan({ ...defaults, saavs, vwps, logger }); out.push(...layout(q, connections(q)).wires.map(w => w.path)); } return out; };
test('a smooth wire starts and ends where it should', () => { for (const p of all()) { const s = smooth(p); for (const [a, b] of [[s[0], p[0]], [s.at(-1), p.at(-1)]]) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < .02, JSON.stringify(p)); assert.ok(s.flat().every(Number.isFinite)); } });
test('no wire steps straight back towards the panel', () => { for (const p of all()) { const s = smooth(p); for (let i = 1; i < s.length; i++) { const d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]), z = Math.abs(s[i][2] - s[i - 1][2]); assert.ok(z < .02 || z < d * 3.2, `${z} in ${d} ${JSON.stringify(p)}`); } } });
