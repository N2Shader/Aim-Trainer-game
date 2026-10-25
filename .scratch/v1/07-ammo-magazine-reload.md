---
status: ready
blocked-by: [01, 03, 20]
---
# Ammo: Magazine, Reload and Dry fire per Difficulty

## Done when
- Easy has unlimited Shots.
- Medium has a Magazine with automatic Reload after a short delay.
- Hard has a Magazine with manual Reload: a large HUD button in the corner the touch spike chose, or right-click on desktop. Pressing the button is never a Shot.
- Holding fire while empty or reloading is a Dry fire: no Shot is counted, the empty click doesn't repeat at the fire rate, and the Reload button pulses on Hard.
- The HUD shows the ammo count on Medium and Hard. Magazine size and reload delay are Difficulty config.
- Unit tests cover the ammo state machine and Dry fire counting.
