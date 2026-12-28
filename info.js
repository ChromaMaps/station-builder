// Words shared by the page: what each part does, sample code and sample settings.
export const parts = {
  logger: { cr6: ['CR6 logger', 'Runs the program and stores the readings. It has room for every module here.'], cr310: ['CR310 logger', 'Runs the program and stores the readings. The RF407 radio is built in.'] },
  saa232: ['SAA232', 'Sits between the SAAV cable and the logger. One SAAV each. For two to five, the builder picks the SAA232-5.'],
  avw200: ['AVW200', 'Reads the piezometer and passes the reading to the logger. Two VWPs plug straight in.'],
  cell205: ['Modem', 'A CELL205. Sends data home over 4G LTE. The logger can switch it off between calls to save power.'],
  radio: ['RF407 radio', 'Links nearby stations, so one modem can serve the whole slope.'],
  charger: ['Charge Controller', 'A CH201. Takes solar power, charges the battery and feeds the logger. A CH150 suits smaller solar panels.'],
  fuses: ['Terminals and fuses', 'The grey blocks share out 12 V. The black ones hold the fuses.'],
  battery: ['12 V battery', 'Carries the station through dark weeks.']
};
export const partInfo = (k, logger) => k === 'logger' ? parts.logger[logger] : parts[k];
export const code = `' One piezometer on the AVW200, over RS-232
SerialOpen(ComRS232,38400,4,0,10000)
AVW200(Result,ComRS232,0,200,VW(1),1,1,1,1500,3500,1,_60Hz,1,0)
Bunits = VW(1)^2 / 1000`;
export const settings = [['Device Config', [['Station name', 'STATION-01'], ['PakBus address', '101']]], ['Radio', [['Network ID', '4200'], ['Hop sequence', '3'], ['Neighbours allowed', '102 to 104']]], ['Modem and LoggerNet', [['APN', 'From your SIM provider'], ['PakBus/TCP port', '6785'], ['Collect data', 'Every 6 hours']]]];
export const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export function fillOutput(codeEl, setEl, copyBtn) {
  codeEl.textContent = code;
  setEl.innerHTML = settings.map(([h, r]) => `<div><h3>${h}</h3><dl>${r.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>`).join('');
  copyBtn.onclick = async () => { try { await navigator.clipboard.writeText(code); copyBtn.textContent = 'Copied'; } catch { copyBtn.textContent = 'Select the code to copy'; } setTimeout(() => copyBtn.textContent = 'Copy code', 1800); };
}
export function openButtons() {
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = async () => { if (self.__building) return; self.__building = true; try { (await import('./builder.js')).openBuilder(() => { self.__building = false; self.__wake?.(); }); } catch { self.__building = false; b.textContent = 'Could not open. Try again'; } });
}

// Drag to turn, with limits. Vertical swipes still scroll the page on a phone.
export function turn(el, s, { x = [-.7, .9], y = [-.25, .5], onMove } = {}) {
  let d; const cl = (v, [a, b]) => Math.min(b, Math.max(a, v)); el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', e => d = [e.clientX, e.clientY, s.yaw, s.pitch]); addEventListener('pointerup', () => d = null); addEventListener('pointercancel', () => d = null);
  addEventListener('pointermove', e => { if (!d) return; s.yaw = cl(d[2] + (e.clientX - d[0]) * .006, x); if (e.pointerType === 'mouse') s.pitch = cl(d[3] + (e.clientY - d[1]) * .004, y); onMove?.(); });
}
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
