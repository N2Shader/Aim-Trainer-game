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
4. **The player never moves the camera.** This is a rail shooter, not a roller-coaster shooter. Each Section has one authored view (its Look) with every Target on screen, and the rail turns the camera to face it on arrival. With a mouse, the player turns the view freely under pointer lock (up to 45° to either side of the Look) and shoots at the screen centre (ADR 0008); on touch a drag turns the view the same way and a Fire button shoots at the screen centre (ADR 0009). The camera moves to the next Section only when the current one is Cleared.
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
| `tweakpane`, `@tweakpane/core` | the `#debug` panel (dev only). `@tweakpane/core` only provides tweakpane's TypeScript types. Never in the build (see Debug mode). |
| `three-mesh-bvh` | bounds trees for raycasting the Hallway model: its ~119k triangles take ~1.9 ms per Shot with three's own raycast on a desktop (several times that on phones, at 10 Shots/s), ~0.04 ms with a BVH. Only the Hallway's meshes use it. |

Audio uses the Web Audio API, glTF loading uses three.js's own `examples/jsm` modules, the rail uses three's `CatmullRomCurve3`, mouse free look uses `three/addons` `PointerLockControls`, the debug orbit camera uses `three/addons` `OrbitControls`, and the Poki SDK's types are declared in `platform/PokiPlatform.ts` (only the calls we use, no `@poki/sdk`). None of these needs a package (ADR 0003).

## Architecture

All game logic is **framework-agnostic** and lives in `core/`. It exposes a typed event bus and a state snapshot. Vue only mounts the canvas and renders menus and the HUD from that state.

