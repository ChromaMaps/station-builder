// Shared 3D logger station. 1 unit = 10 cm. Enclosure front faces +z, backplate sits at z = 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const std = (color, roughness = .6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const mats = {
  shell: std(0xd9dcd9, .55), plate: std(0xf4f4f1, .5), black: std(0x1d1f21, .5), dark: std(0x2c2f32, .6), rubber: std(0x141516, .9),
  green: std(0x2f9e54, .5), orange: std(0xf07a1c, .5), steel: std(0xb9bfc3, .32, .85), galv: std(0xa4abae, .48, .65), brass: std(0xc79a3d, .35, .8),
  blue: std(0x215a86, .45), blueTop: std(0x18425f, .5), white: std(0xf6f6f3, .6), cloth: std(0xe9e8e1, .95), red: std(0xb5261f, .55),
  grey: std(0x8e9599, .6), slot: std(0x0b0c0d, .9), led: std(0x46e07a, .4, 0, { emissive: 0x2bd566, emissiveIntensity: 1.6 }), yellow: std(0xe7b91c, .5), cream: std(0xe6dfcb, .55), tan: std(0xc9b58c, .6), block: std(0xb4babc, .55), ledRed: std(0xd8322a, .4, 0, { emissive: 0xc01810, emissiveIntensity: .8 }), casing: std(0xa3281f, .65)
};

export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}
export function box(w, h, d, mat, x, y, z, r = .05) {
  const m = mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z);
  m.userData.edge = new THREE.BoxGeometry(w, h, d); return m;
}
export function cyl(r, h, mat, x, y, z, axis = 'y', seg = 24) {
  const g = new THREE.CylinderGeometry(r, r, h, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2);
  return mesh(g, mat, x, y, z);
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function decal(w, h, draw, x, y, z, res = 220, bg = null) {
  const t = canvasTex(Math.round(w * res), Math.round(h * res), (g, W, H) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } draw(g, W, H); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: !bg, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(x, y, z); m.receiveShadow = true; m.userData.noEdge = true; return m;
}
export const words = (lines, color, align = 'left') => (g, W, H) => {
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  // Text that would run off the part is made smaller until it fits
  lines.forEach(([t, size, y, x = align === 'center' ? .5 : .02]) => { const f = s => g.font = `600 ${s}px Arial, sans-serif`; f(size * H); const room = align === 'center' ? W * .86 : W * .98 - x * W, wide = g.measureText(t).width; if (wide > room) f(size * H * room / wide); g.fillText(t, x * W, y * H); });
};
// A row of screw terminals along x (or y). Three merged meshes, so it stays cheap.
export function terminals(n, pitch, mat, { depth = .22, height = .26, vertical = false } = {}) {
  const g = new THREE.Group(), a = [], b = [], c = [];
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * pitch, put = (geo, x, y, z) => geo.translate(vertical ? y : x, vertical ? x : y, z);
    a.push(put(vertical ? new THREE.BoxGeometry(height, pitch * .92, depth) : new THREE.BoxGeometry(pitch * .92, height, depth), o, 0, depth / 2));
    b.push(put(new THREE.CylinderGeometry(pitch * .3, pitch * .3, .03, 12).rotateX(Math.PI / 2), o, height * .18, depth + .01));
    c.push(put(new THREE.BoxGeometry(pitch * .44, pitch * .44, .02), o, -height * .28, depth + .004));
  }
  g.add(mesh(mergeGeometries(a), mat), mesh(mergeGeometries(b), mats.steel), mesh(mergeGeometries(c), mats.slot)); return g;
}
export const at = (o, x, y, z = 0) => (o.position.set(x, y, z), o);

