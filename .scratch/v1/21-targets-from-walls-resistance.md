---
status: ready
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
