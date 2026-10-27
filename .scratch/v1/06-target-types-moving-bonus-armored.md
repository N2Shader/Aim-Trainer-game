---
status: done
blocked-by: [05]
---
# Target types: Moving, Bonus, Armored

## Done when
- Moving Targets slide or swing along a short path from config, with no per-frame allocations.
- Bonus Targets are small and worth many points. They stay up until Cleared like every Target.
- Armored Targets have 3× the Resistance of a Standard Target (derived from config, not a separate magic number) and show a damage step as Hits land. Every Hit counts for Accuracy; points come only on the clearing Hit.
- Each type has a distinct placeholder shape and colour.
- Unit tests cover Armored Resistance (3× Standard) and Armored scoring.

## Comments

- **2026-10-27:** Built. Bonus is a config-only `static` type in `level1.json` (yellow diamond, 0.6 m, 500 points, Standard Resistance), defined but not placed in a Section yet (user's call). Armored Targets show a damage step: one per Standard Target's worth of Resistance (3 for Armored: undamaged, then darker at Hits 3 and 6), via `damageStepCount` on the Target spec and `damageStepFraction` on a Hit's `ShotOutcome`; the colour darkens, shape and size (hit area) stay the same. Every Hit still counts for Accuracy; points come only on the clearing Hit. Moving was already built differently by ticket 22 (ADR 0006: flies around the view at random speeds in `TargetFlight.ts`, no per-step allocations), so it replaces this ticket's "short path from config". Files: `src/core/Section.ts`, `src/core/TargetTypes.ts`, `src/core/TargetPool.ts`, `src/core/TargetSpawner.ts`, `src/core/Game.ts`, `src/levels/level1.json`, tests in `Section.test.ts` and `TargetTypes.test.ts`, plus a Damage step entry in `GLOSSARY.md`. Follow-ups: place a Bonus Target in a Section when the layout is revisited (08); a non-integer `resistanceMultiplier` rounds its step count (e.g. 1.4 shows none), which is fine for Level 1.
