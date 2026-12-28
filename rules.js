// Which modules a station needs. No 3D here, so the builder and the tests can share it.
/* Build rules. Sources: Campbell Scientific product pages for CR6, CR310 and CELL205.
   CR6: radio built in (CR6-RF407) or separate. CELL205 connects to CS I/O.
   CR310: one radio or modem built in. A separate CELL205 needs an RS-232 port. */
export function plan(c) {
  const cell = c.link !== 'radio', radio = c.link !== 'cell', p = { charger: 1, fuses: 1, battery: 1 }, notes = []; let name = 'CR6', built = '';
  if (c.saa) p.saa232 = 1; if (c.vwp) p.avw200 = 1;
  if (c.logger === 'cr6') {
    p.cr6 = 1; if (cell) p.cell205 = 1;
    if (radio && c.built) { name = 'CR6-RF407'; built = 'radio'; notes.push('The radio is inside the logger. One less module to wire.'); } else if (radio) { p.radio = 1; notes.push('A separate RF407 suits a CR6 you already own.'); }
    if (cell && !radio) notes.push('The CELL205 plugs into the CS I/O port.');
  } else {
    p.cr310 = 1;
    if (cell && radio) { name = 'CR310-RF407'; built = 'radio'; p.cell205 = 1; if (c.saa && c.vwp) return { p, name, built, cell, radio, full: 1, note: 'The CR310 runs out of serial ports with all of this. Use the CR6.' }; notes.push('Radio inside the CR310. The CELL205 takes an RS-232 port.'); }
    else if (radio) { name = 'CR310-RF407'; built = 'radio'; notes.push('On a CR310 the radio is always built in.'); }
    else if (c.built) { name = 'CR310-CELL205'; built = 'cell'; notes.push('The modem is inside the logger.'); }
    else if (c.saa && c.vwp) { p.cell205 = 1; return { p, name, built, cell, radio, full: 1, note: 'No serial port left for a separate modem. Choose built in, or the CR6.' }; }
    else { p.cell205 = 1; notes.push('The CELL205 takes an RS-232 port.'); }
  }
  return { p, name, built, cell, radio, note: notes.join(' ') };
}