```
src/
  core/            framework-agnostic game (no Vue imports)
    Game.ts          entry point: createGame(canvas, level, { difficultyId, isTouchPrimary }) -> Game { events, getState, requestReload, pullTrigger, releaseTrigger, pause, dispose, debug }; renders at once, the Round runs from the first press
    Engine.ts        renderer (AgX tone mapping on screen output; the Tracers' shader skips it), scene, gameplay camera, ground + GridHelper, a small ambient light (0.3, a fill for every PBR material), gun camera + gun pass (the gun layer drawn over the world with cleared depth, near 0.01), resize, pixel-ratio cap
    AssetLoading.ts  one three.js LoadingManager per Game, given to every file loader (Hallway, gun, KTX2 transcoder, muzzle flash, Impact marks, Target art): the Game's `loaded` event fires once all have loaded or failed (sounds aren't counted), and the Round leaves 'loading' for 'ready' (ADR 0002); every load must start while the Game is created, in one tick
    ModelFiles.ts    the models a Level JSON can name: every `src/assets/models/*.glb` by file name (a Vite glob of URLs; nothing is fetched until asked); null for an unknown name
    GameLoop.ts      fixed-timestep loop (1/60 s), clamps long frames, pauses when the tab is hidden
    Rail.ts          Camera rail path: centripetal Catmull-Rom through the rail points, progress 0..1 by distance
    RailCamera.ts    camera on the rail with the Section's Look; seconds left of the glide (`getTravelSecondsLeft`); glides between stops with travel speed + easing; during a glide the look turns to forward (200°/s), follows the rail, then turns to the next Look on arrival (two Sections can share a stop); mouse look stays free: rail look + player offset (yaw limited to ±45°), the offset at the Clear fades in 0.3 s
    SectionLook.ts   a Section's Look (ADR 0007): yaw/pitch from the direction of travel, blending
    Easing.ts        easing curves by name (Level JSON picks one)
    Round.ts         Sections in rail order: starts at the rail start and glides to the first, runs the current one, glides to the next when Cleared, then to the rail end
    World.ts         the Hallway model (or its placeholder if the model is missing) and its Hallway ends, plus one group per Section, placed on the rail and facing its Look's yaw; holds its walls and Targets
    HallwayEnds.ts   the Hallway ends: one plane per entry in the Level JSON's `hallway.ends`, across an open end of the model (Level 1: the rail's start and end, 21.5 × 15 m); hidden until the model is up (never with the placeholder); not shootable, Shots pass through; ends of one size share their art
    HallwayEndMaterial.ts the ends' shader: interior mapping (technique from the user's lab demo `lab.jaimetorrealba.com/interiorplane`): each fragment casts the view ray into a box behind the plane (width × height × `depth`) and draws the side wall, floor, ceiling or back door it meets; unlit, darker towards the door and into the corners (the look, tuned in #debug, lives in `DefaultHallwayEndLook`)
    HallwayEndArt.ts the ends' art, painted on canvases at load (no files): the model's palette, its wall bands, two rows of ceiling light strips every 8.7 m, a glossy floor, a closed door with hazard stripes (~4.5 MB of GPU memory for Level 1's shared set)
    HallwayModel.ts  the Hallway's art: the glTF the Level JSON names in `hallway.model` (missing or failed: `onMissing`, and World puts up the placeholder); Level 1's is `sci-fi-hallway.glb` (~1.75 MB, ~119k triangles, meshopt geometry, PBR materials), already the rail's inverted U; lowered so its floor sits at y 0 (the Engine's ground lies 0.2 m below, under the floor's panel seams); stops Shots and takes Impact marks; each mesh raycasts through a three-mesh-bvh bounds tree built at load; fixed art, so a #debug rail edit doesn't move it; once loaded, World adds its lights, then bakes the bounce light
    HallwayLights.ts the Hallway's ceiling lights: every light panel gets a RectAreaLight of its size shining down (three's `RectAreaLightUniformsLib`, ~110 KB gzipped of lookup tables), and the panels glow in the lights' colour; on the gun layer too. Every lit fragment pays for every visible rect light, so only the panels nearest the camera are lit (how many: LightBudget, ADR 0011): as the camera travels, a light leaving that set fades out (0.4 s) and hides in the same step the newly near one shows and fades in, so the visible count, and the shaders, never change. Every panel is lit only while the bounce light bakes
    LightPanels.ts   finds the model's light panels: each separate rectangle in its `MESH LIGHT…` meshes (Level 1: 20 strips, 0.7 × 9.28 m, ~15.5 m up)
    LightBudget.ts   how many panels this device lights at once (ADR 0011, no three): with a GPU timer it tries 4 → 6 → 10 → 14 → all on the ready screen and keeps the most whose median GPU frame fits 10 ms; without one, mouse 12 / touch 6; drops to half once if a Round plays under 50 FPS (median frame over 3 s); kept for the session
    GpuFrameTimer.ts GPU time per frame from `EXT_disjoint_timer_query_webgl2` (mostly desktop Chrome and Edge); null where the browser has none
    AdaptiveLights.ts wraps the Engine's render for the loop: times frames while LightBudget measures, feeds it every frame, sends its picks to HallwayLights
    BounceLight.ts   fake bounce light: three's `LightProbeGridWebGL` over the model's bounds (inset 2 m sideways, 1 m up and down; a probe every ~8 m: 9 × 3 × 9), baked once at load from 8 px cubemaps of the lit scene, then one 3D texture lookup per lit fragment; on the gun layer too; a GPU that can't render to float targets just gets no bounce
    HallwayBoxes.ts  the blockout's layout: the rail split at chosen points, one box per stretch (drawn and exported by #debug for modelling the Hallway)
    HallwayPanels.ts cuts the overlapping boxes down to their outer shell (no three); `Levels.test.ts` uses it to keep Spawn points inside the boxes
    HallwayPlaceholderWalls.ts one wall per outer-shell panel, its inner face on the panel line (no three)
    HallwayPlaceholder.ts the Hallway when its model is missing: those walls as plain unlit boxes of the blockout's height (no ceiling, lights or bounce); they stop Shots and take Impact marks
    Walls.ts         the Section walls Targets emerge from: one box per wall in its Section's frame, sharing WallArt's material; they block Shots
    WallGeometry.ts  a wall's box in metres, UVs in panel tiles: whole panels as tall as the wall across its front (a whole count, stretched a little sideways), the same scale on its sides and top
    WallArt.ts       the walls' lit material: painted metal panels (`src/assets/textures/wall-panel-*`: albedo, normal, and one ORM map packing ambient occlusion R, roughness G, metalness B; 512×512, ~180 KB); a plain lit colour until all three load, and for good if one fails
    SpawnPoints.ts   Spawn points spaced along the top edge of each wall (no three)
    Section.ts       Section rules (no three): emergence order, random free Spawn point, Resistance, damage steps, Clearing, Section Cleared
    TargetTypes.ts   Level-derived Target data (no three): per-Section Target lists, Resistance, pool sizes
    TargetPool.ts    pre-allocated Target meshes per type (shared geometry per type, one material per Target), reused
    TargetShapes.ts  placeholder flat shape per Target type
    TargetArt.ts     a Target type's optional art (Level JSON `surface`, `image`): albedo (colour, surface albedo, image) on one canvas texture, plus the surface's roughness map, if it has them normal and ambient occlusion maps, and one metalness value (0 without one; no environment map, so never fully metal) a surface `scale` draws its maps that many times larger, centred and cropped (both 1 today); images may be turned (`squareTarget` is `diamond-target.svg` at 45°) (`src/assets/textures/target-cardboard-*`: wood-chip board, albedo, roughness, normal, ambient occlusion, 512×512, ~240 KB; `target-metal-*`: grey stacked tiles (the top-left 392 px of the 1568 px source art, so tiles read 4× bigger), albedo, roughness, normal, ambient occlusion, metalness 0.5, 512×512, ~85 KB; `diamond-target.svg`)
    TargetMaterial.ts a Target's material: MeshStandardMaterial with art, MeshBasicMaterial without; flashes are emissive on the lit one
    TargetSpawner.ts shows Section Targets: random size within the Level's `targetSizeVariation`, emerge motion at a Spawn point, Moving flight, Hit / Clear / No-shoot flash, darker colour per damage step
    TargetFlight.ts  Moving Targets: random legs in the flight area at random speeds
    Shooter.ts       raycast from the camera through the pointer, against the floor, walls and up Targets only; gives the object hit, the world point where the Shot ends and the surface's normal
    Tracers.ts       the Shots' Tracers: one InstancedMesh over a pool of 32; each flies from the muzzle to the Shot's end point on the fixed step, is drawn touching it once, leaves its Impact mark, then is gone (visual only)
    ImpactMarks.ts   Impact marks, placed when the Tracer lands: one InstancedMesh for walls and floor, sized for every Shot in a Round so none is replaced; one per Target as a child of its mesh, so marks move and leave with it (cleared when the pooled mesh emerges again)
    ImpactMarkTexture.ts loads the marks' art (`src/assets/textures/impact-mark.png`, 512×512 with alpha, ~350 KB)
    TracerMaterial.ts the Tracers' shader: additive yellow oval facing the camera around the Shot's direction, near-white core, brighter towards the head
    MachineGun.ts    fire-rate timer on the fixed step: hold the trigger -> Shots at `weapon.fireRate` while its Magazine allows; Dry fire once per pull, never at the fire rate; no Shots or Dry fire during Travel, but a Reload goes on
    Magazine.ts      the ammo state machine (no three): ready -> empty -> reloading -> ready; automatic Reload after `reloadDelay` or manual, early Reload allowed; no config means unlimited Shots
    ShotOutcomes.ts  what a resolved Shot does: the Target's reaction, Score, Time penalty, `hit` / `miss` events
    AudioManager.ts  the session's Web Audio manager (`getSessionAudioManager`): one AudioContext for every Round, never disposed; music and effects gain under a master gain (mute) and a limiter; unlocks on the first press (capture phase, before the canvas starts the Round), suspends while the tab is hidden or a Poki ad break runs (`setAdPlaying`, linked once per session in useGame); music volume, effects volume and mute setters for the Options screen (each glides its gain in ~0.1 s, so a slider never clicks); one music loop that keeps going across Rounds
    SoundEffects.ts  the sound list: each effect's file, volume, voice cap and pitch/loudness variation, plus the music loop. `url: null` is wired but silent until its file lands. Files today: Shot `lmg_fire01.mp3` (~2 s, 79 KB), Reload `gun_reload01.mp3` (~1.6 s, 4 KB), Hit `target_hit01.mp3` (~0.3 s, 1 KB), Dry fire `dry_fire01.mp3` (~0.2 s, 1 KB)
    EffectVoices.ts  one effect's voices: a ring of gain nodes (voice cap + 1); each play fades the oldest, so at most the cap sounds and sustained fire never stacks (ADR 0004); only the source node is new per play
    GameSounds.ts    which effect each Round moment plays (no Web Audio): Shot, Hit, Clear (the Hit sound), No-shoot, Dry fire, Reload (a Miss on a surface is silent); Round start (and the music) on the first run, not on a resume; Round end once
    MuzzleFlashModel.ts the Shot's muzzle flash: a glTF flipbook (`machine_gun_muzzle_flash_test_effect.glb`), played frame by frame per Shot (one visible at a time), hidden between Shots; in an anchor at the barrel tip, on the gun layer
    MuzzlePoint.ts   finds the barrel tip (front-most face of the gun's rigid meshes, rig +Z) and attaches the flash anchor to that mesh, so it follows recoil and the camera
    ModelDisposal.ts disposes a loaded glTF's geometries, materials and textures
    MachineGunModel.ts first-person arms + gun glTF (src/assets/models), a child of the camera so it follows every turn with no per-frame code; on the gun layer (its own render pass); keeps its own PBR materials, lit by the Hallway's lights, the bounce light and the ambient light; animations in MachineGunAnimations; `machine-gun_compressed_meshopt.glb` (~1.9 MB: KTX2 textures via three's `KTX2Loader`, meshopt geometry via three's `MeshoptDecoder`)
    MachineGunAnimations.ts the model's mixer: each Shot restarts `ar15_fire`; a Reload plays `ar15_reload` fitted to the Magazine's `reloadSeconds` (only visual: the Magazine blocks Shots); during a rail glide `ar15_lower_raise` lowers the gun, holds at its midpoint and raises it to end on arrival; a Reload mid-glide blends in (0.2 s) and skips the raise
    PointerInput.ts  Pointer Events (mouse/pen; touch is TouchDragLook's): aim (under the pointer, or the screen centre when locked or on touch; no crosshair is drawn) + trigger pull/release; right mouse button (also while left is held) asks for a Reload
    KeyboardInput.ts desktop keys: R (`KeyR`, no Ctrl/Alt/Meta, no key repeat) asks for a Reload while the Round runs; the Magazine decides if there is anything to reload
    PointerLockLook.ts mouse free look: three's PointerLockControls, lock / unlock / refused callbacks (ADR 0008)
    TouchDragLook.ts touch free look (ADR 0009): one finger's drag on the canvas turns the camera while the Round runs (a drag across the canvas's height turns it by the vertical FOV); a touch on the canvas never fires
    PlayControl.ts   Round status: loading -> ready -> running <-> paused -> ended; presses do nothing while loading (until the Game's `loaded`); a press plays (mouse: locks first; touch: centres the aim), unlock or `pause()` (a phone turned to portrait) pauses
    Scoring.ts       score / hits / shots, accuracy, the Round's GameResults
    Timer.ts         the Round's Timer: countdown and Time penalty, never below 0; the Round's time limit adds 10 s on touch devices (`TouchTimeBonusSeconds`, ADR 0009) (no three)
    GameDebugAccess.ts builds the Game's #debug handle (GameDebugAccess) from its parts
    Events.ts        tiny typed event bus
    types.ts         GameState, GameResults, GameEvents, Game, GameDebugAccess
  debug/           #debug tools, dev server only, never in the build (see Debug mode)
    DebugTools.ts    entry: mountDebugTools(game.debug) -> dispose
    DebugPanel.ts    tweakpane folders (View, Targets, Travel, Rail, Sections, Hallway, Machine gun model, Ambient light, Hallway lights, Hallway ends); Copy buttons, Blockout export
    DebugHallwayEndsFolder.ts the Hallway ends folder (brightness, door end and corner shade, each end's depth, Copy ends, Copy look)
    DebugSectionsFolder.ts the Sections folder: each Section's `at` and Look, "Set to the Scrub view"
    DebugMachineGunFolder.ts the Machine gun model folder (position, rotation, scale sliders, Reset, Copy)
    DebugLightsFolder.ts the Ambient light folder (intensity, colour) and the Hallway lights folder (one intensity and colour for every ceiling light, how many panels near the camera are lit, Re-bake bounce light)
    DebugCamera.ts   view modes: play, scrub (mouse wheel along the rail, drag to turn), orbit, targets (scrub with the TargetGallery shown)
    DebugTargetsFolder.ts the Targets folder: Show Targets view, the row's order, damage step, Hit / Clear / No-shoot flash
    TargetGallery.ts one Target of every Level type in a row 5 m in front of the camera, in the Targets view: the game's shapes, art and materials under the Hallway's lights; its own meshes (not the pool's), never shootable
    ScrubLookDrag.ts drag on the canvas to turn the Scrub view
    CopyButton.ts    panel button that copies text and says so
    RailHelper.ts    draws the rail, its points and the Section stops
    RailBlockout.ts  draws the Hallway's whole boxes (back faces only), hidden until the panel shows them
    BlockoutExport.ts exports the blockout boxes as a .glb for modelling the world in Blender
    CopyJson.ts      formats a config part as a JSON property and copies it
  levels/          data-driven level configs (plain data, no three imports)
    level.schema.json JSON Schema for a Level: the source of truth for how its world behaves (ADR 0006)
    level1.json      Level 1: rail, travel, Target types, Sections
    level1.ts        typed wrapper around level1.json
    types.ts         LevelConfig (mirrors the schema), DifficultyOverrides
    Difficulty.ts    Difficulties (Easy, Medium, Hard) + resolveLevelConfig: a Level's settings with a Difficulty's overrides
    index.ts         level registry: Levels, getLevelById
  storage/
    LocalStore.ts    generic typed localStorage wrapper (try/catch on read and write)
    SaveData.ts      schema + validation + migration (old per-Level Best -> Easy Best), key `trainingday:v1`
    PlayerOptions.ts the Options screen's settings in the save (music and effects volume 0..1, mute) and their validation; saves without them get full volume, not muted
  platform/
    poki.ts          the game's only access to `window.PokiSDK` (loaded by the script tag in `index.html`'s <head>): `Poki`, the PokiPlatform over it
    PokiPlatform.ts  the SDK behind Poki's rules (no window, tested with a fake SDK): init never rejects and a missing or blocked SDK makes every call a no-op; gameLoadingFinished once and always before the first gameplayStart; no event twice in a row; none during a commercialBreak, which stops gameplay first; `onAdBreakChange` for the audio mute
    PageScroll.ts    Space, the arrow keys and the wheel never scroll Poki's page (buttons and fields keep their keys)
  composables/
    useGame.ts       bridges core events -> Vue refs, creates/disposes the game with the component; Poki: gameplayStart / gameplayStop follow the Round status, `loaded` sends gameLoadingFinished; the first Game links the session audio once (a detached watch applies the saved volumes and mute, now and on every change; ad breaks mute it)
    inputDevice.ts   `IsTouchPrimary` (`pointer: coarse`): Fire and Reload buttons, touch time bonus
    useLandscapeRequired.ts true while a phone is held in portrait (ADR 0009), following rotation
    useStorage.ts    shared reactive save data (selected level and Difficulty, Best per Level × Difficulty, last results, options)
  ui/
    LevelSelect.vue, GameView.vue (lazy), Hud.vue, PlayPrompt.vue (loading / ready / paused overlay), ReloadButton.vue (manual Reload, pulses on Dry fire, bottom left), FireButton.vue (touch: hold to fire, bottom right), RotatePrompt.vue (phones in portrait), Results.vue, Options.vue (music and effects volume, mute), format.ts
  App.vue          screen flow: opens on game -> results -> (Retry | Try Harder | Levels -> levelSelect -> game); Results and levelSelect -> Options -> back to the one it came from
  main.ts
```

three's Basis transcoder (`basis_transcoder.js` / `.wasm`, ~580 KB) needs no copy: `KTX2Loader` finds it with `new URL(…, import.meta.url)`, which Vite bundles as hashed files next to the chunk (relative, so `base: './'` holds). Never call `setTranscoderPath`, or the build ships it twice.

### Key rules

- **Data-driven levels.** Each Level is a JSON file (`levels/<level>.json`) validated in the editor by `levels/level.schema.json` (ADR 0006): time limit, weapon, Target size variation, Target types (behavior, shape, colour, optional surface and image, size, points, Resistance), Camera rail points, the Hallway (its model file, blockout and Hallway ends), travel speed and easing, the Sections (stop on the rail, Look, `stagger` or `all`, Target count per type, walls), and the `difficulties` (Easy, Medium, Hard): partial overrides of the settings, never the layout, applied by `resolveLevelConfig` before the Round starts. Change the schema and `levels/types.ts` together. There is no target Lifetime (ADR 0005). Adding a level, a difficulty, or a Target type built on an existing behavior must be **config only**.
- **Core never imports Vue.** UI never touches three.js objects. Communication goes through `game.events` (`state`, `aim`, `hit`, `miss`, `sectionCleared`, `end`, `loaded`).
- **No per-spawn allocations.** Targets come from a pool. Scratch vectors are reused.
- **Dispose everything.** `Game.dispose()` stops the loop, removes DOM listeners, and disposes geometries, materials, the grid and the renderer (plus `forceContextLoss()`). Each restart remounts `GameView` and creates a fresh game. The one exception is the session's `AudioManager`: it lives for the whole page, so sounds decode once and the music keeps playing over Results and Retry; each Game only connects to it.
- **Poki access only through `platform/poki.ts`.** Never call `window.PokiSDK` anywhere else.
- **Credit third-party assets.** Every asset made outside the team gets an entry in `CREDITS.txt` (file, author, source URL, license, changes).

### Debug mode

Open the dev server with `#debug` in the URL (e.g. `http://localhost:5173/#debug`); the game opens straight into a Round. `useGame` dynamically imports `debug/DebugTools.ts` only when `import.meta.env.DEV` is true and the hash is `#debug`. Builds replace `DEV` with `false`, so `debug/` and tweakpane stay out of the bundle. Gameplay and UI code never import `debug/` or use `game.debug`.

- **View:** Play (the Round runs once you click the canvas; Esc releases the pointer to use the panel), Scrub (the Round pauses; the mouse wheel moves the camera along the rail and dragging turns the view), Orbit (the Round pauses; free orbit camera showing the gameplay camera's frustum) and Targets (Scrub, plus one Target of every type in a row 5 m ahead, following the camera, to build and check them under the Hallway's lights; the Targets folder sets their damage step and plays the Hit, Clear and No-shoot flashes). Scrub, Orbit and Targets release pointer lock, switch off mouse look and hide the play prompt (GameState's `isDebugPaused`); back in Play, the Round shows Paused until a click. The rail is drawn in yellow, its points in white and the Section stops in cyan.
- **Hallway / Blockout:** the Hallway folder edits the Level's `hallway` live: the rail is split at the rail points listed in **split at points** (e.g. `2, 6`), and each stretch gets one box wrapping it on the ground (Level 1 has two for the legs and one for the whole bend). The game's Hallway is a model built from those boxes, so editing them changes only the blockout, not the game's walls. **Copy hallway** copies the settings for the Level JSON. **Show boxes** draws the whole boxes, back faces only (purple). Set the width, height, overlap and start/end padding, then **Export boxes (.glb)** downloads `<levelId>-blockout.glb`: one real-size box per object (scale 1, metres), named `Blockout_01…` in rail order, with its size and rail progress range as custom properties. Import it in Blender with File → Import → glTF 2.0.
- **Look:** View has the Scrub look's yaw and pitch, plus **Copy "lookAt" of this view** and **Copy new Section here**: a whole Section at the Scrub position and look, with placeholder Targets and walls, to paste into `sections` in rail order. Each Section in Sections has **Set to the Scrub view**, which sets its `at` and look.
- **Travel / Rail / Sections:** edit speed, easing, rail points and each Section's `at` and look live. Each folder's Copy button copies that part as a JSON property to paste into the Level JSON. Edits change the loaded Level in memory: they survive Retry, and a page reload resets them.

## Scope

### This prototype (done)

- The game opens straight into a Round: Level 1 on Easy for a first-time player, else the last played Level and Difficulty (ticket 04). Level select, with a single "Level 1" and an Easy / Medium / Hard picker (ticket 03), is reached from Results.
- Camera rail from the user's SVG sketch (an inverted U with rounded corners, ~115 m, 7 points). Level 1 has 5 Sections along it (the first two share a stop, facing right then left). Each Round starts at the rail start and glides to the first Section once it begins. When a Section is Cleared, the camera glides to the next one (travel speed and easing from the JSON). After the last one it goes to the end of the rail and the Round ends (ADR 0006). The Hallway (a sci-fi hallway glTF modelled on the Level JSON's `hallway` blockout) encloses the rail; its two open ends (behind the rail start and past the rail end) are closed by Hallway ends, flat planes that fake a corridor going on to a closed door (interior mapping). Ground plane + `GridHelper` beyond it, 0.2 m below its floor. Unlit (`MeshBasicMaterial`), except the PBR materials of the Hallway model, the Machine gun model, the Section walls (painted metal panels) and Targets with art. These are lit by the Hallway's ceiling rect lights (one per light strip the model marks; only the ones nearest the camera are on, as many as the device's GPU allows: measured on the ready screen, ADR 0011), a light probe grid baked at load for fake bounce, and a small ambient light, all tunable in `#debug`. No directional lights, no shadows, no environment map; AgX tone mapping.
- Flat Targets that face the camera, one shape and colour per type: Standard (cardboard rounded square with a red diamond image, lit), Armored (grey tiled metal hexagon with the red rings turned 45° into a square, lit, 3× Resistance, darker at each Standard Target's worth of Hits: 3 damage steps), Bonus (small yellow diamond, 500 points; defined in Level 1 but not placed in a Section yet), No-shoot (green circle: a Shot on it is a Miss and a Time penalty, and it leaves with a red flash; it never holds back Emergence, giving way when every Spawn point is taken) and Moving (magenta triangle, flies around the view). They emerge at a random free Spawn point behind a wall (a painted metal panel box), `stagger` or `all` at once per Section, and stay until Cleared (tickets 05, 06, 21 and 22, ADR 0005 and 0006).
- A Round shows "Loading…" until its files are in, loaded or failed (presses do nothing; a missing Hallway model falls back to the blockout's shell, ticket 13, ADR 0002), then waits for a first press ("Click or tap when ready to begin"), which never fires. With a mouse that press locks the pointer: the mouse turns the view and Shots go to the screen centre. No crosshair is drawn; without the lock (refused, or a pen) the system cursor shows where Shots go. Esc pauses ("Paused. Click or tap to resume"), with both messages over a dimmed overlay (ADR 0008). On touch (ticket 01, ADR 0009), a finger dragged on the canvas turns the view the same way, Shots go to the screen centre, and the Fire button (bottom right, `pointer: coarse`) holds the trigger; a touch on the canvas never fires. Phones play in landscape only: a phone in portrait (narrower than 600 px, `pointer: coarse`) shows "Please turn your phone sideways to play" over the game, which pauses a running Round; tablets and desktop play in both orientations. Holding fire shoots the automatic Machine gun at its fire rate, one raycast per Shot (ticket 20, ADR 0004). Each Shot draws a yellow Tracer from the muzzle that disappears on reaching a wall, the floor or a Target and leaves an Impact mark there for the rest of the Round. Each Hit flashes the Target; the clearing Hit removes it with a white flash and adds its points. A Shot on a wall, the Hallway or the floor is a Miss.
- Unstyled HUD: score, time left, accuracy, and the Magazine's Shots left on Medium and Hard.
- Audio (ticket 11): plain Web Audio, one manager for the session. Every effect in the spec except Miss, which is silent by choice (Shot, Hit, Clear, No-shoot, Dry fire, Reload, Round start and end), and the music loop are wired; only Shot, Reload, Hit (also used for Clear) and Dry fire have files so far, the rest are silent until theirs arrive (no placeholder sounds).
- Ammo per Difficulty (ticket 07, Level JSON `weapon.magazine`). Easy has unlimited Shots. Medium has a Magazine that reloads by itself after `reloadDelay`; R or right-click can start one early. Hard has a Magazine that stays empty until the player reloads with R, right-click or, on touch devices of any size (`pointer: coarse`), the Reload button, which shows bottom left while the Round runs, across from the Fire button. With a mouse there is no button; the HUD's Magazine line ends with "R to reload" while there is something to refill. Firing while empty or reloading is a Dry fire: never a Shot, one Dry fire click per pull, and on Hard the button pulses until the Reload ends. A press on the button never reaches the trigger.
- 60 s round, 70 s on touch devices (or until every Section is Cleared) → results (score, time left, accuracy, best) → Retry, Try Harder (next Difficulty, hidden on Hard) or Levels. The Timer keeps running while the camera travels; the Machine gun doesn't fire then.
- Options (ticket 12): an unstyled Options screen, reached from Level select and Results (never mid-Round), with music volume, effects volume and mute. Changes apply at once, to the music playing over the menus too. There is no Reduced motion or Aim assist (ADR 0012).
- localStorage: selected level and Difficulty, Best score per Level × Difficulty, last results, options.
- Poki SDK (ticket 10): the script loads in `<head>`; the game plays without it. gameLoadingFinished when the first Round's files are in (the Round can't start before), gameplayStart on the Round's first press and each resume, gameplayStop on pause, end and leaving. A commercialBreak runs before every Round but the opening one (Retry, Try Harder, Levels → start); no Game exists then, the session audio is suspended and the menu ignores presses. Space, the arrows and the wheel don't scroll the parent page.

### v1 (planned)

The v1 scope, non-goals and settled rules are in `.scratch/v1/` (`spec.md` plus one file per ticket). Build what the current ticket asks; ask before adding anything outside it.

## Performance and load size

- Keep the initial bundle minimal. Import only named exports from `three` (never `import * as THREE`). No unused libraries. Art is glTF loaded per Level within Poki's budget (≤5 MB initial, ≤8 MB total). See ADR 0002.
- Load the game lazily. `GameView` is a `defineAsyncComponent(() => import(...))`, so three.js and `core/` are in a separate chunk (it loads on open, since the game opens straight into a Round). Do not import `core/` runtime code (or `three`) from menu code. Type-only imports are fine.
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

## Asking the user

Ask every question through an input prompt (the `AskUserQuestion` tool), never as plain text. The user works in the Zed editor.

## Agent skills

- **Issue tracker:** local markdown, no GitHub Issues. Each feature gets `.scratch/<feature>/` with `spec.md` and one file per ticket, `NN-<slug>.md`.
- **Ticket front matter:** `status: needs-triage | ready | in-progress | blocked | done` and `blocked-by: [NN, …]`. Update the status in the file as work moves.
- **Domain docs:** single context: root `GLOSSARY.md` plus `docs/adr/NNNN-<slug>.md`. Research notes go in `docs/research/`.
