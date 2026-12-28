// Panel layout, and tidy wiring for the kit. Uses the shapes in station.js.
import { THREE, mats } from './station.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Where each part sits in the box
export const place = { cr6: [-1.02, 2.1], cr310: [-1.02, 2.1], charger: [1.72, 1.97], saa232: [-1.85, 0], avw200: [-1.15, -.4], radio: [.6, .4], cell205: [1.42, .24], fuses: [.35, -.6], battery: [.85, -1.98] };

// A route made of straight runs with small round corners
function route(pts, rad = .07) {
  const P = pts.map(p => new THREE.Vector3(...p)), path = new THREE.CurvePath(); let a = P[0].clone();
  for (let i = 1; i < P.length; i++) {
    if (i === P.length - 1) { path.add(new THREE.LineCurve3(a, P[i])); break; }
    const u = P[i - 1].clone().sub(P[i]), v = P[i + 1].clone().sub(P[i]), k = Math.min(rad, u.length() * .48, v.length() * .48), s = P[i].clone().addScaledVector(u.normalize(), k), e = P[i].clone().addScaledVector(v.normalize(), k);
    path.add(new THREE.LineCurve3(a, s)); path.add(new THREE.QuadraticBezierCurve3(s, P[i], e)); a = e;
  }
  return path;
}
const R = 0xc5221f, K = 0x1b1c1e, G = 0x2b8f4c, W = 0xf1f1ec, B = 0x2b62b5, Y = 0xe5bd2b, C = 0xe9e2cf, Rd = 0xb8262a, Gy = 0x767d82;
const any = () => 1, saa = q => q.p.saa232, vwp = q => q.p.avw200, cel = q => q.p.cell205, rad = q => q.p.radio;
const drop = (x, y = 1.64, z = .62) => [[x, y, z], [x, 1.4, z], [x, 1.4, .25], [x, 1.13, .25]];
const THIN = .56, list = [];
// Logger terminals straight down into the duct
[[W, saa], [G, saa], [R, any], [K, any]].forEach(([c, n], i) => list.push([c, .024, n, drop(-1.9 + i * .108 + (i > 1 ? .22 : 0))]));
list.push([C, .05, vwp, drop(-.6, 1.56, .6)], [K, .05, q => q.p.cell205 || q.p.radio, drop(-.16, 1.58, .56)], [K, .042, q => q.built, [[.06, 1.75, .25], [.24, 1.75, .25], [.24, 1.15, .25]]]);
// Charge controller, down its right side
[R, K, R, K].forEach((c, i) => { const y = 1.99 + (i - 1.5) * .19, x = 2.2 - i * .045; list.push([c, .026, any, [[1.95, y, .56], [x, y, .56], [x, 1.42, .56], [x, 1.42, .25], [x, 1.13, .25]]]); });
// SAA232: four wires up to the duct, SAAV cable in from below
[W, G, R, K].forEach((c, i) => { const y = .336 - i * .088, x = -2.02 - i * .042; list.push([c, .022, saa, [[-1.84, y, 1.0], [x, y, 1.0], [x, .86, 1.0], [x, .86, .25], [x, 1.12, .25]]]); });
list.push([K, .062, saa, [[-1.85, -3.2, .75], [-1.85, -1.05, .75], [-1.85, -1.05, 1.08], [-1.85, -.74, 1.08]]]); [W, G, B, R, K].forEach((c, i) => list.push([c, .02, saa, [[-1.85 + (i - 2) * .034, -.76, 1.08], [-1.85 + (i - 2) * .034, -.536 + i * .088, 1.08], [-1.83 + (i - 2) * .01, -.536 + i * .088, .99]]]));
// AVW200: two red VWP cables up the gap, four cores each, RS-232 and power into the side duct
[[-1.45, -1.575, .02, .46], [-1.05, -1.48, -.42, .04]].forEach(([g, x, end, top], j) => { list.push([Rd, .044, vwp, [[g, -3.2, .75], [g, -2.62 + j * .16, .75], [x, -2.62 + j * .16, .75], [x, -1.6, .75], [x, -1.6, 1.06], [x, end, 1.06]]]); [R, K, W, G].forEach((c, i) => { const y = top - i * .083, dx = (1.5 - i) * .02; list.push([c, .017, vwp, [[x + dx, end - .02, 1.07], [x + dx, y, 1.07], [-1.24, y, 1.1]]]); }); });
list.push([C, .05, vwp, [[-1.21, -.9, 1.1], [-1.21, -.9, 1.24], [-.8, -.9, 1.24], [-.8, -.9, .25], [-.55, -.9, .25]]]); [[R, -1.16, -.8], [K, -1.24, -.76]].forEach(([c, y, x]) => list.push([c, .024, vwp, [[-1.2, y, 1.08], [x, y, 1.08], [x, y, .25], [-.55, y, .25]]]));
// CELL205 and radio
list.push([K, .05, cel, [[1.46, -.16, 1.0], [1.46, -.16, 1.14], [1.08, -.16, 1.14], [1.08, -.16, .25], [1.08, 1.12, .25]]], [K, .036, cel, [[1.52, .94, .5], [1.52, 1.0, .5], [1.52, 1.0, .25], [1.52, 1.12, .25]]], [R, .022, cel, [[1.7, .7, .3], [1.76, .7, .3], [1.76, 1.05, .3]]]);
list.push([K, .05, rad, [[.6, .04, .4], [.6, .04, .58], [.24, .04, .58], [.24, .04, .25], [.24, 1.12, .25]]], [K, .036, rad, [[.6, .98, .16], [.6, 1.1, .16]]], [R, .022, rad, [[.8, .5, .16], [.92, .5, .16], [.92, 1.05, .16]]]);
// Fuses and battery
list.push([R, .034, any, [[.15, -.35, .52], [.15, -.14, .52], [-.28, -.14, .52], [-.28, -.14, .25], [-.55, -.14, .25]]], [R, .045, any, [[1.54, -1.04, 1.05], [.415, -1.04, 1.05], [.415, -1.04, .55], [.415, -.9, .55]]], [K, .045, any, [[-.06, -1.04, 1.05], [-.28, -1.04, 1.05], [-.28, -1.04, .25], [-.55, -1.04, .25]]]);
// Solar and antenna leads, up the right side in one bundle
[[any, 0], [cel, 1], [q => q.built || q.p.radio, 2]].forEach(([n, i]) => { const x = 2.03 + i * .085, g = 2.08 + i * .04; list.push([i ? K : Gy, .036, n, [[g, -3.2, .75], [g, -2.7, .75], [x, -2.7, .22], [x, 1.05, .22]]]); });

