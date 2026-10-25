---
status: ready
blocked-by: [05, 07]
---
# Audio: effects and music

## Done when
- A small Web Audio manager in `core/` (no dependency) has separate music and effects gain, unlocks on the first tap, and suspends when the tab is hidden or an ad plays.
- Placeholder sounds play for Machine gun fire, Hit, Clear, Miss, No-shoot, Dry fire, Reload, and Round start and end, plus one music loop.
- Sustained automatic fire sounds clean: no stacking or clipping, and no per-Shot allocations (reuse buffers, cap voices).
- Audio files load with the game chunk, and the total stays around 1 MB.
