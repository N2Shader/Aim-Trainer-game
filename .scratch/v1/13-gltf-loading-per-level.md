---
status: ready
blocked-by: []
---
# glTF loading per Level

Per ADR 0002.

## Done when
- A Level's models load when the Level starts, behind a loading screen. Shared Target models load with Level 1.
- The meshopt decoder and KTX2Loader come from `three/examples/jsm`, with no new packages. The KTX2 transcoder files are served relatively (`base: './'`).
- A missing model falls back to a placeholder shape.
- Everything loaded is disposed in `Game.dispose()`.
- The `pnpm build` output size is checked against the budget.
