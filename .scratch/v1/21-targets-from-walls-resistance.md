---
status: done
blocked-by: []
---
# Targets emerge from walls, stay until Cleared, with Resistance

Replace the prototype's random spawn area and Lifetime (ADR 0005).

## Done when
- Level 1 has placeholder walls and authored Spawn points in config. Targets emerge from a Spawn point with a short emerge motion (reduced under Reduced motion).
- Targets never despawn on their own. Lifetime is removed from config, code and tests.
- Each Target has a Resistance (Hits to Clear) from config. A Target is Cleared when its Hits reach its Resistance; its points are added then.
- A Spawn point holds at most one Target at a time.
- Targets belong to a Section with a fixed set of Targets. Until the rail exists (ticket 09), Level 1 is one Section at the static camera. The Section reports Cleared when every Target in it except No-shoot Targets is Cleared.
- Unit tests cover Resistance counting, Clearing, Section Cleared (No-shoot Targets don't block it), and that Targets don't expire.

## Comments

**2026-10-25.** Built Section rules and wall Spawn points. Level 1 has five placeholder walls and five authored Spawn points. Its single Section of 10 Targets emerges in order, one every `spawnInterval` (0 = all that fit at once), with at most one Target per Spawn point and `maxActiveTargets` up at once. Targets rise or slide out from behind their wall in 0.25 s (instant under OS Reduced motion) and stay until Cleared. Standard Resistance is 3 Hits; points come on the clearing Hit. Walls block Shots. Clearing the Section emits `sectionCleared` and ends the Round (user decision). Lifetime and the random spawn area are gone.

- Files:
  - New: `src/core/Section.ts`, `src/core/Section.test.ts`, `src/core/Walls.ts`.
  - Changed: `src/core/Game.ts`, `src/core/TargetPool.ts`, `src/core/TargetSpawner.ts` (now the Section's view), `src/core/types.ts` (`sectionCleared`, `GameOptions`), `src/core/Engine.ts` (comment), `src/composables/useGame.ts` (passes `prefers-reduced-motion`), `src/levels/types.ts`, `src/levels/level1.ts`, `CLAUDE.md`.
- Tests: 7 for Section (Resistance and Clearing, Section Cleared with No-shoot, no expiry, one Target per Spawn point, emergence interval, max active). 17/17 pass, typecheck clean.
- Follow-ups (not built):
  - Ticket 05: a No-shoot Target never leaves its Spawn point and counts toward `maxActiveTargets`. A later Section Target on the same Spawn point would wait forever, so config must avoid that (or validate it).
  - Per-Shot allocations remain (`[...walls.meshes, ...pool.getActiveMeshes()]`, carried from ticket 20).
  - The last Target's Clear flash isn't seen: the Round ends on the same step.
  - At a freed Spawn point, the next Target can emerge while the previous one finishes its 0.08 s Clear flash.
  - `TargetTypeConfig.weight` (random spawn weight) may not fit authored Sections; revisit in ticket 05.
  - Tuning: Resistance 3 at 10 Shots/s, emerge 0.25 s. Hits that don't Clear get a 0.04 s flash.
