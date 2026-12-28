# For assistants

Before starting, read `HANDOFF.md` and issue 6 in the private repository [ChromaMaps/command-center](https://github.com/ChromaMaps/command-center). They hold the owner's decisions, the unfinished work and the rules for going live. If you cannot open them, tell the owner before changing anything.

- **Small fix that passes the tests:** push to `main`, then tell the owner.
- **Anything that changes how the app looks or works:** show the owner first.
- **Deleting, privacy, accounts, access, costs, signing or releases:** always ask.

When you finish, update the command center as `HANDOFF.md` describes. Never commit client names, client data, passwords or personal paths.

## This app

- The tool is called StationPartPicker. The repository is public.
- Plain files, no build step. `index.html` is the landing page. The builder itself is not written yet.
- `station.js` has the module shapes, `panel.js` the layout, `wiring.js` every wire and its terminals, `lights.js` when each status light blinks, `rules.js` the choice of modules, `info.js` the words and samples.
- Test the rules with `npm test`. For the page, run `npx serve`, open it, scroll to the end, and check a desktop and a phone width.
- Station programs, Device Config exports and site photos stay out of this repository. They hold client names, coordinates and keys.
