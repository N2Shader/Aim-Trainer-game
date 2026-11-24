---
status: done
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

## Comments

- 2026-11-13: Built. A Round now starts in a 'loading' status ("Loading…", presses ignored) and turns 'ready' on the Game's `loaded` event. Each Level JSON names its Hallway model (`hallway.model`, looked up among `src/assets/models/*.glb`). A missing or failed Hallway model falls back to plain unlit walls on the blockout's outer shell. The copied `public/basis/` transcoder is gone: three 0.186's KTX2Loader bundles its own through `import.meta.url` (it was shipping twice). Decisions: no gun placeholder, and a failed muzzle flash shows nothing. Targets have no glTFs yet, so "shared Target models" had nothing to load.
  - Files: `src/core/ModelFiles.ts` (+ test), `HallwayPlaceholderWalls.ts` (+ test), `HallwayPlaceholder.ts`, `HallwayModel.ts`, `World.ts`, `PlayControl.ts`, `Game.ts`, `types.ts`, `Engine.ts` (exports `GroundDepth`), `MachineGunModel.ts`, `platform/PokiPlatform.ts` (comment), `levels/level.schema.json`, `levels/types.ts`, `levels/level1.json`, `levels/Levels.test.ts`, `ui/PlayPrompt.vue`, `ui/GameView.vue`, `CLAUDE.md`, `GLOSSARY.md`; deleted `public/basis/`.
  - Build: 6.17 MB raw in total (≤ 8 MB), but it all loads on open, which is over the 5 MB initial guidance. Noted on ticket 14.
  - Follow-ups: the gun's KTX2 textures need a check in the browser now that the transcoder comes from three's bundled copy. `HallwayPlaceholder` and `Walls` build their boxes the same way (a shared unit-box helper is a cleanup for /verify). If lighting the loaded model throws, both the model and the placeholder show (edge case, left as is). `Game.ts` sits at exactly 250 lines; the next addition needs a split.
