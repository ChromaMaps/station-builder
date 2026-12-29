// The Worldsensing system in 3D: the open loggers, the open gateway box and the whole site. 1 unit = 10 cm. Shapes follow photos of working stations.
import { THREE, mats, mesh, box, cyl, decal, words, terminals, names, at, canvasTex } from './station.js';
const std = (color, roughness = .6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const M = { alu: std(0xdcdeda, .5, .1), plate: std(0xc4c9cc, .35, .7), lime: std(0x45b04a, .5), cell: std(0x1c8a57, .45), pcb: std(0x1f8a4d, .5), glandGrey: std(0xc3c7c8, .55), white: std(0xf4f4f0, .6), victron: std(0x2f86c9, .45), blueCap: std(0x2d6fd0, .5), pipe: std(0x26282a, .6), redPipe: std(0xc6343d, .5), square: std(0xc4202b, .5), grey: std(0xc9cdd0, .6), gate: std(0xe4e5e1, .5), wood: std(0xb98a55, .9), zinc: std(0xaab0b2, .4, .7) };
const C = { r: 0xc5221f, k: 0x1b1c1e, g: 0x2b8f4c, w: 0xf1f1ec, b: 0x2b62b5, s: 0xbfc8cb, y: 0x6d747a, sensor: 0xc2454a };
const tag = (o, part) => { o.traverse(x => x.userData.part ??= part); return o; };
// A cable. flow lets the builder draw it in from one end
function wire(pts, color, r = .02) {
  const n = 14 * pts.length, m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), n, r, r > .03 ? 10 : 6), std(color, .55)); m.userData.flow = { full: m.geometry.index.count, step: (r > .03 ? 10 : 6) * 6 }; return m;
}
const antenna = (x, y, z, h = .95) => { const g = new THREE.Group(); g.add(cyl(.13, .05, mats.steel, x, y + .025, z, 'y', 6), cyl(.08, .08, mats.steel, x, y + .09, z), cyl(.13, .16, mats.steel, x, y + .2, z, 'y', 22), cyl(.09, .06, mats.steel, x, y + .31, z), cyl(.055, .06, mats.steel, x, y + .37, z), cyl(.068, .12, mats.rubber, x, y + .45, z), cyl(.055, h - .5, mats.rubber, x, y + .5 + (h - .5) / 2, z)); return g; };
const gland = (x, y, z, plug) => { const g = new THREE.Group(); g.add(cyl(.13, .05, mats.steel, x, y - .025, z, 'y', 6), cyl(.085, .06, M.glandGrey, x, y - .07, z), cyl(.12, .1, M.glandGrey, x, y - .14, z, 'y', 6), cyl(.105, .12, M.glandGrey, x, y - .24, z, 'y', 14)); if (plug) g.add(cyl(.05, .14, mats.rubber, x, y - .36, z)); return g; };
// Hose clamp round a pole
const clamp = (x, y, z, r) => { const g = new THREE.Group(); g.add(cyl(r + .03, .16, mats.steel, x, y, z, 'y', 28), box(.32, .22, .16, mats.steel, x + .1, y, z + r + .06, .03)); return g; };
const usb = (x, y, z) => { const g = new THREE.Group(); g.add(cyl(.1, .08, mats.black, x + .02, y, z, 'x'), cyl(.08, .14, M.blueCap, x + .11, y, z, 'x')); return g; };
const GL = { dig: [-.62, -.05, .5], vw: [-.62, -.3, .02, .34, .66], one: [0] };
// A closed logger, as it hangs on site
function closed(kind) {
  const g = new THREE.Group(), w = kind === 'one' ? 1 : 2; g.add(box(w, 1, .4, M.alu, 0, 0, .22, .04), box(w - .015, .985, .03, mats.grey, 0, 0, .43, .005), box(w, 1, .16, M.alu, 0, 0, .52, .05), box(w - .34, .98, .05, M.alu, 0, 0, .605, .02), antenna(w / 2 - .22, .5, .22), usb(w / 2, .12, .22), cyl(.07, .06, mats.black, w / 2 + .02, -.18, .22, 'x', 6));
  GL[kind].forEach(x => g.add(gland(x, -.5, .22))); [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => g.add(cyl(.05, .02, mats.brass, a * (w / 2 - .09), b * .39, .605, 'z', 12), cyl(.022, .024, mats.black, a * (w / 2 - .09), b * .39, .606, 'z', 6)));
  g.add(decal((w - .34) * .72, .2, words([['loadsensing', .8, .5]], '#1f4f8a'), -(w - .34) * .1, .3, .633, 300)); return tag(g, kind === 'dig' ? 'dig' : 'vw');
}
const tray = (w, h, d, x, y) => { const g = new THREE.Group(), t = .07; g.add(box(w, h, .06, M.alu, x, y, .03, .02), box(w, t, d, M.alu, x, y + h / 2 - t / 2, d / 2, .02), box(w, t, d, M.alu, x, y - h / 2 + t / 2, d / 2, .02), box(t, h, d, M.alu, x - w / 2 + t / 2, y, d / 2, .02), box(t, h, d, M.alu, x + w / 2 - t / 2, y, d / 2, .02)); return g; };
// Screw posts in the corners, and the seal
const corners = (g, x, w, d) => [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => g.add(box(.17, .17, d - .02, M.alu, x + a * (w / 2 - .1), b * .4, d / 2, .05), cyl(.035, .02, mats.dark, x + a * (w / 2 - .1), b * .4, d - .005, 'z', 12)));
// An open logger: lid with the cells on the left, terminals on the right. used is how many VWPs are on it
function opened(kind, used) {
  const g = new THREE.Group(), part = kind === 'dig' ? 'dig' : 'vw', w = kind === 'one' ? 1.15 : 2, lid = -w - .32, body = tray(w, 1, .5, 0, 0); body.add(box(w - .2, .8, .04, M.plate, 0, 0, .1, .02), antenna(w / 2 - .2, .5, .28), usb(w / 2, .1, .28)); GL[kind].forEach((x, i) => body.add(gland(x, -.5, .28, kind === 'dig' ? i > 0 : i >= used))); corners(body, 0, w, .5);
  body.add(box(.1, .22, .12, M.white, -w / 2 + .19, -.02, .2, .01), box(.11, .17, .1, mats.black, -w / 2 + .19, -.3, .18, .01), box(.05, .06, .04, M.white, -w / 2 + .19, -.27, .24, .008)); if (kind !== 'dig' && used < 4 && w > 1.5) body.add(decal(.74, .3, words([['LS-G6-VW', .46, .3, .5], ['VWP LOGGER', .27, .74, .5]], '#2a2f33', 'center'), .5, -.16, .132, 300));
  const z = .12, pin = {}, block = (list, pitch, x, key) => { body.add(at(terminals(list.length, pitch, mats.green, { height: .19, depth: .2 }), x, .2, z), names(list, pitch, true, x, .365, z + .06, pitch * .42)); list.forEach((_, i) => pin[key + i] = [x + (i - (list.length - 1) / 2) * pitch, .1, z + .13]); };
  if (kind === 'dig') { block(['SHLD', 'A', 'B', 'Y', 'Z', 'IGND', 'I12V'], .105, -.5, 'r'); block(['SHLD', 'SIG', 'GND', '12V'], .1, .2, 's'); block(['SHLD', 'SIG', 'GND', '12V'], .1, .68, 't'); body.add(decal(.76, .3, words([['LS-G6-DIG-2', .46, .3, .5], ['SAAV LOGGER', .27, .74, .5]], '#2a2f33', 'center'), .45, -.16, z + .012, 300)); }
  else { const n = kind === 'one' ? 1 : 5; for (let i = 0; i < n; i++) block(['S', 'T\u2212', 'T+', 'V\u2212', 'V+'], .066, n > 1 ? -.72 + i * .365 : 0, i + '.'); if (n > 1) for (let i = 0; i < 5; i++) body.add(decal(.3, .08, words([['CH ' + (i + 1), .8, .5]], '#2a2f33', 'center'), -.72 + i * .365, .435, z + .06, 400)); }
  if (kind === 'dig') body.add(names(['SW B', 'HALF'], .09, false, -.1, .22, z + .06, .036), box(.06, .12, .05, mats.white, -.1, .1, z + .02, .01));
  g.add(tag(body, part));
  // Sensor cables come up through the glands and fan out
  const fan = (gx, r, ends) => { g.add(tag(wire([[gx * 1.05, -1.32, .34], [gx, -.95, .3], [gx, -.62, .28], [gx, -.36, .3]], kind === 'dig' ? 0x4c5358 : C.sensor, r), part)); ends.forEach(([k, col], i) => { const e = pin[k], o = (i - (ends.length - 1) / 2) * .035; g.add(tag(wire([[gx + o * .5, -.38, .3], [gx + o, -.26, .34], [e[0], -.06, .36], [e[0], .06, .3], e], col, .012), part)); }); };
  if (kind === 'dig') fan(-.62, .07, [['r0', C.s], ['r1', C.w], ['r2', C.b], ['r5', C.k], ['r6', C.r]]); else for (let i = 0; i < used; i++) fan(GL[kind][i], .042, [[i + '.0', C.s], [i + '.1', C.w], [i + '.2', C.g], [i + '.3', C.k], [i + '.4', C.r]]);
  const L = tray(w, 1, .3, lid, 0), n = kind === 'one' ? 1 : 4, cx = i => lid + (n > 1 ? -.7 + i * .335 : -.12); corners(L, lid, w, .3); [[w - .2, .025, 0, .435], [w - .2, .025, 0, -.435], [.025, .85, -w / 2 + .05, 0], [.025, .85, w / 2 - .05, 0]].forEach(([a, b, x, y]) => L.add(box(a, b, .02, mats.rubber, lid + x, y, .3, .005))); L.add(box(w - .2, .8, .04, M.plate, lid, 0, .1, .02));
  for (let i = 0; i < n; i++) { const x = cx(i); L.add(cyl(.13, .5, M.white, x, .01, .27), cyl(.1315, .11, M.cell, x, -.19, .27), cyl(.045, .05, mats.steel, x, .28, .27), cyl(.065, .1, mats.steel, x, -.3, .27, 'y', 10), box(.13, .05, .05, M.pcb, x, .355, .14, .005), box(.13, .05, .05, M.pcb, x, -.375, .14, .005), decal(.18, .1, words([['3.6 V', .8, .5]], '#1d6b35', 'center'), x, .06, .402, 400)); [.15, -.1].forEach(y => L.add(box(.29, .05, .12, mats.steel, x, y, .17, .01))); }
  const px = lid + w / 2 - .3; if (n > 1) L.add(box(.26, .34, .03, M.pcb, px - .02, -.17, .135, .005)); L.add(box(.22, .1, .12, M.white, px, .2, .2, .01)); g.add(tag(L, 'cells'));
  // The braided cable between the lid and the logger, with a white plug at each end
  const a = [px + .02, .02, .5], b = [-w / 2 + .1, -.02, .52]; [C.r, C.k, C.w, C.g, C.b].forEach((col, i) => { const o = (i - 2) * .032; g.add(tag(wire([[px + o, .2, .27], [px + o * .8, .1, .36], a], col, .011), 'cells'), tag(wire([b, [-w / 2 + .15, o * .6 - .02, .42], [-w / 2 + .19, o - .02, .27]], col, .011), 'cells')); }); g.add(tag(wire([a, [px + .14, -.04, .6], [lid + w / 2 + .1, -.06, .68], [-w / 2 - .06, -.05, .66], b], 0x17181a, .05), 'cells')); return g;
}
function loggers(p) {
  const g = new THREE.Group(), rows = []; if (p.digs) rows.push(['dig', 0, p.digs, 'SAAV']); if (p.vws) rows.push([p.one ? 'one' : 'vw', Math.min(p.vwps, 5), p.vws, 'VWP']);
  const gap = 2.75, top = (rows.length - 1) * gap / 2; rows.forEach(([k, used, n], i) => { const o = opened(k, used); o.position.set(1.15, top - i * gap - .02, 0); g.add(o); if (n > 1) g.add(decal(1.5, .34, words([[`x ${n}`, .9, .5]], '#141414'), -1.6, top - i * gap - .95, .02, 200)); }); return { g, w: 5.4, h: rows.length * gap - .1, y: .02, x: 0 };
}
// The gateway box with its door open. Door on the left, box on the right
function gateway(p) {
  const g = new THREE.Group(), bx = 1.75, dx = -2.75, shell = std(0xb9bdc3, .6), add = (o, part) => g.add(part ? tag(o, part) : o), W = 4.2, H = 5.2, t = .12;
  const b = new THREE.Group(); b.add(box(W, H, .1, shell, bx, 0, .05, .04)); [[W, t, 0, H / 2 - t / 2], [W, t, 0, -H / 2 + t / 2], [t, H, -W / 2 + t / 2, 0], [t, H, W / 2 - t / 2, 0]].forEach(([w, h, x, y]) => b.add(box(w, h, 1.9, shell, bx + x, y, .95, .05))); b.add(box(3.7, 4.6, .05, M.plate, bx, 0, .13, .02)); [-1.5, -.9, .9, 1.5].forEach(x => b.add(cyl(.045, .01, mats.dark, bx + x, 2.12, .158, 'z', 12))); [[-1.7, 2.15], [1.7, 2.15]].forEach(([x, y]) => b.add(cyl(.07, .03, mats.steel, bx + x, y, .165, 'z', 12))); add(b);
  add(box(W, H, .22, shell, dx, 0, .11, .16)); add(box(W - .3, H - .3, .03, std(0x24272a, .8), dx, 0, .225, .1)); add(box(W - .42, H - .42, .04, shell, dx, 0, .235, .1)); add(box(3.2, 3.9, .05, M.plate, dx, .1, .29, .03)); [.9, -.9].forEach(y => add(cyl(.07, .7, mats.steel, -.5, y * 1.7, .4)));
  const f = .32; // face of the door plate
  add(box(2.6, 1.62, .55, M.gate, bx + .1, 1.3, .5, .27), 'gateway'); add(decal(1.7, .55, words([['4G GATEWAY', .42, .32, .5], ['LoRa + modem', .28, .74, .5]], '#2f4858', 'center'), bx + .1, 1.35, .785, 260), 'gateway'); add(cyl(.13, .2, mats.black, bx - 1.27, 1.6, .5, 'x'), 'gateway');
  for (let i = 0; i < 2; i++) { const y = .16 - i * .24; add(box(1.05, .22, .42, mats.black, bx + .1, y, .36, .03), 'breakers'); add(box(.1, .15, .16, mats.white, bx, y, .62, .02), 'breakers'); add(decal(.34, .13, words([[i ? '15 A' : '2 A', .85, .5]], '#f3f3f0', 'center'), bx + .34, y, .575, 420), 'breakers'); }
  const batt = new THREE.Group(); batt.add(box(3.3, 1.75, 1.3, mats.dark, bx, -1.5, .85, .06), box(3.2, .12, 1.2, mats.black, bx, -.57, .85, .04), box(3.55, .2, .06, mats.steel, bx, -.95, 1.55, .02), cyl(.09, .04, mats.steel, bx - 1.62, -.95, 1.59, 'z', 6), cyl(.09, .04, mats.steel, bx + 1.62, -.95, 1.59, 'z', 6), cyl(.15, .2, mats.red, bx - 1.2, -.42, 1.05), cyl(.12, .2, mats.red, bx - 1.5, -.42, 1.15), cyl(.08, .2, mats.steel, bx + 1.2, -.42, 1.05), cyl(.13, .06, mats.steel, bx + 1.2, -.46, 1.05, 'y', 6), cyl(.11, .16, mats.dark, bx + 1.5, -.44, 1.15), decal(2.2, .5, words([[`12 V  ${p.pw.ah} Ah`, .62, .5]], '#e9ecec', 'center'), bx, -1.65, 1.506, 220)); add(batt, 'wsbattery');
  add(box(.26, .16, .14, mats.black, bx - .62, -.4, 1.12, .03), 'wsbattery');
  // Door: surge protector, injector, controller and duct
  add(box(1.35, .62, .26, mats.white, dx - .72, 1.35, f + .14, .12), 'surge'); add(box(.012, .6, .01, mats.grey, dx - .72, 1.35, f + .272, .003), 'surge'); add(decal(1.1, .16, words([['SURGE PROTECTOR', .72, .5]], '#5b6268', 'center'), dx - .72, 1.35, f + .275, 280), 'surge');
  add(box(1.2, .78, .32, mats.cream, dx - .72, .45, f + .17, .06), 'injector'); add(decal(1, .42, words([['PoE INJECTOR', .3, .3, .5], ['12 V in, 48 V out', .25, .72, .5]], '#3c4247', 'center'), dx - .7, .45, f + .335, 300), 'injector'); add(at(terminals(3, .1, mats.green, { vertical: true, height: .16, depth: .14 }), dx - 1.38, .5, f + .08), 'injector'); add(box(.12, .22, .2, mats.steel, dx - .1, .4, f + .16, .02), 'injector');
  add(box(1.4, 1.35, .38, M.victron, dx + .82, 1.02, f + .2, .05), 'mppt'); add(decal(1.2, .6, words([['SmartSolar', .24, .22, .5], ['MPPT 100/15', .34, .62, .5]], '#ffffff', 'center'), dx + .82, 1.2, f + .395, 280), 'mppt'); add(at(terminals(6, .16, mats.dark, { height: .16, depth: .06 }), dx + .82, .46, f + .36), 'mppt'); add(names(['B+', 'B\u2212', 'PV+', 'PV\u2212', 'L+', 'L\u2212'], .16, true, dx + .82, .62, f + .396, .056), 'mppt'); const li = cyl(.025, .02, mats.led, dx + 1.36, .78, f + .4, 'z', 10); add(li, 'mppt');
  add(box(2.7, .3, .36, M.grey, dx + .15, -.22, f + .18, .03)); const slits = []; for (let i = 0; i < 12; i++) add(box(.09, .12, .3, M.grey, dx - 1.02 + i * .213, -.02, f + .16, .01));
  // Wires. In the door they run through the duct, cross at the hinge in one bundle, then climb to their parts
  const mp = i => [dx + .82 + (i - 2.5) * .16, .4, f + .46], hinge = i => [-.52 + i * .045, -.3 - i * .045, .72 + (i % 2) * .05], x = (i, col, ...rest) => { const m = mp(i); add(wire([m, [m[0], .15, f + .48], [m[0] + .1, -.12, f + .4], [dx + 1.35, -.22 - i * .02, f + .42], hinge(i), ...rest], col, .026), 'mppt'); };
  x(0, C.r, [.15, -.38, .8], [bx - .72, -.36, 1.12]); add(wire([[bx - .5, -.4, 1.12], [bx - .85, -.3, 1.25], [bx - 1.2, -.3, 1.05]].reverse(), C.r, .026), 'wsbattery'); x(1, C.k, [.2, -.36, 1.3], [bx, -.22, 1.45], [bx + 1.2, -.3, 1.05]);
  x(2, C.r, [.1, -.25, .6], [bx - .75, -.1, .55], [bx - .42, -.08, .5]); x(3, C.k, [.0, -.9, .5], [-.12, -2.3, .5], [.35, -2.85, .5], [.35, -3.4, .4]); add(wire([[.55, -3.4, .4], [.55, -2.8, .4], [.02, -2.2, .4], [.0, -.4, .4], [.35, .02, .3], [bx + .3, .3, .28], [bx + .85, .1, .4], [bx + .62, -.08, .5]], C.r, .026), 'breakers');
  x(4, C.r, [.1, .05, .6], [bx - .75, .2, .55], [bx - .42, .16, .5]); x(5, C.k, [-.75, -.42, .72], [dx - .4, -.3, f + .42], [dx - 1.35, -.05, f + .4], [dx - 1.62, .3, f + .3], [dx - 1.5, .5, f + .2]);
  add(wire([[bx + .62, .16, .5], [bx + .95, .22, .55], [bx + .9, .42, .4], [.4, .42, .4], [-.3, -.1, .75], [-.75, -.32, .76], [dx - .2, -.26, f + .44], [dx - 1.4, .1, f + .44], [dx - 1.66, .45, f + .3], [dx - 1.5, .6, f + .2]], C.r, .026), 'injector');
  add(wire([[dx - .04, .4, f + .16], [dx + .18, .42, f + .2], [dx + .2, 1.1, f + .16], [dx - .04, 1.22, f + .14]], C.k, .04), 'surge'); add(wire([[dx - .04, 1.45, f + .14], [dx + .1, 1.86, f + .2], [dx + 1.1, 2.0, f + .2], [-.65, 1.95, .7], [-.15, 1.85, .8], [bx - 1.7, 1.66, .7], [bx - 1.38, 1.6, .5]], C.k, .04), 'surge');
  if (p.omni) { add(wire([[bx + 1.36, 1.2, .5], [bx + 1.75, 1.0, .55], [bx + 1.82, -.5, .5], [bx + 1.8, -2.3, .5], [bx + 1.3, -2.85, .5], [bx + 1.3, -3.4, .4]], C.k, .06), 'wsomni'); add(gland(bx + 1.3, -H / 2, .5)); } add(gland(.35, -H / 2, .45)); add(gland(.55, -H / 2, .45));
  return { g, w: 9.9, h: 6.6, y: -.2, x: -.6 };
}
let cells;
function panel(a, b) {
  const g = new THREE.Group(), nx = 6, ny = 10; cells ??= canvasTex(512, 800, (q, W, H) => { q.fillStyle = '#cfd6da'; q.fillRect(0, 0, W, H); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { q.fillStyle = (i + j) % 2 ? '#17243a' : '#1a2a45'; q.fillRect(i * W / nx + 3, j * H / ny + 3, W / nx - 6, H / ny - 6); } });
  g.add(box(a, b, .35, mats.black, 0, 0, 0, .03)); const face = mesh(new THREE.PlaneGeometry(a - .25, b - .25), new THREE.MeshStandardMaterial({ map: cells, roughness: .25, metalness: .2 }), 0, 0, .185); g.add(face); g.rotation.z = Math.PI / 2; const o = new THREE.Group(); o.add(g); o.rotation.x = -Math.PI / 6; return o;
}
function site(p, c) {
  const GX = 4.2, g = new THREE.Group(), add = (o, part) => g.add(part ? tag(o, part) : o), nS = Math.min(p.digs, 5), nV = Math.min(p.vws, 3), soil = std(0xd9a90e, 1), xs = []; let x = p.gw ? -12.5 : -(nS * 6 + nV * 5) / 2 + 2.5; const holeStart = x - 2.2;
  const vx = [], sx = []; for (let i = 0; i < nV; i++) { vx.push(x); x += 5; } for (let i = 0; i < nS; i++) { sx.push(x); x += 6; }
  // With a gateway the holes stand in front and to the left. Many holes step back so they do not hide each other
  const place = (list, dz) => list.map((v, i) => p.gw ? [-14.5 + (dz ? 5.6 : 0) + i * 2.1, 4 - i * 4.2] : [v, 0]);
  place(vx, 0).forEach(([X, Z], i) => {
    const h = 12, used = Math.min(5, p.vwps - i * 5), L = closed(p.one ? 'one' : 'vw'), k = p.one ? .5 : 1; add(box(1.7, h, 1.7, M.square, X, h / 2, Z, .16), 'vcasing'); add(box(1.72, .03, 1.72, std(0x7e141c), X, h - 2.3, Z, .01), 'vcasing'); add(cyl(.1, 1.6, M.square, X, h - 1.55, Z + .92, 'x'), 'vcasing'); L.position.set(X + 1.55 + k * .9 - .6, h - 4.2, Z + .75); add(L);
    for (let j = 0; j < used; j++) { const y = h - 3.4 - j * .42, gx = L.position.x + GL[p.one ? 'one' : 'vw'][j]; add(cyl(.1, .16, mats.grey, X - .45, y, Z + .92, 'z', 6), 'vcasing'); add(wire([[X - .45, y, Z + 1], [X - .75, y - .15, Z + 1.35], [X - 1.05 + j * .05, y - 1.6, Z + 1.3], [X - .4, h - 7.7 - j * .07, Z + 1.35], [X + .9, h - 7.8 - j * .07, Z + 1.45], [gx + .1, h - 6.6, Z + 1.3], [gx, h - 5, Z + 1.06]], C.sensor, .05), 'vcasing'); }
  });
  place(sx, 1).forEach(([X, Z]) => {
    const h = Math.max(4, c.stick * 10), ly = Math.max(1.6, h - 2.7), L = closed('dig'), S = o => add(o, 'saacap'), F = Z + .62; S(cyl(.5, h, M.redPipe, X, h / 2, Z)); S(cyl(.55, 1.3, M.pipe, X, h - .5, Z)); S(cyl(.55, 1, M.lime, X, h + .6, Z)); S(box(2, .5, 1.3, M.lime, X, h + 1.3, Z, .05)); S(box(2.02, .3, 1.32, M.lime, X, h + 1.72, Z, .05)); S(box(2.0, .03, 1.31, std(0x2c7a33), X, h + 1.56, Z, .005));
    add(box(1.5, .95, .06, M.zinc, X + .35, ly, F, .02), 'dig'); [.27, -.27].forEach(y => add(clamp(X, ly + y, Z, .5), 'dig')); L.position.set(X + 1.75, ly, F + .02); add(L);
    // Spare cable hangs in a coil on the casing
    const gx = L.position.x + GL.dig[0], coil = [], cr = Math.min(1.35, ly * .55), cy = Math.max(cr + .15, ly - .35); for (let i = 0; i <= 28; i++) { const t = i / 28 * Math.PI * 7 + 1.2; coil.push([X - .95 + Math.cos(t) * (.42 + i * .004), cy + Math.sin(t) * cr, F + .1 + i * .011]); }
    S(wire([[X - .95, h + 1.3, Z + .2], [X - 1.5, h + 1.2, Z + .3], [X - 1.65, h + .2, Z + .5], [X - 1.2, ly + 1.1, F], ...coil, [X - .4, Math.max(.2, ly - 1.75), F + .4], [X + .5, Math.max(.12, ly - 1.9), F + .4], [gx - .05, Math.max(.3, ly - 1.4), F + .3], [gx, ly - .75, F + .24]], C.k, .06));
    // A tall marker, so the hole can be found under snow
    for (let i = 0; i < 4; i++) S(cyl(.07, 3.4, i % 2 ? M.white : M.redPipe, X + .15, h - 1.4 + i * 3.4 - 1, Z - .62)); 
  });
  if (p.gw) {
    const X = GX, Pz = -1.45, by = 8, big = p.pw.w === 200, [a, b] = big ? [7.6, 13.4] : [6.7, 10], ph = a * .866, low = by + 3.5 + ph / 2, high = low + ph + .35, pt = high + 1; add(cyl(.5, pt, M.pipe, X, pt / 2, Pz)); [by + 3.2, by + 3.7, low, high, by - 3.1].forEach(y => add(clamp(X, y, Pz, .5)));
    add(box(4.2, 5.2, 1.9, std(0xb9bdc3, .6), X, by, 0, .12), 'wsbox'); add(box(4.3, 5.3, .22, std(0xc6cacf, .6), X, by, 1.02, .1), 'wsbox'); [1.2, -1.2].forEach(y => add(box(.16, .5, .16, mats.steel, X + 2.18, by + y, .95, .03), 'wsbox')); [2.85, -2.85].forEach(y => add(box(3.6, .5, .14, M.zinc, X, by + y, Pz + .62, .02), 'wsbox'));
    [low, high].forEach(y => { const o = panel(a, b); o.position.set(X, y, 1.7); add(o, 'wspanel'); [-1, 1].forEach(s => { const m = box(.3, a * .9, .2, M.zinc, 0, 0, 0, .02), q = new THREE.Group(); q.add(m); q.rotation.x = -Math.PI / 6; q.position.set(X + s * b * .22, y - .1, 1.45); add(q, 'wspanel'); }); add(box(b * .5, .3, .3, M.zinc, X, y, 1.1, .03), 'wspanel'); add(box(.4, .4, 2.4, M.zinc, X, y, -.1, .03), 'wspanel'); });
    add(wire([[X + .45, low - 1, .9], [X + .75, by + 3.6, -1.2], [X + .7, by - 2, -1.4], [X + .5, by - 4.3, -.9], [X - .5, by - 4.2, -.2], [X - 1.2, by - 2.6, .1]], C.r, .07)); add(wire([[X - .45, low - 1, .9], [X - .75, by + 3.6, -1.2], [X - .7, by - 2, -1.4], [X - .4, by - 4.0, -.9], [X - .7, by - 3.8, -.2], [X - 1, by - 2.6, .1]], C.k, .07));
    if (p.omni) { const O = X + .95, o = high + ph / 2 - 2.6; add(cyl(.24, 1.6, mats.steel, O, o, Pz), 'wsomni'); add(cyl(.15, 10, M.white, O, o + 5.6, Pz), 'wsomni'); [-.4, .4].forEach(y => add(box(1.5, .2, .4, mats.steel, X + .5, o + y - .4, Pz, .03), 'wsomni')); add(wire([[O, o - .8, Pz], [O + .1, o - 2, Pz], [X + .62, o - 3.6, Pz - .1], [X + .62, by, Pz - .1], [X + .8, by - 4, -.9], [X + 1.5, by - 4.1, -.1], [X + 1.4, by - 2.65, .1]], C.k, .08), 'wsomni'); }
  }
  const left = p.gw ? -17.2 : holeStart - .6, right = p.gw ? GX + (p.pw.w === 200 ? 7.2 : 5.8) : x - .6, R = (right - left) / 2 + 1.5, mid = (left + right) / 2, f = mesh(new THREE.CylinderGeometry(R, R, .3, 72), soil, mid, -.16, 0); f.castShadow = false; g.add(f);
  const top = p.gw ? (p.pw.w === 200 ? 25.6 : 24) + (p.omni ? 7.4 : 0) : 18.5; return { g, w: right - left + 2, h: top + 3, y: top / 2 - .6, x: mid };
}
export function buildWS(p, c) { return [p.digs + p.vws ? loggers(p) : null, p.gw ? gateway(p) : null, site(p, c)]; }
