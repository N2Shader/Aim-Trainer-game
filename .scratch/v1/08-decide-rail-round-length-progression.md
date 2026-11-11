---
status: done
blocked-by: []
---
# Decide: Section layout, Round length, progression

Parked during the grilling (Q4 and Q5). It's the user's decision; resolve it with `grilling`.

## Done when
- Rail motion is Section to Section (settled, ADR 0005). Each Section has one authored view, its Look; the player turns from it with the mouse or a drag (ADR 0008, 0009). Decided here: how the move between Sections looks (cut or short glide), and how many Sections a Level has. Recorded as an ADR.
- Round length is set against Poki's playtime target (>3 min average, ≥25% of plays over 3 min).
- Progression is decided (stars, unlocks or none), and so is how Level 2's Speed mechanic works on the chosen rail (faster Target emergence and faster moves between Sections; no Lifetime, ADR 0005).
- Within a Section: whether its Targets emerge all at once or in a sequence. Also what clearing the last Section before the Timer runs out gives.
- The spec's open questions are updated.

Partly settled in ticket 22 / ADR 0006: the move is a glide (speed + easing per Level), the number of Sections is per Level (Level 1 has 5), Emergence (`stagger` / `all`) is per Section, and the Timer keeps running during Travel. Still open: Round length, progression, the early-finish reward and Level 2's Speed tuning.

## Comments

- **2026-11-10:** Closed with the user, recorded in ADR 0010. Progression: Levels unlock in order; the next one opens when every Section of the one before is Cleared, on any Difficulty, and all its Difficulties open with it. No stars. Early finish: a Time bonus, points per second left (rate in Level config), counted in the Best score and shown on Results; touch players are paid for all their time left, the +10 s included. Not decided here, by the user's choice: Round length (the user will ask Poki; Level 1 stays 60 s, 70 s on touch) and Level 2's Speed (rule and numbers move to ticket 17). Build work: tickets 23 (Level unlocks) and 24 (Time bonus). Tickets 09 and 17 no longer wait on this one.
