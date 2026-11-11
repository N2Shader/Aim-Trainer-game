# Levels unlock in order; clearing early pays a Time bonus

Ticket 08 left progression and the early-finish reward open. Both are settled here; Round length and Level 2's Speed are not (see below).

- **Unlocks:** Level 1 is always Unlocked. The next Level is Unlocked when a Round of the one before it ends with every Section Cleared before the Timer runs out, on any Difficulty. All three Difficulties of the new Level open with it. A Round that runs out of time unlocks nothing. Unlocks are saved in localStorage with the rest of the save data, so a returning player keeps them.
- **No stars, no other progression:** the Best score per Level × Difficulty stays the replay goal. Upgrades, shop and currency remain non-goals (spec).
- **Time bonus:** when every Section is Cleared before the Timer runs out, each second left adds points to the Score. The rate is Level config, so Levels and Difficulties can tune it. The bonus counts toward the Best score, and Results show it as its own line. A Round that runs out of time gets none.
- **Touch players get paid for all their time left**, including the touch +10 s (ADR 0009). At the same speed, a phone Score runs higher than a desktop one. That's accepted: there are no leaderboards, and the Best score is local to the save.

## Considered

- Every Level open from the start: simplest and fastest into play, but gives no sense of moving through the course.
- Stars per Level × Difficulty from score thresholds: rejected for now; it's a second goal on top of the Best score and needs per-Level tuning.
- Unlocking on any finished Round: nobody gets stuck, but the next Level would mean nothing earned.
- Time left as nothing, or only a tie-breaker: speed would barely matter, though the Timer is the game's pressure.

## Still open

- **Round length** against Poki's playtime target (>3 min average, ≥25% of plays over 3 min): the user will ask Poki. Until then Level 1 stays at 60 s (70 s on touch).
- **Level 2's Speed mechanic:** the rule and its numbers are left to ticket 17.

## Consequences

- The save data gains the Unlocked Levels. Only Level 1 exists today, so an old save simply starts with Level 1 Unlocked.
- The game opens straight into a Round on the last played Level (ticket 04). That Level is always Unlocked, since the player reached it.
- Level select shows locked Levels as locked.
- The Score is no longer only Targets' points; "It never goes down" still holds.
