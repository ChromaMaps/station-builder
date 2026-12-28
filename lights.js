// When each status light is on. No 3D here, so tests can read it.
// Lights stay off until the box is wired. Then each part powers up, and a reading travels:
// logger wakes, sensors answer, radio passes it on, modem sends it.
// The timing is for show. Real units blink much less often.
export const CYCLE = 5;
const start = { charger: 0, logger: .5, saa232: .9, avw200: 1.1, radio: 1.5, cell205: 1.8 };
const blips = { // start and length of each blink, in seconds within the cycle
  'logger.run': [[0, .35]], 'saa232.data': [[.5, .25], [.95, .25]], 'avw200.measure': [[1.4, .5]],
  'radio.data': [[2.2, .2], [2.65, .2]], 'cell205.data': [[3.1, .2], [3.55, .2], [4, .35]], 'charger.charging': [[1.9, .6]]
};
const steady = ['avw200.power', 'cell205.power', 'cell205.signal'];
// t: seconds since the box was wired. Returns 0 to 1, in steps, so the page redraws only when a light changes.
export function level(name, t) {
  const on = t - start[name.split('.')[0]]; if (!(on >= 0)) return 0;
  if (on < .3) return name === 'charger.check battery' ? 0 : 1; // power-up flash
  if (name === 'cell205.signal' && on < 3) return Math.floor(on / .5) % 2; // looking for a tower
  if (steady.includes(name)) return 1;
  const c = t % CYCLE; let v = 0;
  for (const [a, len] of blips[name] || []) v = Math.max(v, Math.min((c - a) / .06, (a + len + .14 - c) / .14, 1));
  return Math.round(Math.max(0, v) * 5) / 5;
}
