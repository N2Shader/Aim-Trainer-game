---
status: done
blocked-by: [03, 21]
---
# Target types: Standard and No-shoot, with Time penalty

Turn the prototype's single Target into typed Targets.

## Done when
- Target types are config (`targetTypes` in LevelConfig: points, Resistance, shape, colour, spawn weight). Standard and No-shoot exist, with distinct placeholder shape and colour. Both emerge from Spawn points and stay up (ADR 0005).
- Hitting a No-shoot Target takes the Difficulty's Time penalty off the Timer. It counts as a Miss, takes no points, and has clear visual feedback. It is never Cleared and doesn't count towards clearing every Target.
- A burst of automatic fire through a No-shoot follows the rule settled in the spec's open question (per Hit or per burst/cooldown); ask before building if it's still open.
- Unit tests cover the Timer penalty, the Accuracy counting, and Score never going down.

## Comments

- **2026-10-27:** Mostly built by tickets 21 and 22: Standard and No-shoot types are config, the Time penalty is per Target type with a per-Difficulty override (Hard: 10 s), and a burst costs one penalty (spec's open question, settled by the user). Closed by moving the Timer into `core/Timer.ts` (countdown, Time penalty, never below 0) with unit tests, plus a Scoring test that a Miss never takes points. Files: `src/core/Timer.ts`, `src/core/Timer.test.ts`, `src/core/Scoring.test.ts`, `src/core/Game.ts`.
