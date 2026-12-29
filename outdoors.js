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
// Both antennas are drawn with the pole centre at 0,0,0 and give back where the cable plugs in
const clamp = (y, x) => [slab(Math.abs(x) + .5, .3, .16, mats.steel, x / 2, y, .36), slab(Math.abs(x) + .5, .3, .16, mats.steel, x / 2, y, -.36)];
// Omni: a white fibreglass tube with a round tip, in a metal sleeve clamped beside the pole
function omni(h, side = 1) {
  const g = new THREE.Group(), x = .62 * side, tip = new THREE.SphereGeometry(.2, 20, 12); tip.translate(x, h + .1, 0);
  g.add(rod(.27, 1.7, mats.galv, x, -.75, 0), rod(.2, h, mats.white, x, h / 2 + .1, 0), M(tip, mats.white), rod(.1, .3, mats.brass, x, -1.7, 0), ...clamp(-.35, x), ...clamp(-1.2, x)); return { g, feed: [x, -1.85, 0] };
}
// Yagi: a boom clamped across the front of the pole. Long rod at the back, a loop where the cable plugs in, shorter rods in front
function yagi(n, l) {
  const g = new THREE.Group(), s = new THREE.Group(), z = .52, step = (l - 2.1) / (n - 2);
  s.add(rod(.13, l + .7, mats.galv, (l - .7) / 2, 0, 0, 'x'), rod(.075, 1.75, mats.galv, .9, 0, 0));
  for (const q of [1, -1]) { const end = new THREE.TorusGeometry(.15, .065, 8, 16, Math.PI); if (q < 0) end.rotateZ(Math.PI); end.translate(1.6, .62 * q, 0); s.add(M(end, mats.galv), rod(.065, 1.24, mats.galv, 1.6 + .15 * q, 0, 0)); }
  s.add(slab(.42, .42, .42, mats.rubber, 1.6, 0, 0));
  for (let i = 0; i < n - 2; i++) s.add(rod(.075, 1.42 - i * .05, mats.galv, 1.6 + (i + 1) * step - .1, 0, 0)); s.position.z = z; s.rotation.y = -.3;
  g.add(s, slab(.95, .85, .14, mats.steel, 0, 0, .37), slab(.95, .14, .16, mats.steel, 0, .28, -.36), slab(.95, .14, .16, mats.steel, 0, -.28, -.36)); return { g, feed: [1.53, -.2, z + .47] };
}
export function buildOutside(p, c) {
  const g = new THREE.Group(), tag = (o, part) => { o.traverse(x => x.userData.part = part); g.add(o); return o; }, mout = p.cell && c.mant !== 'in', w = p.pw.w, [pw, ph] = PANEL[w];
  const py = 5.6 + ph * .42, top = py + ph * .42 + (mout && p.radio && c.mant === 'yagi' ? 4.8 : 3); g.add(rod(.3, top - GROUND, mats.galv, 0, (top + GROUND) / 2, -.7)); g.add(slab(2.6, .4, .5, mats.steel, 0, 2.2, -.35), slab(2.6, .4, .5, mats.steel, 0, -2.2, -.35));
  for (let i = 0; i < p.pw.sn; i++) { const s = panel(w); s.position.set((i - (p.pw.sn - 1) / 2) * (pw + .5), py, 2.1); tag(s, 'panel'); } g.add(slab(.4, .4, 2.6, mats.steel, 0, py, .6));
  // The radio antenna goes at the top. A modem antenna is out here only if the user picked that, and sits lower or on the other side if there is a radio
  const leads = [], put = (o, y, part) => { o.g.position.set(0, y, -.7); tag(o.g, part); const [x, fy, z] = o.feed, f = [x, y + fy, z - .7]; leads.push(y - 2.6); g.add(tube([f, [f[0], f[1] - .35, f[2]], [(f[0] + .36) / 2, y - 2.1, Math.min(f[2], -.1) - .5], [.36, y - 2.6, -1.05], [.36, y - 3.2, -1]], .075)); };
  if (p.radio) put(c.ant === 'yagi' ? yagi(7, 7) : omni(5.6), top - .55, 'antR');
  if (mout) c.mant === 'yagi' ? put(yagi(8, 6), top - (p.radio ? 2.8 : .55), 'antC') : put(omni(p.radio ? 1.6 : 3, p.radio ? -1 : 1), top - .55, 'antC');
  // Ground and casings, with the real stick-up
  soil ??= new THREE.MeshStandardMaterial({ color: 0xd9a90e, roughness: 1 }); const floor = M(new THREE.CylinderGeometry(ground(p), ground(p), .3, 64), soil); floor.position.y = GROUND - .15; floor.castShadow = false; g.add(floor);
  for (let i = 0; i < p.saavs; i++) { const h = Math.max(1, (p.holes?.[i] ?? c).stick * 10), k = buildCasing(h), x = -7 - i * 2.4; k.position.set(x, GROUND, 3 - i * .4); tag(k, 'casing'); g.add(tube([[x + .5, GROUND + h - .4, 3 - i * .4], [x + 1.6, GROUND + h * .4, 2.6], [x + 2.6, GROUND + .15, 2.2], [-4, GROUND + .15, 1.9], [-2.4, GROUND + .15, 1.4], [-1.2, GROUND + .15, .9], [-.7, GROUND + 1.4, .1], [-.5, -8, -.1], [-1.7, -4.6, .5], [-1.85, -3.4, .75]], .13)); }
  g.add(tube([[2.18, -3.4, .75], [2.1, -4.3, .5], [.7, -5, -.5], [.36, -3, -1], [.36, 4, -1], [.36, leads.length ? Math.max(...leads) - .3 : py, -1]], .12)); return g;
}
export const OUT = { wide: p => ground(p || { saavs: 1 }) * 2, top: p => { const h = (PANEL[p.pw.w] || PANEL[50])[1]; return 5.6 + h * .84 + 3 + 11; }, bottom: GROUND - 6 };
