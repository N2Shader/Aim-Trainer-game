---
status: ready
blocked-by: []
---
# Level unlocks in order

Build the progression from ADR 0010: Levels are Unlocked one by one.

## Done when
- Level 1 is always Unlocked. A Round that ends with every Section Cleared before the Timer runs out, on any Difficulty, Unlocks the next Level in the registry (`levels/index.ts`), with all its Difficulties.
- A Round that runs out of time Unlocks nothing.
- The save data keeps the Unlocked Levels (`storage/SaveData.ts`), validated like the rest. An old save, or corrupt data, starts with Level 1 Unlocked.
- Level select shows a locked Level as locked and can't start it. Placeholder look only, until the styling ticket (16).
- Results say when the Round Unlocked a Level.
- Adding a Level stays config only: the order comes from the registry, not per-Level code.
- Unit tests cover the unlock rule and the save validation.

## Comments

- Only Level 1 exists today, so the visible effect waits on Level 2 (ticket 17). The rule, save data and Level select can be built and tested now, e.g. with a second test Level in the tests.
