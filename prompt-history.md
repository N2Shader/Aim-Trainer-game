# Prompt history

## Session 2026-10-18

### Prompt 1

> # Task: Bootstrap "Training Day" prototype (shooting + usability test only)
>
> ## Project context
>
> Training Day is a web rail shooter for the Poki platform. Players shoot as many targets as possible within a time limit in a futuristic military training ground. It must be accessible: no demons, no monsters, no enemies, only targets. The final game will have 3 levels with per-level difficulty options, but THIS task is only the minimal prototype to test shooting feel and usability.
>
> ## Stack (strict)
>
> - Vite + Vue 3 (`<script setup>`, Composition API) + TypeScript
> - Three.js (plain, NO Tres.js, NO other 3D wrappers)
> - Package manager: **pnpm** (use `pnpm install`, `pnpm dev`, `pnpm build`; commit `pnpm-lock.yaml`)
> - Pinia only if truly needed; otherwise plain composables
> - No UI frameworks, no CSS frameworks, no extra dependencies unless essential. Justify any added dependency.
>
> ## Scope: build ONLY this
>
> 1. **Level select screen**: lists a single level ("Level 1"), click to start. No difficulty selection.
> 2. **Game scene**:
>    - Static camera. NO camera movement, NO spline, NO rail logic yet.
>    - Ground is a single plane with a `GridHelper`. No world, skybox, lights beyond the minimum needed, or props.
>    - Targets are plain flat planes (`PlaneGeometry` + `MeshBasicMaterial`), facing the camera, appearing at random positions within a defined spawn area in front of the camera.
>    - Each target has a lifetime, then despawns. Limit how many can be active at once.
> 3. **Shooting**:
>    - Crosshair (a simple HUD element) follows the mouse or touch pointer.
>    - Click or tap fires: raycast from camera through the pointer against targets only.
>    - On hit: the target is removed, the score increases, and there is a minimal visual change (e.g. brief flash). On miss: count it.
> 4. **HUD**: unstyled plain text/DOM for score, time left, accuracy (hits/shots). Absolutely no styling work.
> 5. **Game flow**: fixed time limit (e.g. 60s) → results screen (score, accuracy) → buttons for restart and back to level select.
> 6. **Persistence (localStorage)**: store the selected level, best score per level, and last results. Use a small typed storage wrapper with a versioned key (e.g. `trainingday:v1`) and safe try/catch reads.
>
> ## Architecture rules (keep room for scalability)
>
> - Separate the game logic from Vue: a framework-agnostic `core/` (engine, game loop, target spawner, shooting/raycast, scoring) that exposes events/state. Vue only mounts the canvas and renders HUD/menus from that state.
> - Data-driven level config (`levels/level1.ts`): time limit, spawn rate, max active targets, target size, target lifetime, spawn area. Adding levels or difficulty later must be config only.
> - Suggested structure: src/{core, levels, storage, platform, ui, composables}, App.vue, main.ts
> - Fixed-timestep or delta-time-safe loop. Dispose geometries, materials and listeners properly on stop/restart (no leaks).
> - Reuse objects (pool targets) instead of creating and destroying meshes per spawn.
> - Leave a clearly marked stub for the future Poki SDK wrapper (`src/platform/poki.ts`) with no real SDK code yet.
> - Leave extension points (comments or interfaces, no implementation) for: camera rail, difficulty settings, target types.
>
> ## Performance and load size
>
> - Keep the initial bundle as small as possible: import only what you use from `three` (named imports), no unused libraries, no assets (no textures, models or fonts).
> - Lazy-load the game scene/core when a level starts (dynamic import), so the menu loads first.
> - Cap the renderer pixel ratio (max 2), handle resize, and pause the loop when the tab is hidden.
> - Report the production build size at the end (`pnpm build` output).
>
> ## Deliverables
>
> 1. The working project, runnable with `pnpm install && pnpm dev`.
> 2. **`CLAUDE.md` at the repo root** containing: project idea and context; the stack and strict rules (including pnpm); the architecture overview and folder structure; scope of this prototype versus planned features (3 levels, difficulty options, camera rail, Poki integration, accessibility options); the performance/load-size rules; coding conventions (TypeScript strict, small modules, no premature styling).
> 3. A short `README.md` with run/build commands (pnpm).
>
> ## Process
>
> - Start with a brief plan of the file structure, then implement.
> - Do not add anything outside the scope above (no styling, no sound, no camera motion, no extra levels). If something seems necessary, ask first.
> - When done, summarise what exists, the bundle size, and the suggested next 3 steps.

### Prompt 2

> /ask-sonner

## Init repo: plan Training Day v1 from the prototype — 2026-10-22 21:10

### Prompt 1

> /init-repo (no idea argument; existing Training Day prototype in folder)
