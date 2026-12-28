# StationPartPicker

Design a SAAV and VWP logger station in 3D. 

Choose the SAAVs, the VWPs and how data gets home. The builder picks the Campbell Scientific parts, wires them in 3D, and writes the parts list, wiring list, CRBasic code and settings.

**SAAV code:** type the borehole depth and stick-up, and paste the SAAV's segment serial numbers. The tool writes the whole program for one SAAV up to 100 m. The SAAV routines belong to Measurand and are not in this repository, so the public page asks for any existing SAAV station program once. It is read in the browser, cleaned of names and serial numbers, and not sent anywhere.

**Try it:** https://chromamaps.github.io/station-builder/

**Power:** the Power panel sizes the battery and solar panel for an Alberta winter. `power.js` lists where each number comes from.

**Save:** a station file and a field sheet to print. Both are made in the browser.

**Checked:** CR6, CR350 and CR310 programs compile with Campbell Scientific's compilers. Nothing has run on a logger, so bench test before field use.

The earth wiring is left out of the picture to keep it readable. A real station still needs it.

The build rules come from Campbell Scientific manuals and have not been tested on hardware. Terminal order in the picture is simplified.
