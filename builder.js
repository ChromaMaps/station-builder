// The builder: pick sensors, watch the box pack itself, take the code.
import { THREE, buildStation, makers } from './station.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { plan, connections, shopping, settings, partText, defaults, LIMITS, colorName } from './design.js';
import { layout, PIN } from './layout.js';
import { program, merge, addOns } from './crbasic.js';
import { FIELDS, check, readSheet, pasteCells, plain } from './calibration.js';
import { level } from './lights.js';
import { esc, calm, clamp } from './info.js';

const HTML = `<div id="b"><canvas id="bv" aria-label="Your station in 3D. Drag to turn it."></canvas>
<header><button class="back" id="bback" aria-label="Back to the start page">StationPartPicker</button></header>
<section id="pick" aria-label="Choices"><h1>What's in the ground?</h1>
<div class="count"><span>SAAVs</span><button data-n="saavs" data-d="-1" aria-label="One SAAV less">&minus;</button><output id="n-saavs"></output><button data-n="saavs" data-d="1" aria-label="One SAAV more">+</button></div>
<div class="count"><span>VWPs</span><button data-n="vwps" data-d="-1" aria-label="One VWP less">&minus;</button><output id="n-vwps"></output><button data-n="vwps" data-d="1" aria-label="One VWP more">+</button></div>
<fieldset><legend>Send data by</legend><div class="seg" data-k="link"></div></fieldset><fieldset><legend>Logger</legend><div class="seg" data-k="logger"></div></fieldset>
<fieldset id="viaset"><legend>Read VWPs with</legend><div class="seg" data-k="via"></div></fieldset><fieldset><legend>Take a reading every</legend><div class="seg" data-k="every"></div></fieldset>
<div id="result" aria-live="polite"></div></section>
<div id="tip" hidden></div>
<nav id="tabs" aria-label="Your station">${[['parts', 'Parts'], ['wires', 'Wiring'], ['code', 'Code'], ['sets', 'Settings']].map(([k, t]) => `<button data-t="${k}" aria-expanded="false">${t}</button>`).join('')}</nav>
<aside id="sheet" hidden><button id="shut" aria-label="Close">Close</button><div id="sheetin"></div></aside></div>`;
const OPT = { link: [['cell', 'Modem'], ['radio', 'Radio'], ['both', 'Both'], ['none', 'Neither']], logger: [['auto', 'Best fit'], ['cr6', 'CR6'], ['cr350', 'CR350'], ['cr310', 'CR310']], via: [['auto', 'CR6'], ['avw200', 'AVW200']], every: [[1, '1 h'], [6, '6 h'], [12, '12 h'], [24, '24 h']] };

