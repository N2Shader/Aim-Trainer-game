---
status: done
blocked-by: [03]
---
# First-time flow and Results next steps

## Done when
- With no save data, the game opens straight into Level 1 on Easy, with no level select.
  - Changed 2026-10-26: the game always opens straight into a Round. Returning players get the Level and Difficulty they last played.
- Results offers Retry (same Level and Difficulty), Try Harder (next Difficulty, hidden on Hard) and Levels.
- Unit tests cover the first-time check and the next-Difficulty logic.

## Notes

- **2026-10-26:** Done. `getOpeningLevelId` (`levels/index.ts`) picks the opening Level; `App.vue` starts the Round on load, and every start saves the Level and Difficulty. `getNextDifficultyId` (`levels/Difficulty.ts`) backs Try Harder. Results has Retry, Try Harder (hidden on Hard) and Levels. Tests: `OpeningLevel.test.ts`, `Difficulty.test.ts`. The Round now waits for a first press ("Click or tap when ready to begin"), ADR 0008.
