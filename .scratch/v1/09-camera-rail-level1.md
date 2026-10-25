---
status: blocked
blocked-by: [08]
---
# Camera rail for Level 1, with Reduced motion

Implement the `CameraRail` extension point: a `rail` field in LevelConfig, with the camera following it during the Round using placeholder geometry.

## Done when
- Each Section of Level 1 has one fixed, authored camera view in config, with every Spawn point inside it. The player can't move or turn the view.
- The camera moves to the next Section only when the current one is Cleared, as decided in ticket 08. It never moves while Targets are up.
- All Targets in a Section must be Cleared before the camera moves to the next Section. The camera never moves past an un-Cleared Target, and No-shoot Targets don't block a Section.
- The framing works portrait-first (ADR 0001), and the HUD stays clear of Poki's mobile button.
- The Reduced motion option (default: OS `prefers-reduced-motion`) removes sway and shake and softens the rail.
