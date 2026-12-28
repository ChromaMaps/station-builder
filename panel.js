// Panel layout, and tidy wiring for the kit. Uses the shapes in station.js.
import { THREE, mats } from './station.js';
import { wires } from './wiring.js';

// Where each part sits in the box
export const place = { cr6: [-1.02, 2.1], cr310: [-1.02, 2.1], charger: [1.72, 2.03], saa232: [-1.85, 0], avw200: [-1.15, -.4], radio: [.6, .4], cell205: [1.42, .24], fuses: [.35, -.6], battery: [.85, -1.98] };

const any = () => true;
// A route made of straight runs with small round corners
function route(pts, rad = .05) {
  const P = pts.map(p => new THREE.Vector3(...p)), path = new THREE.CurvePath(); let a = P[0].clone();
  for (let i = 1; i < P.length; i++) {
    if (i === P.length - 1) { path.add(new THREE.LineCurve3(a, P[i])); break; }
    const u = P[i - 1].clone().sub(P[i]), v = P[i + 1].clone().sub(P[i]), k = Math.min(rad, u.length() * .48, v.length() * .48), s = P[i].clone().addScaledVector(u.normalize(), k), e = P[i].clone().addScaledVector(v.normalize(), k);
    path.add(new THREE.LineCurve3(a, s)); path.add(new THREE.QuadraticBezierCurve3(s, P[i], e)); a = e;
  }
  return path;
}
const SEG = 140, RAD = 8;
export function buildPanel() {
  const g = new THREE.Group(), box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
  const cache = {}, lines = wires.map(({ path, r, color, need }) => { const m = new THREE.Mesh(new THREE.TubeGeometry(route(path), SEG, r, RAD), cache[color] ??= new THREE.MeshStandardMaterial({ color, roughness: .5 })); m.castShadow = m.receiveShadow = true; g.add(m); return { m, need: q => need === 'logger' || q.p[need], on: 0 }; });
  // Plugs, surge protector and earth stud
  const cyl = (r, h, m, x, y, z, front) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), m); if (front) c.rotation.x = Math.PI / 2; c.position.set(x, y, z); c.castShadow = true; g.add(c); return c; };
  const extras = [[box(.24, .13, .14, mats.black, .62, .04, .46), q => q.p.radio], [box(.17, .32, .14, mats.black, 1.46, -.16, 1.02), q => q.p.cell205], [cyl(.05, .26, mats.steel, 2.065, .55, .11), q => q.p.radio]]; extras.forEach(([m]) => g.add(m)); cyl(.07, .1, mats.brass, -.7, -2.6, .06, true);
  // Cable ties hold each bundle
  const tie = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: .5 }), ties = []; const addTie = (x, y, z, w, d, need) => { const t = box(w, .032, d, tie, x, y, z); g.add(t); ties.push({ t, need }); };
  [-2.2, -1.2, -.3].forEach(y => addTie(2.12, y, .14, .3, .16, any)); [.75, .2].forEach(y => addTie(1.093, y, .18, .19, .09, q => q.p.cell205)); addTie(-2.08, .72, 1.0, .17, .05, q => q.p.saa232); [-2.1, -.95].forEach((y, i) => addTie(-1.53, y, i ? 1.06 : .75, .17, .08, q => q.p.avw200)); addTie(-1.85, -1.75, .75, .1, .1, q => q.p.saa232);
  const strap = x => { const t = box(.03, .27, .12, tie, x, 1.155, .19); g.add(t); ties.push({ t, need: any }); }; [.3, 1.5].forEach(strap);
  // q is the plan, t runs 0 to 1 as the page wires the panel, k eases a change of plan
  return { group: g, update(q, t, k) { let moving = false; for (const w of lines) { const goal = w.need(q) ? 1 : 0; if (w.on !== goal) { w.on += (goal - w.on) * k; if (Math.abs(goal - w.on) < .01) w.on = goal; moving = true; } const v = Math.min(w.on, t); w.m.visible = v > .01; w.m.geometry.setDrawRange(0, v >= 1 ? Infinity : Math.floor(SEG * v) * RAD * 6); } for (const { t: m, need } of ties) m.visible = t > .97 && !!need(q); for (const [m, need] of extras) m.visible = t > .05 && !!need(q); return moving; } };
}
