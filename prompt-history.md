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

### Prompt 2

> Let's go slow:
>
> Let's fix your Q3 and Q14 (I agree let's go straigh to the level 1, then we can make the repeat the level with more or equal difficulty) Q4/5 will be solve later no worries
>
> Where do I find the rest of the questions?

### Prompt 3

> Explain to me what is the docs folder? is the ticket system from the skill?

### Prompt 4

> ok very very short, what is the best way to respond your questions?

### Prompt 5

> but Q1 is not a boolean question and no prompt has appear on this chat

### Prompt 6 (answers via question prompts)

> Q1: Full game, Level 1 first. Q2: all four non-goal groups out. Q6: Armored, Bonus, Moving, No-shoot. Movement: Moving is its own type.
> No-shoot hit: "Penalty comes with a time penalty, something that is missing is that we need a temporizator, that goes from 1min to 0 if we git a no-shoot we reduce the timing by 5s or 10s"
> Penalty size: Per Difficulty. No-shoot accuracy: counts as a Miss.
> Levels: 3 zones, own mechanic each.
> Mechanics: Base / Speed / Low light.
> Ammo: per Difficulty: Easy unlimited, Medium magazine + auto-reload, Hard magazine + manual reload.
> Manual reload: HUD reload button.
> Empty magazine: dry fire, not a Shot.
> Accessibility: Reduced motion + aim assist only.
> Low light: same on every Difficulty.
> Aim assist: no effect on Best score.
> Best score: per Level × Difficulty.
> Audio: SFX + 1 music loop.
> Art: glTF models for everything.
> Models: made by the user's team.
> Loading: per Level, compressed.
> UI: clean sci-fi HUD.
> References: will share later.
> Prototypes: Low light on mobile, Touch aiming.
> First Round: Level 1 on Easy.
> Results: Retry / Harder / Levels.
> Streak: no, flat points.
> Armored: points only when cleared.
> No-shoot: time only.
> Pause: no manual pause.
> Next: keep Q4/Q5 parked, go to Phase 2.
> Audio: plain Web Audio. Asset tool: leave open, exploration field.
> Poki types: own small types, no dep.
> Phase 3: skip prototypes for now.
> Tooling: ESLint, Vitest, typecheck.
> Pre-commit: skip. (Phases 5–7 completed: CLAUDE.md updated, spec + 19 tickets written to .scratch/v1/.)

## Internal game rules: mechanics first, machine gun, wall Targets, Armored ×3 — 2026-10-25 05:07

### Prompt 1

> Before start coding let's update our docs one more time with some internal rules:
>
> 1) Game Mechanics are everything. everything else comes second, music, leaderboard, etc etc
> 2) Constrain: we will only use one weapon, is going to be a futuristic machine gun
> 3) The targets appears from the walls of the world, and they don't disappear randomly, they stay there until you shoot them. the idea is to try to shoot all the target on the timeframe
> 4) is possible than we increase the "life" or "resistance" of the targets we got targets and armoured target (on this case we multiply x3)

### Prompt 2

> The poki adds, appear after we finish each lvl, do we have some information about what to show? their time? or etc?

### Prompt 3

> THis is wrong
> Targets Cleared out of the total (e.g. 18 / 20)
>
> All the targets needs to be cleaned before we move to the next section that's the point of the game

### Prompt 4

> to explain in more simple terms, this is a rail shooter. basically means that the user cannot move it's character position (only the camera where is looking) in order to trigger the "move to next section" all the targets eeds to be cleaned.
>
> This is not a roller coaster shooter

### Prompt 5

> ok how do we start coding? (do not do it just tell me how to proceed)

## Ticket 20: Machine gun automatic fire — 2026-10-25 12:00

### Prompt 1

> /build-ticket 20

> Seams: MachineGun + Scoring (Recommended).

## Ticket 21: Targets from walls with Resistance — 2026-10-25 15:00

### Prompt 1

> /build-ticket 21

> Seams: Section module (Recommended). Cleared: End the Round (Recommended). Emergence: Sequence, configurable (Recommended). Resistance: 3 Hits (Recommended).

### Prompt 2

> /verify
