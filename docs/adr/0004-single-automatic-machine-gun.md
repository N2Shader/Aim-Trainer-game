# One weapon: a fully automatic futuristic Machine gun

The game has exactly one weapon, a futuristic Machine gun. It is fully automatic: while the player holds fire (mouse button, finger or pen down), it fires Shots at a fixed fire rate. The prototype fired one raycast per click, and that goes away. We rejected weapon switching, pickups and upgrades. Mechanics come first (CLAUDE.md game rules), and a single, well-tuned gun keeps the work on shooting feel instead of on a weapon system.

## Consequences

- Every round fired is a Shot. Accuracy is Hits ÷ Shots, so holding fire into empty space lowers it.
- Fire rate, Magazine size and reload delay are config. Difficulties may tune them, but the weapon is always the same Machine gun.
- Resistance is counted in Hits, so it has to be tuned against the fire rate. A Target that needs one Hit dies instantly under automatic fire.
- On touch, holding a finger down both aims and fires. The touch spike (ticket 01) must test hold-to-fire.
- Audio and feedback must stay pleasant under sustained fire: no stacked shot sounds and no per-Shot allocations.
- Non-goals: weapon switching, weapon pickups, upgrades and alternate fire.
