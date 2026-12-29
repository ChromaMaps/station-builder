# StationPartPicker

Design a SAAV and VWP logger station in 3D. 

Choose the SAAVs, the VWPs and how data gets home. The builder picks the Campbell Scientific parts, wires them in 3D, and writes the parts list, wiring list, CRBasic code and settings.

**Two systems:** the switch at the bottom changes between a Campbell station and a Worldsensing one. Worldsensing uses small battery radio loggers at the hole and one solar powered 4G gateway. It needs no logger code, so the Setup panel replaces it. Its rules come from Worldsensing, Victron and Tycon data sheets.

**More than one SAAV:** each has its own depth and stick-up. The full code is for one SAAV so far.

**SAAV code:** type the borehole depth and stick-up, and paste the SAAV's segment serial numbers. The tool writes the whole program for one SAAV up to 100 m. `ownsaav.js` has our own SAAV code. It is new and has not run on a real SAAV yet. You can also pick Measurand's code, which is not in this repository: open any existing SAAV station program once. It is read in the browser, cleaned of names and serial numbers, and not sent anywhere.

**Try it:** https://chromamaps.github.io/station-builder/

**Power:** the Power panel sizes the battery and solar panel for an Alberta winter. `power.js` lists where each number comes from.

**Save:** a station file and a field sheet to print. Both are made in the browser.

**Checked:** CR6, CR350 and CR310 programs compile with Campbell Scientific's compilers. On a simulated SAAV, our SAAV code sent the same bytes as Measurand's program and stored the same data. Nothing has run on a logger, so bench test before field use.

The earth wiring is left out of the picture to keep it readable. A real station still needs it.

The build rules come from Campbell Scientific manuals and have not been tested on hardware. Terminal order in the picture is simplified.