// Small terminal names. across: one per terminal along x. Otherwise stacked, top to bottom.
export const names = (list, pitch, across, x, y, z, size = .05) => decal(across ? pitch * list.length : .13, across ? .08 : pitch * list.length, (g, W, H) => { g.fillStyle = '#f0f0ec'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${size * 700}px Arial`; list.forEach((t, i) => across ? g.fillText(t, (i + .5) * W / list.length, H / 2) : g.fillText(t, W / 2, (i + .5) * H / list.length)); }, x, y, z, 700);
// A status light with its own colour and glow, so lights.js can blink it. name is part.light
let glowTex;
const light = (name, r, x, y, z, color = 0x3dff86) => {
  glowTex ??= canvasTex(64, 64, (g, W, H) => { const a = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.3, 'rgba(255,255,255,.45)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, W, H); });
  const c = new THREE.Color(color), m = cyl(r, .02, new THREE.MeshBasicMaterial(), x, y, z, 'z', 12), glow = new THREE.Mesh(new THREE.PlaneGeometry(r * 5, r * 5), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.z = .03; glow.userData.noEdge = true; m.castShadow = false; m.add(glow);
  m.userData.light = name; m.userData.set = v => { m.material.color.copy(c).multiplyScalar(.2 + .8 * v); glow.material.opacity = v * .28; glow.visible = v > 0; }; m.userData.set(0); return m;
};
export const makers = {
  cr6(name = 'CR6') {
    const g = new THREE.Group();
    g.add(box(2.25, 1.2, .34, mats.black, 0, 0, .2, .09), box(2.05, .5, .16, mats.dark, 0, 0, .42, .05));
    g.add(at(terminals(16, .108, mats.green), -.14, .42, .34), at(terminals(10, .108, mats.green), -.42, -.42, .34), at(terminals(4, .13, mats.green), .86, .43, .34));
    g.add(box(.3, .26, .14, mats.steel, .42, -.42, .42, .02), box(.42, .2, .12, mats.dark, .86, -.42, .42, .03), box(.18, .1, .06, mats.steel, .5, 0, .5, .01));
    g.add(light('logger.run', .03, .92, .02, .508));
    g.add(decal(1.35, .4, words([[name, name.length > 4 ? .42 : .62, .4], ['DATALOGGER', .2, .84]], '#e9ecec'), -.28, .05, .508));
    g.add(names(['C1', 'C2', 'G', 'SW1', 'G', '+', '\u2212', 'SW2', 'G', ''], .108, true, -.42, -.205, .506, .046)); return g;
  },
  // A logger for the builder. rows comes from layout.js, so names and wires always agree
  logger(name, rows, w, half, antenna) {
    const g = new THREE.Group(), h = half * 2, n = rows.bottom.length, x0 = -w / 2 + .17, mid = k => x0 + (k - 1) * .054, short = t => t.replace('COM3 ', '').replace('SW12-1', 'SW1').replace(/^G\d$/, 'G').replace(/^GS\d$/, '\u23DA').replace('-', '\u2212');
    g.add(box(w, h, .34, mats.black, 0, 0, .2, .08), box(w - .2, h * .42, .14, mats.dark, 0, 0, .41, .05));
    g.add(at(terminals(n, .108, mats.green), mid(n), -half + .18, .34)); g.add(names(rows.bottom.map(short), .108, true, mid(n), -half + .4, .506, .042));
    const t = rows.top.length; g.add(at(terminals(t || Math.floor((w - .3) / .108), .108, mats.green), mid(t || Math.floor((w - .3) / .108)), half - .18, .34)); if (t) g.add(names(rows.top.map(short), .108, true, mid(t), half - .4, .506, .042));
    g.add(box(.26, .24, .14, mats.steel, rows.rs, -half + .16, .42, .02)); if (rows.cs) g.add(box(.38, .2, .12, mats.dark, rows.cs, -half + .16, .42, .03));
    if (antenna) g.add(cyl(.05, .2, mats.brass, rows.ant[0], half + .06, .3)); g.add(light('logger.run', .028, w / 2 - .16, .0, .488), decal(w - .62, .26, words([[name, .86, .5]], '#e9ecec'), -.13, t ? 0 : .06, .486)); return g; // starts inside the plate and stops before the light
  },
  saa5() {
    const g = new THREE.Group(), v = { vertical: true, height: .18, depth: .14 };
    g.add(box(.5, 1.9, .8, mats.black, 0, 0, .42, .02), box(.4, .16, .04, mats.black, 0, 1.0, .05, .01), box(.4, .16, .04, mats.black, 0, -1.0, .05, .01), at(terminals(4, .075, mats.green, v), 0, .6275, .82));
    for (let i = 0; i < 5; i++) g.add(at(terminals(5, .045, mats.green, v), 0, .31 - i * .28, .82), decal(.1, .1, words([[String(i + 1), .8, .5]], '#f0f0ec', 'center'), .17, .31 - i * .28, .826, 500));
    g.add(decal(.48, .12, words([['SAA232-5', .74, .52]], '#f3f3f0', 'center'), 0, .86, .826, 480), names(['12V', 'G', 'TX', 'RX'], .075, false, .17, .6275, .826, .042), light('saa232.data', .024, -.18, -.89, .83)); return g;
  },
  mux() {
    const g = new THREE.Group(); g.add(box(.54, 2.36, .56, mats.black, 0, 0, .3, .02), box(.5, .12, .14, mats.green, 0, .98, .64, .01));
    for (let c = 0; c < 2; c++) for (let i = 0; i < 8; i++) g.add(at(terminals(5, .036, mats.green, { vertical: true, height: .15, depth: .12 }), c ? .17 : -.17, .72 - i * .225 - .072, .59));
    const n = decal(.7, .13, words([['AM16/32B', .78, .52]], '#f3f3f0', 'center'), 0, -.1, .586, 420); n.rotation.z = -Math.PI / 2; g.add(n, names(['12V', 'G', 'CLK', 'RES', 'H', 'L', 'H', 'L'], .06, true, 0, .86, .586, .03)); return g;
  },
  cr310(name = 'CR310') {
    const g = new THREE.Group();
    g.add(box(2.15, 1.0, .34, mats.black, 0, 0, .2, .07), box(1.95, .36, .14, mats.dark, 0, 0, .4, .04));
    g.add(at(terminals(17, .112, mats.green), 0, .34, .34), at(terminals(9, .108, mats.green), -.42, -.34, .34), box(.3, .26, .14, mats.steel, .42, -.36, .42, .02), box(.42, .2, .12, mats.dark, .86, -.38, .42, .03));
    g.add(cyl(.026, .02, mats.led, .86, -.02, .475, 'z', 12));
    g.add(decal(1.25, .34, words([[name, name.length > 11 ? .4 : .5, .4], ['DATALOGGER', .2, .84]], '#e9ecec'), -.26, 0, .478));
    return g;
  },
  // CH201 as it stands on the backplate, terminals facing the door, battery plug down
  charger() {
    const g = new THREE.Group(), v = { vertical: true, height: .17, depth: .1 };
    g.add(box(.56, 1.56, .7, mats.black, 0, 0, .4, .03), box(.74, 1.3, .04, mats.dark, 0, 0, .03, .01), cyl(.035, .03, mats.steel, .33, .5, .06, 'z', 12), cyl(.035, .03, mats.steel, .33, -.5, .06, 'z', 12));
    g.add(at(terminals(6, .088, mats.block, v), 0, .33, .72), at(terminals(4, .088, mats.block, v), 0, -.322, .72));
    g.add(light('charger.charging', .02, -.12, -.09, .757), light('charger.check battery', .02, -.03, -.09, .757, 0xffa030), box(.12, .07, .02, mats.dark, .1, -.075, .755, .01), cyl(.016, .1, mats.steel, .1, -.075, .8, 'z', 10));
    g.add(box(.24, .13, .12, mats.white, -.02, -.64, .77, .01));
    g.add(decal(.5, .13, words([['CH201', .84, .52]], '#f3f3f0', 'center'), 0, .69, .756, 480), names(['TX', 'RX', 'G', 'G', '12V', '12V'], .088, false, .17, .33, .756, .046), names(['IN1', 'G', 'IN2', 'G'], .088, false, -.17, -.322, .756, .046), names(['BAT'], .088, false, .19, -.64, .756, .046)); return g;
  },
  saa232() {
    const g = new THREE.Group();
    g.add(box(.44, 1.3, .8, mats.black, 0, 0, .42, .02), box(.36, .2, .04, mats.black, 0, .74, .05, .01), box(.36, .2, .04, mats.black, 0, -.74, .05, .01), cyl(.05, .04, mats.steel, 0, .76, .08, 'z', 12), cyl(.05, .04, mats.steel, 0, -.76, .08, 'z', 12));
    g.add(at(terminals(5, .088, mats.green, { vertical: true, height: .2, depth: .14 }), .02, .16, .82), at(terminals(5, .088, mats.green, { vertical: true, height: .2, depth: .14 }), .02, -.36, .82));
    g.add(decal(.42, .13, words([['SAA232', .78, .52]], '#f3f3f0', 'center'), 0, .53, .826, 480), light('saa232.data', .024, -.15, -.6, .83)); g.add(names(['12V', 'G', 'TX', 'RX', ''], .088, false, .172, .16, .826, .046), names(['A', 'B', '12', 'G', 'S'], .088, false, .172, -.36, .826, .046)); return g;
  },
  avw200() {
    const g = new THREE.Group();
    g.add(box(.54, 2.1, .92, mats.black, 0, 0, .48, .02), box(.44, .24, .04, mats.black, 0, 1.15, .05, .01), box(.44, .24, .04, mats.black, 0, -1.15, .05, .01), cyl(.055, .04, mats.steel, 0, 1.18, .08, 'z', 12), cyl(.055, .04, mats.steel, 0, -1.18, .08, 'z', 12));
    g.add(at(terminals(14, .083, mats.green, { vertical: true, height: .22, depth: .15 }), -.06, .32, .94), at(terminals(2, .083, mats.green, { vertical: true, height: .2, depth: .15 }), -.06, -.8, .94));
    g.add(box(.22, .4, .16, mats.cream, -.06, -.5, 1.0, .03), cyl(.03, .03, mats.steel, -.06, -.36, 1.09, 'z', 10), cyl(.03, .03, mats.steel, -.06, -.64, 1.09, 'z', 10));
    const n = decal(.62, .15, words([['AVW200', .84, .52]], '#f3f3f0', 'center'), .17, .3, .946, 420); n.rotation.z = -Math.PI / 2; g.add(n);
    g.add(light('avw200.measure', .026, -.14, -.95, .945, 0xff4a3d), light('avw200.power', .026, .02, -.95, .945)); g.add(names(['\u23DA', '1V+', '1V\u2212', '1T+', '1T\u2212', '\u23DA', '2V+', '2V\u2212', '2T+', '2T\u2212', 'C1', 'C2', 'C3', 'G'], .083, false, -.215, .32, .945, .044), names(['12V', 'G'], .083, false, -.215, -.8, .945, .044)); return g;
  },
  modem() {
    const g = new THREE.Group();
    g.add(box(1.05, .42, .26, mats.dark, 0, 0, .16, .06), box(1.25, .1, .06, mats.dark, 0, -.16, .05, .02), box(.03, .28, .16, mats.steel, -.53, 0, .17, .01));
    const leds = []; for (let i = 0; i < 5; i++) leds.push(new THREE.BoxGeometry(.045, .02, .01).translate(-.3 + i * .1, .11, .295));
    g.add(mesh(mergeGeometries(leds), mats.led), decal(.6, .12, words([['CELL MODEM', .72, .5]], '#cfd4d6'), .02, -.03, .292, 320));
    const a = new THREE.Group(); a.add(cyl(.05, .16, mats.brass, 0, .02, 0), cyl(.05, .62, mats.rubber, 0, .4, 0)); a.position.set(.58, .02, .2); a.rotation.z = -.12; g.add(a); return g;
  },
  // A small cellular antenna. It screws onto the port, then its hinge turns the blade 90 degrees. The port is at 0, 0
  whip() {
    const g = new THREE.Group(), y = .3; g.add(cyl(.075, .13, mats.brass, 0, .1, 0, 'y', 18), cyl(.06, .05, mats.brass, 0, .19, 0, 'y', 6), cyl(.055, .1, mats.rubber, 0, .24, 0));
    g.add(box(.05, .15, .14, mats.rubber, .045, y, 0, .02), box(.05, .15, .14, mats.rubber, -.045, y, 0, .02), cyl(.07, .15, mats.rubber, 0, y, 0, 'z', 18), cyl(.03, .165, mats.steel, 0, y, 0, 'z', 12));
    g.add(cyl(.058, .16, mats.rubber, -.13, y, 0, 'x', 16), cyl(.07, .78, mats.rubber, -.58, y, 0, 'x', 18), cyl(.055, .05, mats.rubber, -.99, y, 0, 'x', 16)); return g;
  },
  cell205() {
    const g = new THREE.Group();
    g.add(box(.44, 1.35, .82, mats.black, 0, 0, .43, .06), box(.36, .16, .04, mats.black, 0, .74, .05, .01), box(.36, .16, .04, mats.black, 0, -.74, .05, .01));
    [.06, -.4].forEach(y => g.add(box(.2, .34, .1, mats.steel, .04, y, .87, .05), box(.12, .24, .12, mats.slot, .04, y, .87, .03), cyl(.026, .06, mats.steel, .04, y + .2, .88, 'z', 6), cyl(.026, .06, mats.steel, .04, y - .2, .88, 'z', 6)));
    ['power', 'signal', 'data'].forEach((n, i) => g.add(light('cell205.' + n, .024, -.1, .5 - i * .1, .847))); g.add(box(.05, .1, .02, mats.steel, .1, .4, .845, .01));
    g.add(decal(.4, .11, words([['CELL205', .84, .52]], '#f3f3f0', 'center'), 0, .57, .846, 480), cyl(.045, .12, mats.brass, .1, .72, .5), cyl(.045, .12, mats.brass, -.1, .72, .5)); return g;
  },
  radio() {
    const g = new THREE.Group();
    g.add(box(.5, .86, .28, mats.black, 0, 0, .16, .04), box(.3, .13, .1, mats.steel, 0, -.36, .3, .02), cyl(.05, .2, mats.brass, 0, .5, .16));
    g.add(decal(.4, .2, words([['RF407', .5, .35], ['RADIO', .28, .78]], '#e4e7e7'), .02, .12, .302, 320), light('radio.data', .024, .15, -.14, .304)); return g;
  },
  // Terminal blocks and fuse holders on a DIN rail: tan end stops, two grey 12 V blocks with a red link, two black fuse holders
  // n is how many grey 12 V blocks there are. More of them go on the left
  fuses(n = 2) {
    const g = new THREE.Group(), xs = Array.from({ length: n }, (_, i) => -.075 - (n - 1 - i) * .125), end = xs[0] - .11, l = .36 - end + .63;
    [[.3, .05, 0, .04], [.04, .1, .13, .07], [.04, .1, -.13, .07]].forEach(([h, d, y, z]) => g.add(box(l, h, d, mats.steel, (end + .36) / 2 - .025, y, z, .01)));
    [end, .36].forEach(x => g.add(box(.08, .5, .34, mats.tan, x, 0, .26, .015)));
    xs.forEach(x => { g.add(box(.115, .66, .4, mats.block, x, 0, .29, .015)); [.24, -.24].forEach(y => g.add(cyl(.032, .02, mats.steel, x, y, .495, 'z', 10))); g.add(decal(.1, .075, words([['12V', .8, .54]], '#222', 'center'), x, .135, .494, 700, '#fff')); });
    g.add(box(xs[n - 1] - xs[0] + .075, .045, .03, mats.red, (xs[0] + xs[n - 1]) / 2, 0, .5, .005));
    [.065, .205].forEach(x => g.add(box(.125, .72, .4, mats.black, x, 0, .29, .015), box(.075, .3, .1, mats.dark, x, .02, .52, .02), cyl(.028, .02, mats.steel, x, .29, .495, 'z', 10), cyl(.028, .02, mats.steel, x, -.29, .495, 'z', 10)));
    return g;
  },
  battery(label = '12 V  100 Ah') {
    const g = new THREE.Group();
    g.add(box(2.15, 1.42, 1.25, mats.blue, 0, -.08, .72, .06), box(2.19, .22, 1.29, mats.blueTop, 0, .7, .72, .05), box(2.23, .3, 1.33, mats.rubber, 0, -.02, .72, .04));
    g.add(cyl(.09, .12, mats.steel, -.8, .86, 1.05), cyl(.09, .12, mats.steel, .8, .86, 1.05), box(.26, .1, .26, mats.red, -.8, .94, 1.05, .03), box(.26, .1, .26, mats.black, .8, .94, 1.05, .03));
    g.add(decal(1.5, .4, words([[label, label.length > 13 ? .38 : .5, .36], ['SEALED LEAD ACID', .22, .8]], '#dfeaf1'), -.15, -.48, 1.352, 160)); return g;
  }
};

// Where each part sits on the backplate, for each logger family.
export const layouts = {
  cr6: { logger: ['cr6', -1.05, 2.12], charger: ['charger', 1.72, 1.9], modem: ['modem', 1.3, .62], radio: ['radio', .22, .55], saa232: ['saa232', -1.88, .32], avw200: ['avw200', -1.12, -.12], fuses: ['fuses', 1.15, -.36], battery: ['battery', 1.02, -1.98] },
  cr310: { logger: ['cr310', -1.05, 2.12], charger: ['charger', 1.72, 1.9], saa232: ['saa232', -1.88, .32], avw200: ['avw200', -1.12, -.12], fuses: ['fuses', 1.15, -.1], battery: ['battery', 1.02, -1.98] }
};
// [colour, radius, needs these parts, points]. A point is [part or null, x, y, z] in that part's own space.
const R = 0xc5221f, K = 0x17181a, G = 0x2b8f4c, W = 0xf1f1ec, B = 0x2b62b5, Y = 0xe5bd2b, O = 0xe5761e, V = 0x7a4fb0, Gy = 0x8b9196, Rd = 0xb8262a;
const C = 0xe9e2cf;
const wireSets = {
  cr6: [
    [G, .024, ['saa232', [['saa232', .02, .3, .98], ['saa232', .14, .62, 1.1], ['logger', -.6, -.95, .8], ['logger', -.64, -.54, .5]]]],
    [W, .024, ['saa232', [['saa232', .02, .2, .98], ['saa232', .22, .6, 1.14], ['logger', -.5, -.98, .84], ['logger', -.53, -.54, .5]]]],
    [C, .055, ['avw200', [['avw200', -.06, -.5, 1.1], ['avw200', .3, -.6, 1.4], ['avw200', .55, -.1, 1.3], ['avw200', .5, 1.1, 1.0], ['logger', .5, -.85, .75], ['logger', .42, -.55, .48]]]],
    [Gy, .045, ['modem', [['modem', -.55, 0, .18], ['modem', -.6, .4, .6], ['modem', -.75, .8, .65], ['logger', .9, -.8, .6], ['logger', .86, -.54, .46]]]],
    [K, .045, ['radio', [['radio', 0, -.44, .32], ['radio', .02, -.7, .5], ['radio', .45, -.65, .55], ['modem', -.3, -.28, .45], ['modem', .1, -.2, .3]]]],
    [K, .045, ['radio', [['radio', 0, .58, .16], ['radio', .12, .8, .3], ['radio', .6, .9, .3], [null, 2.2, 1.0, .35], [null, 2.25, -1.4, .3], [null, 2.0, -2.95, .5]]]],
    [R, .03, ['charger', [['charger', .28, .1, .55], ['charger', -.1, .35, .8], ['logger', 1.6, .4, .7], ['logger', .92, .56, .5]]]],
    [K, .03, ['charger', [['charger', .28, -.1, .55], ['charger', -.2, .2, .85], ['logger', 1.55, .28, .75], ['logger', .8, .56, .5]]]]
  ],
  cr310: [
    [G, .024, ['saa232', [['saa232', .02, .3, .98], ['saa232', .02, .7, 1.1], ['saa232', -.3, 1.2, .8], ['logger', -1.22, .5, .6], ['logger', -.9, .66, .55], ['logger', -.8, .44, .5]]]],
    [W, .024, ['saa232', [['saa232', .02, .2, .98], ['saa232', .08, .7, 1.14], ['saa232', -.25, 1.2, .86], ['logger', -1.18, .54, .66], ['logger', -.8, .7, .6], ['logger', -.69, .44, .5]]]],
    [C, .055, ['avw200', [['avw200', -.06, -.5, 1.1], ['avw200', .3, -.6, 1.4], ['avw200', .55, -.1, 1.3], ['avw200', .45, 1.1, 1.0], ['logger', -.3, -.75, .8], ['logger', -.45, -.42, .5]]]],
    [K, .045, ['logger', [['logger', .8, -.36, .55], ['logger', 1.1, -.5, .8], [null, .7, .9, .5], [null, 1.2, .75, .35], [null, 2.2, .7, .35], [null, 2.25, -1.4, .3], [null, 2.0, -2.95, .5]]]],
    [R, .03, ['charger', [['charger', .28, .1, .55], ['charger', -.2, .3, .8], ['logger', 1.4, .5, .7], ['logger', .9, .6, .55], ['logger', .87, .44, .5]]]],
    [K, .03, ['charger', [['charger', .28, -.1, .55], ['charger', -.25, .2, .85], ['logger', 1.35, .4, .75], ['logger', .8, .6, .58], ['logger', .76, .44, .5]]]]
  ],
  both: [
    [K, .06, ['saa232', [['saa232', .02, -.3, .98], ['saa232', -.05, -.7, 1.25], ['saa232', .05, -1.7, .95], [null, -1.76, -2.4, .7], [null, -1.75, -3.1, .75]]]],
    [Rd, .055, ['avw200', [['avw200', -.06, .75, 1.1], ['avw200', .2, .5, 1.5], ['avw200', .34, -.9, 1.35], [null, -.86, -2.0, .8], [null, -.9, -3.1, .75]]]],
    [Rd, .055, ['avw200', [['avw200', -.06, .45, 1.1], ['avw200', .12, .2, 1.45], ['avw200', .16, -1.0, 1.3], [null, -1.22, -2.1, .85], [null, -1.35, -3.1, .75]]]],
    [R, .026, ['avw200', [['avw200', -.06, -.78, 1.1], ['avw200', .3, -1.0, 1.2], ['avw200', .8, -1.0, .7], ['fuses', -.75, -.45, .6], ['fuses', -.2, -.33, .5]]]],
    [R, .026, ['saa232', [['saa232', .02, -.52, .98], ['saa232', .2, -.8, 1.1], ['avw200', -.1, -1.4, .7], ['avw200', .8, -1.2, .6], ['fuses', -.6, -.6, .6], ['fuses', -.16, -.33, .5]]]],
    [R, .04, ['fuses', [['fuses', -.03, .33, .5], ['fuses', .05, .7, .6], ['charger', .1, -1.3, .5], ['charger', .3, -.3, .55]]]],
    [R, .045, ['battery', [['battery', .8, 1.0, 1.05], ['battery', 1.0, 1.35, 1.0], ['fuses', .75, -.1, .7], ['charger', .55, -1.3, .5], ['charger', .3, -.48, .55]]]],
    [K, .045, ['battery', [['battery', -.8, 1.0, 1.05], ['battery', -.6, 1.4, 1.15], ['fuses', .1, -.6, .75], ['fuses', .27, -.33, .5]]]]
  ]
};

export function buildStation({ glands = [-1.85, -1.53, 2.12], humidity = [-.68, -2.0] } = {}) {
  const root = new THREE.Group(), cabinet = new THREE.Group(), door = new THREE.Group(), field = new THREE.Group(), wireGroup = new THREE.Group();
  root.add(cabinet, field); 
  // Shell
  cabinet.add(box(5.1, 6.3, .12, mats.shell, 0, 0, -.12), box(4.6, 5.8, .05, mats.plate, 0, 0, 0, .02));
  cabinet.add(box(.12, 6.3, 2.4, mats.shell, -2.5, 0, 1.05), box(.12, 6.3, 2.4, mats.shell, 2.5, 0, 1.05), box(5.1, .12, 2.4, mats.shell, 0, 3.1, 1.05), box(5.1, .12, 2.4, mats.shell, 0, -3.1, 1.05), box(5.5, .1, 2.7, mats.shell, 0, 3.2, 1.15));
  [[-2.1, 2.7], [2.1, 2.7], [-2.1, -2.7], [2.1, -2.7]].forEach(([x, y]) => cabinet.add(cyl(.09, .06, mats.steel, x, y, .05, 'z', 12)));
  glands.forEach(x => cabinet.add(cyl(.17, .16, mats.rubber, x, -3.0, .75, 'y', 8), cyl(.17, .3, mats.rubber, x, -3.3, .75, 'y', 8)));

  cabinet.add(decal(.42, .8, (g, w, h) => { g.fillStyle = '#222'; g.textAlign = 'center'; g.font = `600 ${h * .085}px Arial`; g.fillText('HUMIDITY', w / 2, h * .12); [.32, .58, .84].forEach((y, i) => { g.fillStyle = '#3f8fd0'; g.beginPath(); g.arc(w / 2, h * y, h * .095, 0, 7); g.fill(); g.fillStyle = '#123'; g.fillText([50, 40, 30][i], w / 2, h * (y + .03)); }); }, ...humidity, .035, 300, '#f7f5ea'));
  // Door, hinged on the left
  door.position.set(-2.5, 0, 2.32); cabinet.add(door);
  door.add(box(5.12, 6.32, .16, mats.shell, 2.5, 0, .08, .07), box(4.8, 6.0, .1, mats.rubber, 2.5, 0, -.03, .04), box(4.62, 5.82, .12, mats.shell, 2.5, 0, -.04, .04));
  [2, -2].forEach(y => door.add(box(.3, .5, .16, mats.steel, 5.02, y, .1, .03)));
  const sheet = decal(3.3, 2.5, wiringSheet, 2.5, .85, -.105, 190, '#fbfbf7'); sheet.rotation.y = Math.PI; door.add(sheet);
  door.add(box(3.3, 1.7, .14, mats.rubber, 2.5, -1.75, -.15, .05));
  const badge = decal(1.7, .5, words([['STATION 01', .5, .34], ['SAAV + VWP', .3, .8]], '#23292c', 'center'), 2.7, 2.1, .165, 200, '#ffffff'); door.add(badge);

  const parts = {}; let grow = 1, logger = '', wires = [], show = { saa: true, vwp: true };
  cabinet.add(wireGroup);
  const wireMat = {};
  function setLogger(kind) {
    if (kind === logger) return; logger = kind;
    for (const k in parts) { cabinet.remove(parts[k]); delete parts[k]; }
    for (const [k, [m, x, y]] of Object.entries(layouts[kind])) { const p = makers[m](); p.position.set(x, y, .03); p.userData = { home: p.position.clone(), key: k }; p.traverse(o => o.userData.part = k); parts[k] = p; cabinet.add(p); }
    wireGroup.clear();
    wires = [...wireSets[kind], ...wireSets.both].map(([color, r, [need, pts]]) => { const m = mesh(new THREE.BufferGeometry(), wireMat[color] ??= std(color, .55)); m.userData.noEdge = true; m.userData.line = color; wireGroup.add(m); return { m, r, need, pts }; });
    refresh();
  }
  function setSensors(s) { show = s; refresh(); }
  function refresh() {
    if (parts.saa232) parts.saa232.visible = show.saa; if (parts.avw200) parts.avw200.visible = show.vwp;
    updateWires();
  }
  const v = new THREE.Vector3();
  function updateWires() {
    for (const w of wires) {
      const vis = w.pts.every(([p]) => !p || parts[p]?.visible); w.m.visible = vis; if (!vis) continue;
      const pts = w.pts.map(([p, x, y, z]) => { v.set(x, y, z); if (p) v.add(parts[p].position); return v.clone(); });
      w.m.geometry.dispose(); w.m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 40, w.r, 7); w.m.geometry.setDrawRange(0, grow >= 1 ? Infinity : Math.floor(40 * grow) * 42);
    }
  }
  setLogger('cr6');

  // Pole, solar panel, antennas
  field.add(cyl(.3, 33, mats.galv, 0, 2.5, -.55)); field.add(cyl(.34, .3, mats.rubber, 0, 19, -.55));
  [2.2, -2.2].forEach(y => field.add(box(2.6, .4, .3, mats.steel, 0, y, -.3, .02)));
  const solar = new THREE.Group(); solar.position.set(0, 9.6, .75); solar.rotation.x = -.62;
  const cells = canvasTex(720, 1024, (g, w, h) => { g.fillStyle = '#dfe4e6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const x = 16 + i * 173, y = 16 + j * 166; const q = g.createLinearGradient(x, y, x + 165, y + 158); q.addColorStop(0, '#12284a'); q.addColorStop(1, '#1b3a63'); g.fillStyle = q; g.fillRect(x, y, 165, 158); g.fillStyle = 'rgba(200,215,225,.55)'; [40, 82, 124].forEach(o => g.fillRect(x + o, y, 2, 158)); } });
  solar.add(box(7.6, 10.4, .35, mats.steel, 0, 0, 0, .04)); const glass = new THREE.Mesh(new THREE.PlaneGeometry(7.3, 10.1), new THREE.MeshStandardMaterial({ map: cells, roughness: .18, metalness: .25 })); glass.position.z = .19; solar.add(glass);
  field.add(solar, box(.4, .4, 2, mats.steel, 0, 9.6, -.1, .03));
  const yagi = new THREE.Group(); yagi.position.set(0, 17.4, -.1); yagi.rotation.y = .7; yagi.add(cyl(.07, 7, mats.steel, 2.6, 0, 0, 'x', 10)); for (let i = 0; i < 7; i++) yagi.add(cyl(.045, 2.6 - i * .2, mats.steel, -.6 + i * 1.05, 0, 0, 'z', 8)); field.add(yagi);
  field.add(cyl(.09, 3.4, mats.white, -.75, 17.2, -.55, 'y', 12), box(1, .16, .16, mats.steel, -.4, 15.6, -.55, .02));
  const leads = [[-1.35, .22], [-.9, .16], [2.0, .1]];
  leads.forEach(([x, r], i) => { const p = i === 2 ? [[x, -3.4, .75], [x, -4.2, .6], [.9, -4.4, -.2], [.42, -2, -.7], [.42, 8, -.8], [.3, 16.6, -.8]] : [[x, -3.4, .75], [x * .9, -5, .7], [x * .6, -7.5, .3], [x * .55, -14.4, .2]]; field.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), 50, r, 9), mats.rubber)); });

  return { root, cabinet, door, field, parts, wireGroup, setLogger, setSensors, updateWires, get logger() { return logger; }, growWires(t) { grow = t; for (const w of wires) if (w.m.visible) w.m.geometry.setDrawRange(0, t >= 1 ? Infinity : Math.floor(40 * t) * 42); }, open(t) { door.rotation.y = -t * 2.05; },
    lift(t) { const z = { logger: 5.2, charger: 3.6, modem: 4.4, radio: 6.2, avw200: 6.2, saa232: 7.2, fuses: 2.6, battery: 1.7 }; for (const k in parts) parts[k].position.z = parts[k].userData.home.z + z[k] * t; updateWires(); } };
}
function wiringSheet(g, W, H) {
  g.strokeStyle = '#27323a'; g.fillStyle = '#27323a'; g.lineWidth = 2; g.strokeRect(14, 14, W - 28, H - 28); g.strokeRect(W * .74, 40, W * .18, H - 90); g.font = '600 15px Arial'; g.fillText('CR6', W * .8, 64);
  [['SAAV', 'SAA232', .3], ['VWP 1-2', 'AVW200', .52], ['SOLAR', 'CHARGER', .76]].forEach(([a, b, y]) => { y *= H; g.strokeRect(46, y - 24, 104, 48); g.strokeRect(230, y - 30, 124, 60); g.fillText(a, 56, y + 5); g.fillText(b, 240, y + 5); for (let i = 0; i < 4; i++) { const q = y - 16 + i * 11; g.beginPath(); g.moveTo(150, q); g.lineTo(230, q); g.moveTo(354, q); g.lineTo(W * .74, q); g.stroke(); } });
}
// Red steel casing with the SAAV cable coming out of the top
export function buildCasing(h = 8) {
  const g = new THREE.Group(); g.add(box(1.5, h, 1.5, mats.casing, 0, h / 2, 0, .06), box(1.62, .25, 1.62, mats.casing, 0, h + .1, 0, .05), box(.35, .3, .2, mats.steel, 0, h - .7, .8, .03)); return g;
}
export function addEdges(root, color, layer = 1) {
  const cache = new Map(); const mk = c => cache.get(c) || cache.set(c, new THREE.LineBasicMaterial({ color: c })).get(c); const todo = [];
  root.traverse(o => { if (o.isMesh && !o.userData.noEdge && !o.userData.done) todo.push(o); });
  todo.forEach(o => { o.userData.done = true; const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.userData.edge || o.geometry, 28), mk(color)); l.layers.set(layer); o.add(l); });
}
export { THREE };
// A wire through smooth points, which are close together in bends and wide apart on straight runs
export class Line extends THREE.Curve { constructor(pts) { super(); this.p = pts.map(q => new THREE.Vector3(...q)); } getPointAt(t, o = new THREE.Vector3()) { const n = this.p.length - 1, f = Math.min(Math.max(t, 0), 1) * n, i = Math.min(Math.floor(f), n - 1); return o.lerpVectors(this.p[i], this.p[i + 1], f - i); } getPoint(t, o) { return this.getPointAt(t, o); } getTangentAt(t, o = new THREE.Vector3()) { const n = this.p.length - 1, i = Math.round(t * n); return o.subVectors(this.p[Math.min(i + 1, n)], this.p[Math.max(i - 1, 0)]).normalize(); } }
