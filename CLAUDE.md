# Training Day — project guide

## Idea and context

Training Day is a web **rail shooter for the Poki platform**. Players Clear every target in each Section of the course, Section by Section, within a time limit in a futuristic military training ground.

It must be **accessible and non-violent**: no demons, no monsters, no enemies, no people — **only targets**.

The final game will have **3 levels**, each with **difficulty options**. The current codebase is a **minimal prototype** to test shooting feel and usability; v1 is planned in `.scratch/v1/`.

- **Vocabulary:** `GLOSSARY.md`. Use its terms (Round, Hit, Miss, Dry fire, Level mechanic…) in code, tickets and UI copy.
- **Decisions:** `docs/adr/`. Read the ADR before changing anything it covers.
- **Poki platform facts** (size budget, SDK call order, ads, mobile): `docs/research/poki-requirements.md`.

## Game rules (internal, non-negotiable)

1. **Mechanics come first.** Shooting feel, Targets and the Round are the product. Music, art polish, UI styling, leaderboards and everything else come second. When priorities clash, the mechanic wins, and mechanic tickets are built before presentation tickets.
2. **One weapon only: a futuristic machine gun.** It is fully automatic: holding fire shoots continuously at the weapon's fire rate. No weapon switching, pickups or upgrades (ADR 0004).
3. **Targets emerge from the walls and stay until Cleared.** They never despawn on their own; there is no Lifetime. All Targets in a Section must be Cleared before the camera moves to the next Section. That gate is the point of the game: the goal of a Round is to Clear every Section before the Timer runs out (ADR 0005).
4. **The player never moves or turns the view.** This is a rail shooter, not a roller-coaster shooter. Each Section is one fixed, authored camera view with every Target on screen, and the player only moves the crosshair. The camera moves to the next Section only when the current one is Cleared.
5. **Targets have Resistance.** Resistance is the number of Hits needed to Clear a Target. An Armored Target has 3× the Resistance of a Standard Target.

## Stack (strict)

- **Vite + Vue 3** (`<script setup>`, Composition API) + **TypeScript** (strict)
- **Three.js**, used directly. **No** Tres.js or any other 3D wrapper.
- **pnpm** only: `pnpm install`, `pnpm dev`, `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm test` (Vitest, single run). Commit `pnpm-lock.yaml`.
- Use **Pinia only if truly needed**; otherwise use plain composables (the current choice).
- No UI frameworks, no CSS frameworks. **No new dependencies unless essential, and every one must be justified.**
- TypeScript is pinned to `~6.0`. TS 7 (the native port) has no JS API, so `vue-tsc` cannot use it.

Current dependencies:

| Package | Why |
|---|---|
| `vue` | UI framework (stack requirement) |
| `three` | 3D rendering (stack requirement) |
| `vite`, `@vitejs/plugin-vue` | dev server and bundler (dev only) |
| `typescript`, `vue-tsc`, `@vue/tsconfig` | type-checking (dev only) |
| `@types/three`, `@types/node` | typings for three and `vite.config.ts` (dev only) |
| `vitest` | unit tests for `core/` rules (dev only) |
| `eslint`, `eslint-plugin-vue`, `typescript-eslint`, `@vue/eslint-config-typescript` | linting, flat config in `eslint.config.mjs` (dev only) |

Audio uses the Web Audio API, glTF loading and the rail use three.js's own `examples/jsm` modules, and Poki SDK types are declared in `platform/poki.ts`. None of these needs a package (ADR 0003).

## Architecture

All game logic is **framework-agnostic** and lives in `core/`. It exposes a typed event bus and a state snapshot. Vue only mounts the canvas and renders menus and the HUD from that state.

```
src/
  core/            framework-agnostic game (no Vue imports)
    Game.ts          entry point: createGame(canvas, level, { reducedMotion }) -> Game { events, getState, start, dispose }
    Engine.ts        renderer, scene, static camera, ground + GridHelper, resize, pixel-ratio cap
    GameLoop.ts      fixed-timestep loop (1/60 s), clamps long frames, pauses when the tab is hidden
    TargetPool.ts    pre-allocated target meshes (shared geometry, one material per target), reused
    Section.ts       Section rules (no three): emergence order, one Target per Spawn point, Resistance, Clearing, Section Cleared
    TargetSpawner.ts shows Section Targets: places them at Spawn points, emerge motion, Hit and Clear flash
    Walls.ts         placeholder wall boxes; they block Shots
    Shooter.ts       raycast from the camera through the pointer, against walls and up Targets only
    MachineGun.ts    fire-rate timer on the fixed step: hold the trigger -> Shots at `weapon.fireRate`
    MuzzleFlash.ts   placeholder Shot cue: one pooled quad on the camera, shown per Shot
    PointerInput.ts  Pointer Events (mouse/touch/pen): aim (crosshair) + trigger pull/release
    Scoring.ts       score / hits / shots, accuracy
    Events.ts        tiny typed event bus
    types.ts         GameState, GameResults, GameEvents, Game, CameraRail (extension point)
  levels/          data-driven level configs (plain data, no three imports)
    types.ts         LevelConfig + DifficultySettings / TargetTypeConfig (extension points)
    level1.ts        Level 1 config
    index.ts         level registry: Levels, getLevelById
  storage/
    LocalStore.ts    generic typed localStorage wrapper (try/catch on read and write)
    SaveData.ts      schema + validation, key `trainingday:v1`
  platform/
    poki.ts          Poki SDK wrapper — STUB ONLY, all no-ops
  composables/
    useGame.ts       bridges core events -> Vue refs, creates/disposes the game with the component
    useStorage.ts    shared reactive save data (selected level, best scores, last results)
  ui/
    LevelSelect.vue, GameView.vue (lazy), Hud.vue, Results.vue, format.ts
  App.vue          screen flow: levelSelect -> game -> results -> (restart | levelSelect)
  main.ts
```