const SEG = 72, RAD = 8;
export function buildPanel() {
  const g = new THREE.Group(), box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
  const ductMat = new THREE.MeshStandardMaterial({ color: 0xd9dddd, roughness: .6 }), lid = new THREE.MeshStandardMaterial({ color: 0xe6e9e8, roughness: .55 }), slot = new THREE.MeshStandardMaterial({ color: 0xaab1b3, roughness: .8 });
  const duct = (x, y, len, vert) => { const d = new THREE.Group(), n = Math.floor(len / .13), s = []; d.add(box(len, .17, .4, ductMat, 0, 0, .23), box(len + .01, .185, .05, lid, 0, 0, .45)); for (let i = 0; i < n; i++) for (const e of [-1, 1]) s.push(new THREE.BoxGeometry(.03, .01, .3).translate((i - (n - 1) / 2) * .13, e * .086, .25)); const m = new THREE.Mesh(mergeGeometries(s), slot); d.add(m); d.position.set(x, y, 0); if (vert) d.rotation.z = Math.PI / 2; g.add(d); };
  duct(.03, 1.13, 4.5); duct(-.55, -.37, 2.88, true);
  const cache = {}, wires = list.map(([c, r, need, pts]) => { const m = new THREE.Mesh(new THREE.TubeGeometry(route(pts), SEG, r * THIN, RAD), cache[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: .5 })); m.castShadow = m.receiveShadow = true; g.add(m); return { m, need, on: 0 }; });
  // Cable ties hold each bundle
  const tie = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: .5 }), ties = []; const addTie = (x, y, z, w, d, need) => { const t = box(w, .032, d, tie, x, y, z); g.add(t); ties.push({ t, need }); };
  [-2.2, -1.1, 0].forEach(y => addTie(2.115, y, .22, .23, .06, any)); [-2.0, -.85].forEach((y, i) => addTie(-1.528, y, i ? 1.06 : .75, .16, .07, vwp)); addTie(-1.85, -1.75, .75, .09, .09, saa);
  // q is the plan, t runs 0 to 1 as the page wires the panel, k eases a change of plan
  return { group: g, update(q, t, k) { let moving = false; for (const w of wires) { const goal = w.need(q) ? 1 : 0; if (w.on !== goal) { w.on += (goal - w.on) * k; if (Math.abs(goal - w.on) < .01) w.on = goal; moving = true; } const v = Math.min(w.on, t); w.m.visible = v > .01; w.m.geometry.setDrawRange(0, v >= 1 ? Infinity : Math.floor(SEG * v) * RAD * 6); } for (const { t: m, need } of ties) m.visible = t > .97 && !!need(q); return moving; } };
}
