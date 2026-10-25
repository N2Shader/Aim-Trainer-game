---
status: in-progress
blocked-by: []
---
# World: Level JSON, Camera rail from the SVG sketch, #debug tools

Requested directly by the user (no earlier ticket). It builds the rail part of ticket 09 and the Target type config of tickets 05 and 06. See ADR 0006.

## Done when
- `src/levels/level.schema.json` defines a Level, and `level1.json` is Level 1's source of truth: the rail points, travel (speed, easing), the Target types and the Sections. Each Section has `at`, `appear: stagger | all`, a Target count per type, `lookAt: null` and walls.
- The rail follows the user's SVG (an inverted U). Level 1 has 3 Sections on it, matching the user's example: 7 Standard (stagger); 4 Standard + 1 Moving (stagger); 3 Standard + 1 Armored + 1 No-shoot (all at once).
- Clearing a Section glides the camera to the next one; after the last one it goes to the end of the rail and the Round ends. The camera always looks forward along the rail.
- Targets emerge at a random free Spawn point behind a wall. Each type has its own shape and colour: Standard orange square, Armored blue hexagon (3× Resistance), No-shoot green circle (a Shot on it is a Miss plus a Time penalty, and it leaves), Moving magenta triangle (flies around the view at random speeds).
- With `#debug` on the dev server, a tweakpane panel offers:
  - **View:** Play, Scrub (mouse wheel along the rail) and Orbit, plus a "show rail" toggle.
  - **Travel:** speed, easing and Preview next move.
  - **Rail:** the editable points.
  - **Sections:** each Section's `at`.
  - Each folder has a Copy button. Tweakpane is a dev dependency and stays out of the build.
- Unit tests cover random Spawn points, Armored Resistance (3× Standard), Spawn point spacing, and wall clearance from the rail.

## Left for other tickets
- Reduced motion softening the rail (09); portrait framing checks per Section (09).
- No-shoot penalty per Difficulty (03, 05); Bonus Target type (06); Armored damage step (06).
- Round length (08). Settled here: the Timer keeps running during Travel.

## To verify (not run in this session, per the user's rules)
- `pnpm test`, `pnpm lint`.
- `pnpm build`: check that no tweakpane / `debug` chunk is in `dist/`.
- Play-test on `pnpm dev`, with and without `#debug`.
