---
status: ready
blocked-by: []
---
# Difficulties and Best score per Level × Difficulty

Add Easy, Medium and Hard as config overrides of a Level, chosen in level select. Keep the Best score per Level × Difficulty.

## Done when
- Each Level config declares 3 Difficulties as partial overrides (spawn timing, max active Targets, Time penalty, Machine gun tuning…). No Difficulty-specific code paths.
- Level select lets the player pick a Difficulty; Results and Best score use it.
- The save schema migrates from per-Level Best to per-Level × Difficulty Best. An old save keeps its Best as the Easy Best, and corrupt data falls back to defaults.
- Unit tests cover config merging and the save migration.
