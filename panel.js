// Panel layout, and tidy wiring for the kit. Uses the shapes in station.js.
import { THREE, mats, Line } from './station.js';
import { smooth } from './smooth.js';
import { wires } from './wiring.js';

// Where each part sits in the box
export const place = { cr6: [-1.02, 2.1], cr310: [-1.02, 2.1], saa232: [-1.85, 0], avw200: [-1.15, -.4], radio: [.55, 1.85], cell205: [1.3, 1.89], charger: [1.55, .1], fuses: [.15, -.35], battery: [.85, -1.98] };

const any = () => true;
const RAD = 8;
export function buildPanel() {
  const g = new THREE.Group(), box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
  const cache = {}, lines = wires.map(({ path, r, color, need }) => { const pts = smooth(path, r > .03 ? .17 : .12), seg = pts.length - 1, m = new THREE.Mesh(new THREE.TubeGeometry(new Line(pts), seg, r, RAD), cache[color] ??= new THREE.MeshStandardMaterial({ color, roughness: .5 })); m.castShadow = r > .025; m.receiveShadow = true; g.add(m); return { m, seg, need: q => need === 'logger' || q.p[need], on: 0 }; });
  // Plugs
  const extras = [[box(.24, .13, .14, mats.black, .57, 1.49, .46), q => q.p.radio], [box(.17, .32, .14, mats.black, 1.34, 1.49, 1.02), q => q.p.cell205]]; extras.forEach(([m]) => g.add(m));
  // Cable ties hold each bundle
  const tie = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: .5 }), ties = []; const addTie = (x, y, z, w, d, need) => { const t = box(w, .032, d, tie, x, y, z); g.add(t); ties.push({ t, need }); };
  [-2.3, -1.3].forEach(y => addTie(2.13, y, .7, .22, .1, any)); [.75, 2.1].forEach(y => addTie(2.18, y, .66, .12, .08, any)); addTie(-1.53, -2.1, .9, .1, .08, q => q.p.avw200); addTie(-1.85, -1.9, .9, .1, .1, q => q.p.saa232);
  // q is the plan, t runs 0 to 1 as the page wires the panel, k eases a change of plan
  return { group: g, update(q, t, k) { let moving = false; for (const w of lines) { const goal = w.need(q) ? 1 : 0; if (w.on !== goal) { w.on += (goal - w.on) * k; if (Math.abs(goal - w.on) < .01) w.on = goal; moving = true; } const v = Math.min(w.on, t); w.m.visible = v > .01; w.m.geometry.setDrawRange(0, v >= 1 ? Infinity : Math.floor(w.seg * v) * RAD * 6); } for (const { t: m, need } of ties) m.visible = t > .97 && !!need(q); for (const [m, need] of extras) m.visible = t > .05 && !!need(q); return moving; } };
}
