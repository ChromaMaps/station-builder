# For assistants

Before starting, read `HANDOFF.md` and issue 6 in the private repository [ChromaMaps/command-center](https://github.com/ChromaMaps/command-center). They hold the owner's decisions, the unfinished work and the rules for going live. If you cannot open them, tell the owner before changing anything.

- **Small fix that passes the tests:** push to `main`, then tell the owner.
- **Anything that changes how the app looks or works:** show the owner first.
- **Deleting, privacy, accounts, access, costs, signing or releases:** always ask.

When you finish, update the command center as `HANDOFF.md` describes. Never commit client names, client data, passwords or personal paths.

## This app

- The tool is called StationPartPicker. The repository is public.
- Plain files, no build step. `index.html` is the landing page. Its button opens `builder.js`.
- Builder: `design.js` has the rules, connections, parts list and settings. `layout.js` places parts and routes wires. `crbasic.js` writes the code and fills Measurand's USER blocks. `ownsaav.js` is our own SAAV code. `saav.js` has the segments and serial numbers, and fills Measurand's program if the person opens one. `power.js` sizes the battery and panel. `saved.js` reads and writes station files and the field sheet. `worldsensing.js` has the rules, parts, wiring, power and settings of the Worldsensing system, and `worldsensing3d.js` draws it. `builder.js` is the screen.
- `main` is live at https://chromamaps.github.io/station-builder/ through GitHub Pages.
- Landing page: `panel.js` is the layout, `wiring.js` every wire and its terminals, `info.js` the words and samples. Shared: `station.js` the shapes, `lights.js` when each light blinks, `shade.js` the soft shadow behind a box, `smooth.js` rounds the wires. Give a wire only its corners. Do not step it straight back towards the panel, because that looks like a kink.
- After changing `crbasic.js` or `ownsaav.js`, compile a program for each logger in CRBasic Editor.
- Do not commit Measurand's program or anyone's File Generator output. `saav-base.js` holds it for the owner's private page and is ignored by Git.
- Test the rules with `npm test`. For the page, run `npx serve`, open it, scroll to the end, and check a desktop and a phone width.
- Station programs, Device Config exports and site photos stay out of this repository. They hold client names, coordinates and keys.
