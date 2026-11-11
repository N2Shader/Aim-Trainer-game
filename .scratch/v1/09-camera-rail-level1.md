---
status: done
blocked-by: []
---
# Camera rail for Level 1, with Reduced motion

Implement the `CameraRail` extension point: a `rail` field in LevelConfig, with the camera following it during the Round using placeholder geometry.

## Done when
- Each Section of Level 1 has one fixed, authored camera view in config, with every Spawn point inside it. The player can't move or turn the view.
- The camera moves to the next Section only when the current one is Cleared, as decided in ticket 08. It never moves while Targets are up.
- All Targets in a Section must be Cleared before the camera moves to the next Section. The camera never moves past an un-Cleared Target, and No-shoot Targets don't block a Section.
- The framing works portrait-first (ADR 0001), and the HUD stays clear of Poki's mobile button.
- The Reduced motion option (default: OS `prefers-reduced-motion`) removes sway and shake and softens the rail.

## Comments

- **2026-11-10:** Unblocked: ticket 08 is closed (ADR 0010). Needs triage before building, because tickets 22 and 01 already built most of it: the rail, one Look per Section, the Clear gate and No-shoot not blocking (ADR 0005, 0006). Two lines here are out of date: "the player can't move or turn the view" (they turn it with the mouse or a drag, ADR 0008, 0009) and "portrait-first" (phones are landscape only, ADR 0009). What may be left: Reduced motion on the rail, and the HUD clear of Poki's mobile button.
- **2026-11-10:** Closed by the user's call. Built by tickets 22 (rail, Looks, Sections, glide) and 21 (the Clear gate, No-shoot not blocking); the view rules are ADR 0008 and 0009. Moved out: Reduced motion on the rail goes to ticket 12 (Options menu), and keeping the HUD and buttons clear of Poki's mobile button goes to ticket 19 (submission readiness).
