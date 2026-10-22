# Training Day — project guide

## Idea and context

Training Day is a web **rail shooter for the Poki platform**. Players shoot as many targets as possible within a time limit in a futuristic military training ground.

It must be **accessible and non-violent**: no demons, no monsters, no enemies, no people — **only targets**.

The final game will have **3 levels**, each with **difficulty options**. The current codebase is a **minimal prototype** to test shooting feel and usability.

## Stack (strict)

- **Vite + Vue 3** (`<script setup>`, Composition API) + **TypeScript** (strict)
- **Three.js**, used directly. **No** Tres.js or any other 3D wrapper.
- **pnpm** only: `pnpm install`, `pnpm dev`, `pnpm build`. Commit `pnpm-lock.yaml`. Never use npm or yarn.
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

## Architecture

All game logic is **framework-agnostic** and lives in `core/`. It exposes a typed event bus and a state snapshot. Vue only mounts the canvas and renders menus and the HUD from that state.

```
src/
  core/            framework-agnostic game (no Vue imports)
    Game.ts          entry point: createGame(canvas, level) -> Game { events, getState, start, dispose }
    Engine.ts        renderer, scene, static camera, ground + GridHelper, resize, pixel-ratio cap
    GameLoop.ts      fixed-timestep loop (1/60 s), clamps long frames, pauses when the tab is hidden
    TargetPool.ts    pre-allocated target meshes (shared geometry, one material per target), reused
    TargetSpawner.ts spawn timing, random position in the spawn area, lifetime, hit flash
    Shooter.ts       raycast from the camera through the pointer, against active targets only
    PointerInput.ts  Pointer Events (mouse/touch/pen): aim (crosshair) + fire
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

- **Data-driven levels.** Time limit, spawn interval, max active targets, target size/lifetime, points, spawn area and camera all live in `levels/*.ts`. Adding a level or a difficulty must be **config only**.
- **Core never imports Vue.** UI never touches three.js objects. Communication goes through `game.events` (`state`, `aim`, `hit`, `miss`, `end`).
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
- Flat square targets that face the camera. They spawn at random positions in the spawn area, despawn after their lifetime, and are capped by max active targets.
- A crosshair follows the pointer. Click or tap fires a raycast. A hit removes the target with a white flash and adds score. A miss is counted.
- Unstyled HUD: score, time left, accuracy.
- 60 s round → results (score, accuracy, best) → restart or back to level select.
- localStorage: selected level, best score per level, last results.

### Planned (NOT in this prototype — ask before adding)

- 3 levels with per-level difficulty options
- Camera rail (spline movement through the training ground)
- Real environment art, target types, feedback (sound, particles)
- Poki SDK integration (loading, gameplay start/stop, ad breaks with pause/mute)
- Accessibility options (e.g. target size, time scaling, high-contrast targets, reduced motion, aim assist)
- Styling of menus and HUD

## Performance and load size

- Keep the initial bundle minimal. Import only named exports from `three` (never `import * as THREE`). No unused libraries. **No assets** (textures, models, fonts) in the prototype.
- Load the game lazily. `GameView` is a `defineAsyncComponent(() => import(...))`, so three.js and `core/` are in a separate chunk that loads only when a level starts. Do not import `core/` runtime code (or `three`) from menu code. Type-only imports are fine.
- The renderer pixel ratio is capped at 2. Resize is handled, and on narrow or portrait screens the FOV widens to keep the spawn area visible. The loop pauses while the tab is hidden.
- Vite `base: './'` keeps the build relocatable for Poki hosting.
- Check `pnpm build` output size after changes that touch dependencies or imports.

## Coding conventions

- TypeScript strict (plus `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`). Use `import type` for type-only imports (`verbatimModuleSyntax`).
- Write small modules, and split any file that grows past ~250 lines.
- Use arrow functions and factory functions (`createX`) returning interfaces; no classes.
- Use descriptive names (`getLevelById`, not `getLevel`). PascalCase for module-level constants, types and components.
- **No premature styling.** Only layout CSS needed for functionality (full-screen canvas, overlay positioning).
- No premature optimisation: make it work first.
- Do not add scope (sound, camera motion, extra levels, styling) without asking.
