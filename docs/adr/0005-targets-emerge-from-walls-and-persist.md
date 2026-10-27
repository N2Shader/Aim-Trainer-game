# Targets emerge from the walls, stay until Cleared, and gate each Section

In the prototype, Targets appeared at random positions in a spawn area and despawned when their Lifetime ran out. In v1, Targets emerge from Spawn points on the Level's walls and stay there until the player Clears them. There is no Lifetime and no random despawn. A Level is a sequence of Sections along the Camera rail, each with a fixed set of Targets. All Targets in a Section must be Cleared before the camera moves to the next Section. The goal of a Round is to Clear every Section before the Timer runs out. We chose this because the gate is the point of the game: a clear, readable challenge ("get them all, then move on") instead of a reaction test against disappearing Targets.

## Consequences

- Lifetime is removed from config, the glossary and every rule that used it. Spawn points are authored per Level; random spawn positions go away.
- Armored points can no longer be lost to expiry. They come on the clearing Hit.
- Bonus Targets are no longer short-lived. They stand out by size, shape and points.
- No-shoot Targets also stay up. They are never Cleared and don't block their Section.
- The Camera rail moves Section to Section (the stations model from Q4). It is a rail shooter, not a roller-coaster shooter: the camera moves only when a Section is Cleared, never past an un-Cleared Target.
- The player never moves or turns the view. Each Section has one fixed, authored view that shows all its Targets, and the player only moves the crosshair. Spawn points must be inside that view, in portrait too (ADR 0001).
- The Timer is the only fail pressure. If it runs out mid-Section, the Round ends there.
- Level 2's Speed mechanic can't shorten Target windows. It speeds up Target emergence and the moves between Sections instead.
- Still open (ticket 08): how the move between Sections looks (cut or short glide), how many Sections a Level has, whether a Section's Targets emerge all at once or in a sequence, and what clearing the last Section early gives.
- Amended by ADR 0006: Spawn points are no longer authored one by one. Each emergence takes a random free Spawn point along the walls. The move between Sections is a glide, and Emergence (`stagger` / `all`) is set per Section. A No-shoot Target leaves when a Shot lands on it, instead of staying up.
- Amended by ADR 0008: with a mouse, the player turns the view freely under pointer lock and shoots at the screen centre. The camera still arrives at each Section facing its authored view, and on touch the view stays fixed.
