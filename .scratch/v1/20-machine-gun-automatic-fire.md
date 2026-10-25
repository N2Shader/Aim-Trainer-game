---
status: done
blocked-by: []
---
# Machine gun: automatic fire

Replace the prototype's one-raycast-per-click with the game's only weapon, a fully automatic Machine gun (ADR 0004).

## Done when
- Holding fire (mouse button, finger or pen down) fires Shots at a fixed fire rate from config; releasing stops. The fire timer runs on the fixed-timestep loop, so the rate doesn't depend on frame rate.
- Every round fired is a Shot and counts for Accuracy. Aim follows the pointer during a burst.
- Each Shot gives a light visual cue (placeholder muzzle flash or tracer) without per-Shot allocations.
- Losing the pointer (pointer up, cancel, leaving the canvas, tab hidden) stops fire.
- The touch fire scheme follows ticket 01's verdict; until then, hold-to-fire under the finger.
- Unit tests cover the fire-rate timer (Shots per held second, no burst on long frames) and Shot counting.

## Comments

**2026-10-25.** Built the automatic Machine gun. Holding fire (mouse, finger or pen) fires Shots at `weapon.fireRate` (Level 1: 10/s) on the fixed step, at the live aim. Each Shot is a Hit or a Miss and shows a pooled muzzle flash. Fire stops on pointer up, cancel, leave, primary-button release, tab hidden or window blur. Touch is hold-to-fire under the finger until ticket 01 decides.

- Files:
  - New: `src/core/MachineGun.ts`, `src/core/MuzzleFlash.ts`, `src/core/MachineGun.test.ts`, `src/core/Scoring.test.ts`.
  - Changed: `src/core/PointerInput.ts`, `src/core/Game.ts`, `src/core/Engine.ts` (camera added to the scene), `src/levels/types.ts` (`WeaponConfig`), `src/levels/level1.ts`, `CLAUDE.md` (architecture tree).
- Tests: 7 for MachineGun (rate, release, no banking at rest, long step, long frame, tap, rapid taps) and 3 for Scoring. All pass.
- Follow-ups (not built):
  - `fireShot` still allocates per Shot through the prototype's `pool.getActiveMeshes()` (filter + map), `emitState()` and the `hit` payload. This is now ×10/s; revisit when Targets are rebuilt (ticket 21).
  - `fireRate` is capped at 60 (one Shot per fixed step), and the muzzle flash stops flickering above ~25/s.
  - "Trigger" (pull/release) isn't a glossary term yet.
