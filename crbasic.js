// Writes the CRBasic program. SAAV code comes from Measurand's File Generator, which leaves USER blocks for added code.
// Two scans, as in working stations: a 15 minute scan for the station's own health, and a second one for the sensors.
// This file fills those blocks. The person's file is read in the browser and never sent anywhere.
import { check, code } from './calibration.js';
const pad = (n, t) => t.split('\n').map(l => l ? ' '.repeat(n) + l : l).join('\n');
export function blocks(p, every = 6) {
  const b = { constants: '', variables: '', tables: '', init: '', scan: '', health: '' }, n = p.vwps, L = p.L, sw = p.logger === 'cr310' ? s => `SW12(${s})` : s => `SW12(SW12_1,${s})`;
  if (n) {
    b.constants += `Const VWP_COUNT = ${n}\n'Steinhart-Hart values for a 3K thermistor. Check your VWP sheet.\nConst THERM_A = 1.40503E-3\nConst THERM_B = 2.36939E-4\nConst THERM_C = 1.01266E-7\n`;
    b.variables += `'VWP_Raw: frequency, amplitude, signal to noise, noise frequency, decay, ${p.via === 'direct' ? 'temperature' : 'thermistor ohms'}\nPublic VWP_Raw(VWP_COUNT,6)\nPublic VWP_BUnits(VWP_COUNT), VWP_TempC(VWP_COUNT), VWP_kPa(VWP_COUNT)\nPublic VWP_CF(VWP_COUNT), VWP_B0(VWP_COUNT), VWP_TK(VWP_COUNT), VWP_T0(VWP_COUNT)\n${p.via === 'avw200' ? `Public VWP_Result${n === 2 ? '(2)' : ''} 'AVW200: 0 is good, -3 is the first try after power up, 1 or more counts failures\nDim VWP_LnR\n` : ''}${p.muxes > 1 ? `'Each multiplexer needs its own file name. Left empty, so no files are saved\nDim VWP_File1 As String, VWP_File2 As String\n` : ''}Dim VWP_n\nUnits VWP_kPa = kPa\nUnits VWP_TempC = DegC\n`;
    b.tables += `DataTable(VWP,True,-1)\n  Sample(VWP_COUNT,VWP_kPa(),IEEE4)\n  Sample(VWP_COUNT,VWP_BUnits(),IEEE4)\n  Sample(VWP_COUNT,VWP_TempC(),IEEE4)\n${p.via === 'avw200' ? `  Sample(${n === 2 ? 2 : 1},VWP_Result${n === 2 ? '()' : ''},FP2)\n` : ''}EndTable\n`;
    b.init += `'Calibration: kPa = CF*(B0 - B) - TK*(T0 - T). B0 and T0 are the site zero readings.\n'CF 0 means not filled in, and kPa is then NAN. Raw readings are always stored.\n` + Array.from({ length: n }, (_, i) => { const v = check(p.cal?.[i]), k = i + 1; return `VWP_CF(${k}) = ${code(v.cf)} : VWP_B0(${k}) = ${code(v.l0)} : VWP_TK(${k}) = ${code(v.tk)} : VWP_T0(${k}) = ${code(v.t0)}${v.sn ? ` 'Serial ${v.sn}` : ''}`; }).join('\n') + '\n';
    let read = '';
    if (p.via === 'direct' && !p.muxes) read = `VibratingWire(VWP_Raw(1,1),VWP_COUNT,U1,1500,3500,1,0.01,"",60,THERM_A,THERM_B,THERM_C)\n`;
    else if (p.via === 'direct') for (let m = 1; m <= p.muxes; m++) {
      const res = m > 1 ? 'U11' : 'U2', from = 16 * m - 15, to = Math.min(16 * m, n);
      read += `'Multiplexer ${m}: VWP ${from} to ${to}\nPortSet(${res},1)\nDelay(0,150,mSec)\nFor VWP_n = ${from} To ${to}\n  PulsePort(U1,10000)\n  Delay(0,20,mSec)\n  VibratingWire(VWP_Raw(VWP_n,1),1,U${4 * m - 1},1500,3500,1,0.01,${p.muxes > 1 ? 'VWP_File' + m : '""'},60,THERM_A,THERM_B,THERM_C)\nNext VWP_n\nPortSet(${res},0)\n`;
    } else {
      b.init += `'Power the AVW200, and let the logger talk to it without PakBus encryption\n${sw(1)}\nEncryptExempt(200,200)\n`;
      const call = (res, ch, i, reps) => `AVW200(${res},ComRS232,0,200,VWP_Raw(${i},1),${ch},1,${reps},1500,3500,1,_60Hz,1,0)\n`;
      const bad = (res, i) => `If ${res} <> 0 Then\n  VWP_Raw(${i},1) = NAN\n  VWP_Raw(${i},6) = NAN\nEndIf\n`;
      read = `SerialOpen(ComRS232,38400,4,0,10000)\n` + (p.muxes ? call('VWP_Result', 1, 1, 'VWP_COUNT') : n === 2 ? call('VWP_Result(1)', 1, 1, 1) + call('VWP_Result(2)', 2, 2, 1) : call('VWP_Result', 1, 1, 1));
      read += `'No answer means no reading. Never store the last one again\n` + (p.muxes ? `For VWP_n = 1 To VWP_COUNT\n${pad(2, bad('VWP_Result', 'VWP_n'))}Next VWP_n\n` : n === 2 ? bad('VWP_Result(1)', 1) + bad('VWP_Result(2)', 2) : bad('VWP_Result', 1));
    }
    const temp = p.via === 'direct' ? `  VWP_TempC(VWP_n) = VWP_Raw(VWP_n,6)\n` : `  VWP_LnR = LN(VWP_Raw(VWP_n,6))\n  VWP_TempC(VWP_n) = 1/(THERM_A+THERM_B*VWP_LnR+THERM_C*VWP_LnR^3)-273.15\n`;
    if (p.via === 'avw200') read += `SerialClose(ComRS232)\n`;
    b.scan += `${read}For VWP_n = 1 To VWP_COUNT\n  VWP_BUnits(VWP_n) = VWP_Raw(VWP_n,1)^2/1000\n${temp}  VWP_kPa(VWP_n) = VWP_CF(VWP_n)*(VWP_B0(VWP_n)-VWP_BUnits(VWP_n))-VWP_TK(VWP_n)*(VWP_T0(VWP_n)-VWP_TempC(VWP_n))\n  If VWP_CF(VWP_n) = 0 Then VWP_kPa(VWP_n) = NAN\nNext VWP_n\nCallTable VWP\n`;
  }
  // The station's own health, every 15 minutes, stored every hour
  b.variables += `'Station health\nPublic Station_Batt, Station_TempC\nUnits Station_Batt = V\nUnits Station_TempC = DegC\n`;
  let store = `  Minimum(1,Station_Batt,FP2,False,False)\n  Sample(1,Station_TempC,FP2)\n`; b.health = `Battery(Station_Batt)\nPanelTemp(Station_TempC,60)\n`;
  if (p.cell) {
    b.variables += `Public Cell_Signal, Cell_Quality\nUnits Cell_Signal = dBm\nUnits Cell_Quality = dB\n`;
    store += `  Sample(1,Cell_Signal,IEEE4)\n  Sample(1,Cell_Quality,IEEE4)\n`; b.health += `Cell_Signal = Settings.CellRSSI\nCell_Quality = Settings.CellRSRQ\n`;
  }
  if (p.sdi) {
    b.variables += `'CH201 charger. State: -1 fault, 0 no charge, 1 current limited, 2 cycle, 3 float\nPublic CH201(9)\nAlias CH201(1) = Charger_BattV\nAlias CH201(2) = Charger_BattA\nAlias CH201(3) = Charger_LoadA\nAlias CH201(4) = Charger_In1V\nAlias CH201(5) = Charger_In2V\nAlias CH201(6) = Charger_TempC\nAlias CH201(7) = Charger_State\nAlias CH201(8) = Charger_Source\nAlias CH201(9) = Charger_CheckBatt\n`;
    store += `  Sample(9,CH201(),FP2)\n`; b.health += `'CH201 TX goes to ${p.sdi}\nSDI12Recorder(CH201(),${p.sdi},0,"MC!",1,0)\n`;
  }
  b.tables += `DataTable(STATION,True,-1)\n  DataInterval(0,1,Hr,10)\n${store}EndTable\n`; b.health += `CallTable STATION\n`;
  if (p.cell && p.radio) b.init += `'This station passes the radio stations on to the modem\nSettings.IsRouter = -1\n`;
  return b;
}
const head = (p, every) => `'${p.model} station: ${[p.saavs && `${p.saavs} SAAV`, p.vwps && `${p.vwps} VWP`].filter(Boolean).join(', ') || 'health readings only'}. Written by StationPartPicker.\n'Check it in CRBasic Editor before it goes on a logger.\n`;
const first = b => `Scan(15,Min,0,0)\n${pad(2, b.health)}NextScan\nSlowSequence\n`;
// A whole program, for a station with no SAAV
export function program(p, every = 6) {
  const b = blocks(p, every);
  return `${head(p, every)}SequentialMode\n\n${b.constants}\n${b.variables}\n${b.tables}\nBeginProg\n${pad(2, b.init)}${pad(2, b.scan ? first(b) : first(b).replace('SlowSequence\n', ''))}${b.scan ? `  Scan(${every},Hr,0,0)\n${pad(4, b.scan)}  NextScan\n` : ''}EndProg\n`.replace(/\n{3,}/g, '\n\n');
}
const MARK = { constants: 'USER declared Constants', variables: 'USER declared Variables', tables: 'USER declared Data Tables', init: 'USER program initializations', scan: 'USER program code to execute in Main Scan Loop' };
// Puts the blocks into a File Generator program. Returns { text, errors, warnings }
export function merge(source, p, every = 6) {
  const b = blocks(p, every), nl = source.includes('\r\n') ? '\r\n' : '\n', lines = source.split(/\r?\n/), errors = [], warnings = [];
  if (!/Measurand/i.test(source)) errors.push('This does not look like a File Generator program.');
  const num = re => +(source.match(re)?.[1] ?? NaN), count = num(/^\s*Const NUM_SAAS\s*=\s*(\d+)/mi), port = num(/^\s*Const SAA1_COM_PORT\s*=\s*(\d+)/mi);
  if (count && count !== p.saavs) warnings.push(`This file has ${count} SAAV${count > 1 ? 's' : ''}. Your station has ${p.saavs}.`);
  if (port && port !== p.L.saaPort) warnings.push(`This file reads the SAAV on another port. Pick ${p.L.port} for a ${p.L.name} in the File Generator.`);
  const box = num(/^\s*Const SAA1_232_5_PORT\s*=\s*(\d+)/mi); if (box === 0 && p.saavs > 1) warnings.push('This file does not use an SAA232-5.');
  for (const [k, mark] of Object.entries(MARK)) {
    if (!b[k]) continue; const i = lines.findIndex(l => l.trim() === "' " + mark), s = i < 0 ? -1 : lines.findIndex((l, j) => j > i && /> START </.test(l)), e = s < 0 ? -1 : lines.findIndex((l, j) => j > s && /> END </.test(l));
    if (e < 0) { errors.push(`The "${mark}" block is missing.`); continue; }
    if (lines.slice(s + 1, e).some(l => l.trim())) warnings.push(`"${mark}" already had code. The new code goes after it.`);
    const ind = lines[s].match(/^\s*/)[0]; lines.splice(e, 0, ...b[k].trimEnd().split('\n').map(l => ind + l));
  }
  // The health scan goes in front of the generator's main loop, which becomes the second scan
  const loop = lines.findIndex(l => /generated Main Scan Loop/i.test(l)), at = loop < 0 ? -1 : lines.findIndex((l, j) => j > loop && /^\s*Scan\s*\(/i.test(l));
  if (at < 0) errors.push('The main scan is missing.');
  else {
    if (lines.some(l => /^\s*SlowSequence\b/i.test(l))) errors.push('This program already has a second scan. Use a new File Generator file.');
    const t = lines[at].match(/Scan\s*\(\s*(\d+)\s*,\s*(\w+)/i); if (t && !(+t[1] === every && /^hr$/i.test(t[2]))) warnings.push(`This file reads every ${t[1]} ${t[2]}. Your station is set to every ${every} hr. The file wins.`);
    const ind = lines[at].match(/^\s*/)[0]; lines.splice(at, 0, ...first(b).trimEnd().split('\n').map(l => ind + l));
  }
  return { text: errors.length ? '' : lines.join(nl), errors, warnings };
}
// What to show when the station has a SAAV and no file has been added yet
export function addOns(p, every = 6) {
  const b = blocks(p, every), t = Object.entries(MARK).filter(([k]) => b[k]).map(([k, m]) => `'===== Goes in "${m}" =====\n${b[k]}`).concat(`'===== Goes just before the main Scan =====\n${first(b)}`).join('\n');
  return head(p, every) + `'The SAAV part comes from Measurand's File Generator. Add that file above and this code goes in for you.\n\n` + t;
}
