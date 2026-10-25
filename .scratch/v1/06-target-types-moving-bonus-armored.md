---
status: ready
blocked-by: [05]
---
# Target types: Moving, Bonus, Armored

## Done when
- Moving Targets slide or swing along a short path from config, with no per-frame allocations.
- Bonus Targets are small and worth many points. They stay up until Cleared like every Target.
- Armored Targets have 3× the Resistance of a Standard Target (derived from config, not a separate magic number) and show a damage step as Hits land. Every Hit counts for Accuracy; points come only on the clearing Hit.
- Each type has a distinct placeholder shape and colour.
- Unit tests cover Armored Resistance (3× Standard) and Armored scoring.