export function openBuilder(onBack) {
  document.body.insertAdjacentHTML('beforeend', HTML); const root = document.getElementById('b'), $ = s => root.querySelector(s); document.body.style.overflow = 'hidden';
  let c = { ...defaults }, p, conns, L, tab = '', file = null, picked = '';
  try { const s = JSON.parse(localStorage.getItem('spp') || 'null'); if (s) for (const k in defaults) if (typeof s[k] === typeof defaults[k]) c[k] = s[k]; } catch { }
  c.saavs = clamp(c.saavs | 0, 0, LIMITS.saavs); c.vwps = clamp(c.vwps | 0, 0, LIMITS.vwps); for (const k in OPT) if (!OPT[k].some(o => o[0] === c[k])) c[k] = defaults[k];

  // Scene
  const r = new THREE.WebGLRenderer({ canvas: $('#bv'), antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 200); scene.background = new THREE.Color(0xf9c515); scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .46;
  const sun = new THREE.DirectionalLight(0xffffff, 1.16); sun.position.set(-6, 9, 26); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, far: 60 }); sun.shadow.radius = 4; sun.shadow.normalBias = .025; scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 100), new THREE.ShadowMaterial({ opacity: .2 })); floor.position.z = -.215; floor.receiveShadow = true; scene.add(floor);
  const st = buildStation({ glands: [], humidity: [-.38, -2.2] }); for (const k in st.parts) st.cabinet.remove(st.parts[k]); st.cabinet.remove(st.wireGroup); st.field.visible = st.door.visible = false; scene.add(st.root);
  const box = st.cabinet, spin = { yaw: -.1, pitch: .03, ty: -.1, tp: .03 }; let W, H, nar, dirty = true, shadows = true;
  function size() { W = root.clientWidth; H = root.clientHeight; nar = W <= 800; const top = nar ? Math.round(H * .5) : H; r.setSize(W, top, false); $('#bv').style.height = top + 'px'; cam.aspect = W / top; const side = nar ? 0 : (tab ? Math.min(430, W * .4) + 344 : 344), d = Math.max(nar ? 21.4 : 19.9, 2.3 + 6 / (.4252 * (nar ? cam.aspect : (W - side) / top))); const cy = nar ? .28 : .05; cam.position.set(0, cy, d); cam.lookAt(0, cy, 0); nar ? cam.clearViewOffset() : cam.setViewOffset(W, top, -(344 - (tab ? Math.min(430, W * .4) : 0)) / 2, 0, W, top); cam.updateProjectionMatrix(); dirty = true; }
  addEventListener('resize', size);

  // Parts and wires, kept between changes so only what changed moves
  const parts = {}, wires = new Map(), glandMesh = [], leaving = []; const MAKE = p => ({ logger: [p.model, () => makers.logger(p.model, PIN[p.logger], PIN[p.logger].w, PIN[p.logger].half, p.radio || (p.cell && p.small))], saa: [p.saa, () => p.saavs > 1 ? makers.saa5() : makers.saa232()], avw: ['avw', makers.avw200], mux1: ['mux', makers.mux], mux2: ['mux', makers.mux], modem: ['modem', makers.cell205], charger: ['ch', makers.charger], rail: ['rail', makers.fuses], battery: ['bat', makers.battery] });
  const curve = pts => { const P = pts.map(q => new THREE.Vector3(...q)), path = new THREE.CurvePath(); let a = P[0].clone(); for (let i = 1; i < P.length; i++) { if (i === P.length - 1) { path.add(new THREE.LineCurve3(a, P[i])); break; } const u = P[i - 1].clone().sub(P[i]), v = P[i + 1].clone().sub(P[i]), k = Math.min(.05, u.length() * .48, v.length() * .48), s = P[i].clone().addScaledVector(u.normalize(), k), e = P[i].clone().addScaledVector(v.normalize(), k); path.add(new THREE.LineCurve3(a, s)); path.add(new THREE.QuadraticBezierCurve3(s, P[i], e)); a = e; } return path; };
  const drop = o => { o.traverse(m => { m.geometry?.dispose(); }); box.remove(o); };
  function rebuild() {
    p = plan(c); conns = connections(p); L = layout(p, conns); const make = MAKE(p); let n = 0;
    for (const k in parts) if (!L.place[k] || parts[k].key !== make[k][0]) { leaving.push(parts[k]); delete parts[k]; }
    for (const k in L.place) { const [x, y] = L.place[k]; if (!parts[k]) { const g = make[k][1](); if (k === 'rail' || k === 'battery') g.scale.setScalar(.85); g.traverse(o => o.userData.part = k); g.position.set(x, y, 5); g.visible = false; box.add(g); parts[k] = { g, key: make[k][0], wait: calm ? 0 : n++ * .07, lights: [] }; g.traverse(o => { if (o.userData.light) parts[k].lights.push({ name: o.userData.light, set: o.userData.set, v: 0 }); }); } parts[k].to = [x, y, .03]; }
    const keep = new Set(); L.wires.forEach((w, i) => { const id = w.id + (w.second ? '2' : w.half ? '1' : ''), sig = JSON.stringify(w.path) + w.color; keep.add(id); const old = wires.get(id); if (old?.sig === sig) { old.w = w; return; } if (old) drop(old.m);
      const seg = 24 + w.path.length * 9, m = new THREE.Mesh(new THREE.TubeGeometry(curve(w.path), seg, w.r, w.r > .02 ? 8 : 6), new THREE.MeshStandardMaterial({ color: w.color, roughness: .5 })); m.castShadow = w.r > .025; m.receiveShadow = true; m.userData.wire = id; m.visible = false; box.add(m); wires.set(id, { m, w, sig, on: calm ? 1 : -.7 - (w.jacket ? 0 : .35) - i * .006, full: m.geometry.index.count }); });
    for (const [id, o] of wires) if (!keep.has(id)) { drop(o.m); wires.delete(id); }
    glandMesh.splice(0).forEach(drop); for (const x of L.glands) { const g = new THREE.Group(); [[.16, -3.0], [.3, -3.3]].forEach(([h, y]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, h, 8), new THREE.MeshStandardMaterial({ color: 0x141516, roughness: .9 })); m.position.set(x, y, .75); m.castShadow = true; g.add(m); }); box.add(g); glandMesh.push(g); }
    if (picked && !parts[picked]) pickPart(''); else mark(); dirty = shadows = true; words();
    try { localStorage.setItem('spp', JSON.stringify(c)); } catch { }
  }
  // Touching a part shows its own wires and fades the rest
  const uses = (w, k) => w.a.split('.')[0] === k || w.b.split('.')[0] === k || (w.jacket && conns.some(x => x.a.split('.')[0] === w.a && x.b.split('.')[0] === k)) || (w.jacket && w.id.startsWith('mux') && (k === 'mux' + w.id[4] || k === 'logger'));
  function mark() { for (const { m, w } of wires.values()) { const off = picked && !uses(w, picked); m.material.transparent = !!off; m.material.opacity = off ? .1 : 1; m.material.needsUpdate = true; m.castShadow = !off && w.r > .025; } dirty = shadows = true; }
  function pickPart(k) { picked = k; const t = $('#tip'); t.hidden = !k; if (k) { const [a, b] = partText(p)[k], list = conns.filter(x => [x.a, x.b].some(q => q.split('.')[0] === k)).length; t.innerHTML = `<b>${esc(a)}</b><p>${esc(b)}</p><span>${list} connection${list === 1 ? '' : 's'}</span>`; } mark(); }

  // Drag to turn, tap to pick
  const cv = $('#bv'), ray = new THREE.Raycaster(); let drag = null; cv.style.touchAction = 'none';
  cv.onpointerdown = e => { drag = [e.clientX, e.clientY, spin.ty, spin.tp, false]; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (Math.hypot(dx, dy) > 6) drag[4] = true; if (drag[4]) { spin.ty = clamp(drag[2] + dx * .005, -.75, .75); spin.tp = clamp(drag[3] + dy * .004, -.3, .4); } };
  cv.onpointerup = e => { if (drag && !drag[4]) { const b = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const hit = ray.intersectObjects(Object.values(parts).map(q => q.g), true)[0]?.object.userData.part || ''; pickPart(hit === picked ? '' : hit); } drag = null; }; cv.onpointercancel = () => drag = null;

  // Words and sheets
  function words() {
    $('#n-saavs').textContent = c.saavs; $('#n-vwps').textContent = c.vwps; root.querySelectorAll('[data-n]').forEach(b => b.disabled = b.dataset.d < 0 ? c[b.dataset.n] <= 0 : c[b.dataset.n] >= LIMITS[b.dataset.n]);
    $('#viaset').hidden = !(p.logger === 'cr6' && c.vwps && c.vwps <= 16); root.querySelectorAll('.seg input').forEach(i => i.checked = String(c[i.name.slice(2)]) === i.value);
    const got = [p.model, p.saa, p.via === 'avw200' && 'AVW200', p.muxes && (p.muxes > 1 ? '2 x ' : '') + 'AM16/32B', p.modem && 'CELL205'].filter(Boolean);
    $('#result').innerHTML = `<b>${got.map(esc).join(' + ')}</b>${p.why.map(w => `<p>${esc(w)}</p>`).join('')}`; if (tab) sheet();
  }
  const nice = t => { const [a, ...b] = t.split('.'); const n = { logger: p.L.name, saa: p.saa, avw: 'AVW200', mux1: p.muxes > 1 ? 'AM16/32B no. 1' : 'AM16/32B', mux2: 'AM16/32B no. 2', modem: 'CELL205', charger: 'CH201', rail: '', battery: 'Battery' }[a] ?? a; return [n, (a === 'saa' ? b.join('.').replace(/^(\d)(A|B|12|G|S)$/, (m, i, t) => (p.saavs > 1 ? `port ${i} ` : '') + t) : b.join('.')).replace(/^12V [abcd]$/, '12 V block').replace('12V in', '12 V block').replace('F1', 'Load fuse').replace('F2', 'Battery fuse').replace(/^GS?\d$/, a === 'logger' ? 'G' : '$&').replace(/^(OH|OL|EH|EL)$/, m => ({ OH: 'COM ODD H', OL: 'COM ODD L', EH: 'COM EVEN H', EL: 'COM EVEN L' }[m])).replace('12V-2', '12V').replace('CSIO', 'CS I/O').replace('RS232', 'RS-232')].filter(Boolean).join(' '); };
  // VWP calibration boxes. The values live in this page only
  const cal = Array.from({ length: LIMITS.vwps }, () => ({})); let calOpen = false;
  const calNote = () => { const r = cal.slice(0, c.vwps).map(check), done = r.filter(x => x.ready).length; return { done: done === c.vwps ? 'All filled in' : done ? `${done} of ${c.vwps} filled in` : 'Optional', bad: r.flatMap((x, i) => x.bad.map(([k, t]) => [i, k, t])) }; };
  const calBad = n => n.bad.slice(0, 4).map(([i, , t]) => `<p class="warn">VWP ${i + 1}: ${t}</p>`).join('');
  const calBox = () => { const n = calNote(); return `<details class="cal"${calOpen ? ' open' : ''}><summary><b>VWP calibration</b><span id="caln">${n.done}</span></summary><p>Fill this in to get kPa from the logger. Without it, you still get the raw readings. CF and Tk are on the calibration sheet, in kPa. L0 and T0 are your site zero readings: B units and °C.</p><table><thead><tr><th><span class="sr">VWP</span></th>${FIELDS.map(f => `<th scope="col">${f[1]}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: c.vwps }, (_, i) => `<tr><th scope="row">${i + 1}</th>${FIELDS.map(([k, t]) => `<td><input data-cal="${i}.${k}" aria-label="VWP ${i + 1} ${t}" value="${esc(cal[i][k] || '')}" autocomplete="off" spellcheck="false"${n.bad.some(b => b[0] === i && b[1] === k) ? ' aria-invalid="true"' : ''}></td>`).join('')}</tr>`).join('')}</tbody></table><div id="calw" aria-live="polite">${calBad(n)}</div><p>You can paste cells from a spreadsheet, or the whole text of an RST sheet. No correction for air pressure. Values are not saved when you close the page.</p></details>`; };
  const shown = t => t.length > 24000 ? t.slice(-24000) : t;
  function calRead() { const n = calNote(); $('#caln').textContent = n.done; $('#calw').innerHTML = calBad(n); root.querySelectorAll('[data-cal]').forEach(e => { const [i, k] = e.dataset.cal.split('.'); if (e.value !== (cal[i][k] || '')) e.value = cal[i][k] || ''; n.bad.some(b => b[0] === +i && b[1] === k) ? e.setAttribute('aria-invalid', 'true') : e.removeAttribute('aria-invalid'); }); $('#sheet pre code').textContent = shown(code().text); }
  root.addEventListener('input', e => { const k = e.target.dataset?.cal?.split('.'); if (k) { cal[k[0]][k[1]] = e.target.value; calRead(); } });
  root.addEventListener('focusout', e => { const k = e.target.dataset?.cal?.split('.'); if (k && k[1] !== 'sn' && cal[k[0]][k[1]]) { cal[k[0]][k[1]] = plain(cal[k[0]][k[1]]); calRead(); } });
  root.addEventListener('paste', e => { const k = e.target.dataset?.cal?.split('.'); if (!k) return; const t = e.clipboardData.getData('text'), s = readSheet(t); if (!s && !/[\t\n]/.test(t.trim())) return; e.preventDefault(); if (s) Object.assign(cal[k[0]], s); else for (const [i, f, v] of pasteCells(t, +k[0], FIELDS.findIndex(f => f[0] === k[1]), c.vwps)) cal[i][f] = v; for (const r of cal) for (const f of ['cf', 'l0', 'tk', 't0']) if (r[f]) r[f] = plain(r[f]); calRead(); });
  root.addEventListener('toggle', e => { if (e.target.classList?.contains('cal')) calOpen = e.target.open; }, true);
  function code() { p.cal = cal; const m = file && p.saavs ? merge(file.text, p, c.every) : null; return m && m.text ? { text: m.text, m, name: file.name.replace(/\.[^.]+$/, '') + '-station.' + p.L.ext } : { text: p.saavs ? addOns(p, c.every) : program(p, c.every), m, name: 'station.' + p.L.ext }; }
  function sheet() {
    const el = $('#sheetin'); let h = '';
    if (tab === 'parts') h = `<h2>Parts</h2><table><tbody>${shopping(p).map(q => `<tr><td>${q.qty}</td><td><b>${esc(q.name)}</b>${q.note ? `<small>${esc(q.note)}</small>` : ''}</td><td>${esc(q.by)}</td></tr>`).join('')}</tbody></table><button class="act" data-csv>Download list</button>`;
    if (tab === 'wires') { const gs = [...new Set(conns.map(x => x.group))]; h = `<h2>Wiring</h2>${gs.map(g => `<h3>${g}</h3><table><tbody>${conns.filter(x => x.group === g).map(x => `<tr><td><i style="background:#${x.color.toString(16).padStart(6, '0')}"></i><span class="sr">${colorName[x.color] || ''}</span></td><td>${esc(nice(x.a))}</td><td>${esc(nice(x.b))}</td></tr>`).join('')}</tbody></table>`).join('')}<p class="fine">Cable colours differ by maker. Go by the terminal name. Ground wires for lightning are not shown. Follow the manuals on site.</p>`; }
    if (tab === 'code') { const o = code(), all = [...(o.m?.errors || []), ...(o.m?.warnings || [])]; h = `<h2>Code</h2>${p.saavs ? `<label class="drop"><input type="file" id="fg" accept=".cr6,.crb,.cr300,.cr350,.txt,.CR6,.CRB,.CR300"><b>${file ? esc(file.name) : 'Add your File Generator program'}</b><span>${file ? (o.m?.text ? 'Station code added. Tap to change the file.' : 'Could not add the station code.') : 'Measurand writes the SAAV part. This adds the rest. The file stays on your computer.'}</span></label>` : ''}${all.map(w => `<p class="warn">${esc(w)}</p>`).join('')}${c.vwps ? calBox() : ''}<div class="row"><button class="act" data-copy>Copy code</button><button class="act alt" data-save>Download ${esc(o.name.split('.').pop())}</button></div><pre tabindex="0"><code>${esc(shown(o.text))}</code></pre>${o.text.length > 24000 ? '<p class="fine">Showing the end of the program. Copy and Download give all of it.</p>' : ''}<p class="fine">Compile it in CRBasic Editor before it goes on a logger.</p>${p.via === 'direct' ? '<p class="fine">"Could not compile program" can mean an old CR6 compiler. The early 2021 one stops on VibratingWire. Install the newest CR6 OS download from Campbell Scientific.</p>' : ''}`; }
    if (tab === 'sets') h = `<h2>Settings</h2>${settings(p).map(([a, w, rows]) => `<h3>${esc(a)}<small>${esc(w)}</small></h3><table><tbody>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</tbody></table>`).join('')}`;
    const y = el.parentElement.scrollTop; el.innerHTML = h; el.parentElement.scrollTop = y;
  }
  function show(t) { tab = tab === t ? '' : t; $('#sheet').hidden = !tab; root.classList.toggle('open', !!tab); root.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-expanded', b.dataset.t === tab)); if (tab) { sheet(); $('#sheet').scrollTop = 0; } size(); }
  const save = (text, name, type = 'text/plain') => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  root.querySelectorAll('.seg').forEach(s => { const k = s.dataset.k; s.innerHTML = OPT[k].map(([v, t]) => `<label><input type="radio" name="b-${k}" value="${v}"><span>${t}</span></label>`).join(''); s.onchange = e => { c[k] = k === 'every' ? +e.target.value : e.target.value; rebuild(); }; });
  root.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.n) { c[b.dataset.n] = clamp(c[b.dataset.n] + +b.dataset.d, 0, LIMITS[b.dataset.n]); rebuild(); } else if (b.dataset.t) show(b.dataset.t); else if (b.id === 'shut') show(tab); else if ('copy' in b.dataset) { try { await navigator.clipboard.writeText(code().text); b.textContent = 'Copied'; } catch { b.textContent = 'Use Download instead'; } setTimeout(() => b.textContent = 'Copy code', 1800); } else if ('save' in b.dataset) { const o = code(); save(o.text.replace(/\r?\n/g, '\r\n'), o.name); } else if ('csv' in b.dataset) save('Quantity,Part,Maker,Note\r\n' + shopping(p).map(q => [q.qty, q.name, q.by, q.note].map(v => `"${v}"`).join(',')).join('\r\n'), 'station-parts.csv', 'text/csv'); else if (b.id === 'bback') close(); };
  root.addEventListener('change', async e => { if (e.target.id !== 'fg' || !e.target.files[0]) return; const f = e.target.files[0]; file = { name: f.name, text: new TextDecoder('windows-1252').decode(await f.arrayBuffer()) }; sheet(); });
  const key = e => { if (e.key === 'Escape') tab ? show(tab) : pickPart(''); }; addEventListener('keydown', key);

  let last = performance.now(), wired = null, raf; const ease = t => 1 - Math.pow(1 - t, 3);
  function tick(now, step) {
    const dt = step ?? Math.min(.05, (now - last) / 1000); last = now; let move = false;
    if (Math.abs(spin.ty - spin.yaw) + Math.abs(spin.tp - spin.pitch) > .0005) { const k = calm ? 1 : 1 - Math.exp(-dt * 12); spin.yaw += (spin.ty - spin.yaw) * k; spin.pitch += (spin.tp - spin.pitch) * k; move = true; }
    for (const q of Object.values(parts)) { if (q.wait > 0) { q.wait -= dt; move = true; continue; } q.g.visible = true; const P = q.g.position, d = Math.abs(P.x - q.to[0]) + Math.abs(P.y - q.to[1]) + Math.abs(P.z - q.to[2]); if (d > .002) { const k = calm ? 1 : 1 - Math.exp(-dt * 7); P.x += (q.to[0] - P.x) * k; P.y += (q.to[1] - P.y) * k; P.z += (q.to[2] - P.z) * k; if (d < .01) P.set(...q.to); move = shadows = true; } }
    for (let i = leaving.length; i--;) { const o = leaving[i].g; o.position.z += dt * 14; if (calm || o.position.z > 5) { drop(o); leaving.splice(i, 1); } move = shadows = true; }
    let busy = false; for (const o of wires.values()) if (o.on < 1) { o.on = Math.min(1, o.on + dt * 1.5); o.m.visible = o.on > 0; const rad = o.w.r > .02 ? 48 : 36; o.m.geometry.setDrawRange(0, o.on >= 1 ? Infinity : Math.floor(ease(Math.max(0, o.on)) * o.full / rad) * rad); busy = move = true; if (o.on >= 1 && o.w.r > .025) shadows = true; }
    if (busy) wired = null; else wired ??= now; const t = self.__led ?? (wired === null ? -1 : (now - wired) / 1000); let lit = false;
    for (const q of Object.values(parts)) for (const l of q.lights) { const v = calm ? +(wired !== null && !/check/.test(l.name)) : level(l.name, t); if (v !== l.v) { l.set(l.v = v); lit = true; } }
    if (move || dirty || lit) { box.rotation.set(spin.pitch, spin.yaw, 0); if (shadows || Math.abs(spin.ty - spin.yaw) > .0005) r.shadowMap.needsUpdate = true; shadows = dirty = false; r.render(scene, cam); }
  }
  const loop = now => { tick(now); raf = requestAnimationFrame(loop); };
  function close() { cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('keydown', key); root.remove(); document.body.style.overflow = ''; r.dispose(); r.forceContextLoss(); onBack?.(); }
  size(); rebuild(); if (self.__stop) self.__b = { set: n => { Object.assign(c, n); rebuild(); }, run: s => { for (let i = 0; i < s * 30; i++) tick(performance.now(), 1 / 30); }, show, pick: pickPart, spin, get plan() { return p; }, file: f => { file = f; if (tab) sheet(); } }; else raf = requestAnimationFrame(loop);
}
