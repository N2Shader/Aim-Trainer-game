---
status: ready
blocked-by: []
---
# Time bonus for clearing early

Build the early-finish reward from ADR 0010.

## Done when
- When every Section is Cleared before the Timer runs out, the Score gains a Time bonus: points per second left, at a rate set in the Level JSON (schema and `levels/types.ts` together) and tunable per Difficulty.
- On touch devices the bonus pays for all the time left, the touch +10 s included (ADR 0009, 0010).
- A Round that runs out of time gets no Time bonus.
- The Time bonus counts toward the Best score, and Results show it as its own line next to the Targets' points.
- Unit tests cover the bonus (whole or fractional seconds, decided while building and written in the ADR) and that a timed-out Round gets none.
