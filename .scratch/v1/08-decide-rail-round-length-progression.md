---
status: needs-triage
blocked-by: []
---
# Decide: Section layout, Round length, progression

Parked during the grilling (Q4 and Q5). It's the user's decision; resolve it with `grilling`.

## Done when
- Rail motion is Section to Section (settled, ADR 0005). Each Section is a fixed view with no player look control (settled). Decided here: how the move between Sections looks (cut or short glide), and how many Sections a Level has. Recorded as an ADR.
- Round length is set against Poki's playtime target (>3 min average, ≥25% of plays over 3 min).
- Progression is decided (stars, unlocks or none), and so is how Level 2's Speed mechanic works on the chosen rail (faster Target emergence and faster moves between Sections; no Lifetime, ADR 0005).
- Within a Section: whether its Targets emerge all at once or in a sequence. Also what clearing the last Section before the Timer runs out gives.
- The spec's open questions are updated.

Partly settled in ticket 22 / ADR 0006: the move is a glide (speed + easing per Level), Level 1 has 3 Sections for now, Emergence (`stagger` / `all`) is per Section, and the Timer keeps running during Travel. Still open: Round length, progression, the early-finish reward and Level 2's Speed tuning.
