// The outside of the station: pole, solar panel, antennas and the borehole casings. Units: 1 = 10 cm. The box is at 0,0,0.
import { THREE, mats, canvasTex, buildCasing } from './station.js';
const GROUND = -15, PANEL = { 50: [6.7, 5.4], 100: [10, 6.7], 200: [13.2, 8.6] }; // width and height, long side level
const M = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const rod = (r, h, m, x, y, z, axis = 'y') => { const g = new THREE.CylinderGeometry(r, r, h, 16); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return M(g, m); };
const slab = (w, h, d, m, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return M(g, m); };
const tube = (pts, r) => M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), 48, r, 8), mats.rubber);
const ground = p => 10.5 + p.saavs * 2.4;
let cells, soil;
function panel(w) {
  const [a, b] = PANEL[w], g = new THREE.Group(), ny = 4, nx = Math.round(a / b * 6);
  cells = canvasTex(768, 512, (q, W, H) => { q.fillStyle = '#cfd6da'; q.fillRect(0, 0, W, H); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { q.fillStyle = (i + j) % 2 ? '#17325a' : '#1a3761'; q.fillRect(i * W / nx + 3, j * H / ny + 3, W / nx - 6, H / ny - 6); } });
  g.add(slab(a, b, .3, mats.steel, 0, 0, 0)); const face = M(new THREE.PlaneGeometry(a - .3, b - .3), new THREE.MeshStandardMaterial({ map: cells, roughness: .25, metalness: .2 })); face.position.z = .16; g.add(face); g.rotation.x = -Math.PI / 6; return g; // 60 degrees from flat
}
// An outdoor omni is one white stick. A Yagi is a boom with rods, pointing one way
const omni = h => { const g = new THREE.Group(); g.add(rod(.12, h, mats.white, 0, h / 2 + .3, 0), rod(.2, .7, mats.steel, 0, .1, 0)); return g; };
const yagi = (n, l, up) => { const g = new THREE.Group(), s = new THREE.Group(); s.add(rod(.1, l, mats.steel, l / 2, 0, 0, 'x')); for (let i = 0; i < n; i++) s.add(rod(.06, up - i * .07, mats.steel, .3 + i * (l - .6) / (n - 1), 0, 0)); s.rotation.y = -.45; g.add(s); return g; };
export function buildOutside(p, c) {
  const g = new THREE.Group(), tag = (o, part) => { o.traverse(x => x.userData.part = part); g.add(o); return o; }, mout = p.cell && c.mant !== 'in', w = p.pw.w, [pw, ph] = PANEL[w];
  const py = 5.6 + ph * .42, top = py + ph * .42 + 3; g.add(rod(.3, top - GROUND, mats.galv, 0, (top + GROUND) / 2, -.7)); g.add(slab(2.6, .4, .5, mats.steel, 0, 2.2, -.35), slab(2.6, .4, .5, mats.steel, 0, -2.2, -.35));
  for (let i = 0; i < p.pw.sn; i++) { const s = panel(w); s.position.set((i - (p.pw.sn - 1) / 2) * (pw + .5), py, 2.1); tag(s, 'panel'); } g.add(slab(.4, .4, 2.6, mats.steel, 0, py, .6));
  const arm = (x, y, o, part) => { g.add(slab(Math.abs(x) + .3, .25, .25, mats.steel, x / 2, y, -.7)); o.position.set(x, y, -.7); tag(o, part); }, dir = c.ant === 'yagi';
  // The radio antenna goes on top. A modem antenna is out here only if the user picked that, and sits lower if there is a radio
  const up = (o, part) => { o.position.set(0, top, -.7); tag(o, part); };
  if (p.radio) dir ? arm(.9, top - .6, yagi(8, 10, 1.7), 'antR') : up(omni(6.4), 'antR');
  if (mout && c.mant === 'yagi') arm(.9, top - (p.radio ? 1.9 : .6), yagi(9, 7, 1.7), 'antC');
  else if (mout && !p.radio) up(omni(3.2), 'antC'); else if (mout) { const s = new THREE.Group(); s.add(rod(.3, .7, mats.white, 0, .45, 0)); arm(-1.3, top - 1.2, s, 'antC'); }
  // Ground and casings, with the real stick-up
  soil ??= new THREE.MeshStandardMaterial({ color: 0xd9a90e, roughness: 1 }); const floor = M(new THREE.CylinderGeometry(ground(p), ground(p), .3, 64), soil); floor.position.y = GROUND - .15; floor.castShadow = false; g.add(floor);
  for (let i = 0; i < p.saavs; i++) { const h = Math.max(1, c.stick * 10), k = buildCasing(h), x = -7 - i * 2.4; k.position.set(x, GROUND, 3 - i * .4); tag(k, 'casing'); g.add(tube([[x + .5, GROUND + h - .4, 3 - i * .4], [x + 1.6, GROUND + h * .4, 2.6], [x + 2.6, GROUND + .15, 2.2], [-4, GROUND + .15, 1.9], [-2.4, GROUND + .15, 1.4], [-1.2, GROUND + .15, .9], [-.7, GROUND + 1.4, .1], [-.5, -8, -.1], [-1.7, -4.6, .5], [-1.85, -3.4, .75]], .13)); }
  g.add(tube([[2.18, -3.4, .75], [2.1, -4.3, .5], [.7, -5, -.5], [.36, -3, -1], [.36, 4, -1], [.3, top - 2, -1]], .12)); return g;
}
export const OUT = { wide: p => ground(p || { saavs: 1 }) * 2, top: p => { const h = PANEL[p.pw.w][1]; return 5.6 + h * .84 + 3 + 11; }, bottom: GROUND - 2.6 };
