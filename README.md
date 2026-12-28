# StationPartPicker

Design a SAAV and VWP logger station in 3D. 

Choose the SAAVs, the VWPs and how data gets home. The builder picks the Campbell Scientific parts, wires them in 3D, and writes the parts list, wiring list, CRBasic code and settings.

**SAAV code:** Measurand's File Generator writes it. Add that file in the Code panel and the station code goes into its USER blocks. The file is read in the browser and is not sent anywhere.

**Checked:** CR350 and CR310 programs compile in CRBasic Editor. CR6 programs have not been compiled yet. Nothing has run on a logger.

The earth wiring is left out of the picture to keep it readable. A real station still needs it.

The build rules come from Campbell Scientific manuals and have not been tested on hardware. Terminal order in the picture is simplified.
