---
status: done
blocked-by: []
---
# Difficulties and Best score per Level × Difficulty

Add Easy, Medium and Hard as config overrides of a Level, chosen in level select. Keep the Best score per Level × Difficulty.

## Done when
- Each Level config declares 3 Difficulties as partial overrides (spawn timing, max active Targets, Time penalty, Machine gun tuning…). No Difficulty-specific code paths.
- Level select lets the player pick a Difficulty; Results and Best score use it.
- The save schema migrates from per-Level Best to per-Level × Difficulty Best. An old save keeps its Best as the Easy Best, and corrupt data falls back to defaults.
- Unit tests cover config merging and the save migration.

## Comments

- **2026-10-25:** Built. Each Level JSON declares `difficulties` (`easy`, `medium`, `hard`) as partial overrides of its settings (`timeLimit`, `weapon`, `baseResistance`, `staggerInterval`, and per Target type `points` / `timePenalty` / `speed`; never the layout, and never `resistanceMultiplier`, so Armored stays 3×). `resolveLevelConfig` applies them before the Round starts. Level 1: Easy = base, Medium stagger 0.55 s, Hard stagger 0.4 s + No-shoot penalty 10 s. Level select has one shared Easy / Medium / Hard picker (saved as `selectedDifficultyId`), and each Level shows its Best for the picked Difficulty. Results show the Difficulty and use its Best. The save keeps the key `trainingday:v1` and migrates by shape: an old per-Level Best becomes the Easy Best, old last results read as Easy, and corrupt data falls back to defaults. Files: `src/levels/{Difficulty.ts,Difficulty.test.ts,Levels.test.ts,types.ts,level1.json,level.schema.json}`, `src/storage/{SaveData.ts,SaveData.test.ts}`, `src/composables/{useStorage.ts,useGame.ts}`, `src/core/{types.ts,Game.ts}` (Results carry `difficultyId`), `src/ui/{GameView.vue,LevelSelect.vue,Results.vue}`, `src/App.vue`, `CLAUDE.md`. Follow-ups: the ticket lists "max active Targets" as a Difficulty knob, but no such setting exists yet (Spawn points cap it), so it needs its own ticket if wanted. Try Harder belongs to ticket 04, and Magazine / Reload per Difficulty to ticket 07.