### Key rules

- **Data-driven levels.** Time limit, spawn timing, Spawn points, Target types (size, points, Resistance), weapon tuning (fire rate, Magazine) and camera all live in `levels/*.ts`. There is no target Lifetime or random spawn area (ADR 0005). Adding a level or a difficulty must be **config only**.
- **Core never imports Vue.** UI never touches three.js objects. Communication goes through `game.events` (`state`, `aim`, `hit`, `miss`, `sectionCleared`, `end`).
- **No per-spawn allocations.** Targets come from a pool. Scratch vectors are reused.
- **Dispose everything.** `Game.dispose()` stops the loop, removes DOM listeners, and disposes geometries, materials, the grid and the renderer (plus `forceContextLoss()`). Each restart remounts `GameView` and creates a fresh game.
- **Poki access only through `platform/poki.ts`.** Never call `window.PokiSDK` anywhere else.

### Extension points (declared, not implemented)

- **Camera rail:** `CameraRail` interface in `core/types.ts`. The hook comment is in `Game.ts` `update()`. A future `rail` field goes in `LevelConfig`.
- **Difficulty settings:** `DifficultySettings` in `levels/types.ts`. A difficulty is a partial override of a `LevelConfig`.
- **Target types:** `TargetTypeConfig` in `levels/types.ts`. A future `targetTypes` field goes in `LevelConfig`.

## Scope

### This prototype (done)

- Level select with a single "Level 1". No difficulty selection.
- Static camera. Ground plane + `GridHelper`. Unlit (`MeshBasicMaterial`), so there are no lights.
- Flat square targets that face the camera. They emerge from authored Spawn points on placeholder walls, one at a time per Spawn point, and stay until Cleared: Resistance 3 Hits (ticket 21, ADR 0005). Level 1 is one Section; Clearing it ends the Round.
- A crosshair follows the pointer. Holding fire (mouse, finger or pen) shoots the automatic Machine gun at its fire rate, one raycast per Shot (ticket 20, ADR 0004). Each Hit flashes the Target; the clearing Hit removes it with a white flash and adds its points. A Shot on a wall or nothing is a Miss.
- Unstyled HUD: score, time left, accuracy.
- 60 s round (or until the Section is Cleared) → results (score, accuracy, best) → restart or back to level select.
- localStorage: selected level, best score per level, last results.

### v1 (planned)

The v1 scope, non-goals and settled rules are in `.scratch/v1/` (`spec.md` plus one file per ticket). Build what the current ticket asks; ask before adding anything outside it.

## Performance and load size

- Keep the initial bundle minimal. Import only named exports from `three` (never `import * as THREE`). No unused libraries. Art is glTF loaded per Level within Poki's budget (≤5 MB initial, ≤8 MB total). See ADR 0002.
- Load the game lazily. `GameView` is a `defineAsyncComponent(() => import(...))`, so three.js and `core/` are in a separate chunk that loads only when a level starts. Do not import `core/` runtime code (or `three`) from menu code. Type-only imports are fine.
- The renderer pixel ratio is capped at 2. Resize is handled, and on narrow or portrait screens the FOV widens to keep the Section's width visible. The loop pauses while the tab is hidden.
- Vite `base: './'` keeps the build relocatable for Poki hosting.
- Check `pnpm build` output size after changes that touch dependencies or imports.

## Coding conventions

- TypeScript strict (plus `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`). Use `import type` for type-only imports (`verbatimModuleSyntax`).
- Write small modules, and split any file that grows past ~250 lines.
- Use arrow functions and factory functions (`createX`) returning interfaces; no classes.
- Use descriptive names (`getLevelById`, not `getLevel`). PascalCase for module-level constants, types and components.
- **No premature styling.** Only layout CSS needed for functionality (full-screen canvas, overlay positioning), until a styling ticket says otherwise.
- No premature optimisation: make it work first.
- Mobile baseline lives in `index.html` (tap highlight, overscroll, safe-area viewport). Gate every `:hover` rule behind `@media (hover: hover) and (pointer: fine)`.

## Agent skills

- **Issue tracker:** local markdown, no GitHub Issues. Each feature gets `.scratch/<feature>/` with `spec.md` and one file per ticket, `NN-<slug>.md`.
- **Ticket front matter:** `status: needs-triage | ready | in-progress | blocked | done` and `blocked-by: [NN, …]`. Update the status in the file as work moves.
- **Domain docs:** single context: root `GLOSSARY.md` plus `docs/adr/NNNN-<slug>.md`. Research notes go in `docs/research/`.
