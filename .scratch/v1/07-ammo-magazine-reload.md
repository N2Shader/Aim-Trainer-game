---
status: done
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

## Comments

- **2026-11-07:** Built the Magazine, Reload and Dry fire per Difficulty, config in `weapon.magazine`: Easy unlimited, Medium 30 Shots with automatic Reload (0.5 s wait, 2.8 s Reload), Hard 20 Shots with manual Reload. Decided with the user: R and right-click also start an early Reload on Medium, and ticket 01 had no verdict, so the Reload button is provisionally bottom left. Unit tests and typecheck pass; not yet played in a browser or on a phone.
  - **Files:** `core/Magazine.ts` (+ test), `core/MachineGun.ts` (+ test), `core/ShotOutcomes.ts` (split out of `Game.ts`), `core/Game.ts`, `core/types.ts`, `core/MachineGunAnimations.ts`, `core/MachineGunModel.ts`, `core/MachineGunSound.ts`, `core/PointerInput.ts`, `core/KeyboardInput.ts`, `levels/types.ts`, `levels/level.schema.json`, `levels/level1.json`, `levels/Difficulty.test.ts`, `levels/Levels.test.ts`, `composables/useGame.ts`, `ui/ReloadButton.vue`, `ui/GameView.vue`, `ui/Hud.vue`, `ui/format.ts`.
  - **Follow-ups:** ticket 01 picks the button's final corner, and whether it covers Targets on a phone. Ticket 11 replaces the placeholder Dry fire tick and adds the Reload sound.
- **2026-11-07:** The Reload button shows only on touch devices, of any size (`pointer: coarse`). A width limit like 768 px would leave tablets on Hard with no way to reload. With a mouse, the HUD's Magazine line ends with "R to reload" while there is something to refill (`ui/GameView.vue`, `ui/Hud.vue`, `ui/ReloadButton.vue`).
