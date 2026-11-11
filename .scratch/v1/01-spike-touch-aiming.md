---
status: done
blocked-by: []
---
# Spike: touch aiming

Throwaway prototype to settle how shooting works on a phone, where the finger covers the Target. The weapon is a fully automatic Machine gun (ADR 0004), so fire is held, not tapped.

## Done when
- Hold-to-fire under the finger and drag-crosshair with a separate held fire area are both playable on a real phone, in portrait, including tracking a Moving Target during a burst.
- A mock Reload button in the bottom corner shows whether it is reachable with a thumb while aiming.
- The verdict is recorded as an ADR and the prototype code is deleted.

## Comments

- **2026-10-25:** Spike prototype built; waiting for the real-phone playtest. Open the dev server with `#spike-touch` (`pnpm dev --host`, then `http://<pc-ip>:5173/#spike-touch` on the phone) and start Level 1. The top-right switch toggles **Aim: under finger** (the current game: hold the canvas to aim and fire) and **Aim: drag + Fire button** (relative drag anywhere moves the crosshair like a trackpad, hold the right-hand Fire button to shoot; the drag sensitivity cycles ×1 / ×1.5 / ×2). A mock **Reload** button (bottom left, counts presses, never a Shot) is in both schemes. Files: `src/spike/` (`TouchSpike.vue`, `CapturedPointer.ts`, `TouchSpikeSettings.ts`), plus `SPIKE(01)` hooks in `core/types.ts` (`SpikeTouchAccess`, `Game.spikeTouch`), `core/Game.ts`, `core/PointerInput.ts` (`setAimFromCanvasPixels`), `composables/useGame.ts` and `ui/GameView.vue`. Still to do: record the verdict as an ADR (scheme, Reload corner for ticket 07, drag sensitivity), then delete `src/spike/` and every `SPIKE(01)` hook.
- **2026-10-25:** First playtest: both schemes work, but the feel isn't right yet. No verdict and no ADR yet. Parked for another session. The spike code stays in the tree until then (dev server only, `#spike-touch`, out of the build). Next session: pin down what feels off, tune or try a variant (e.g. crosshair offset above the finger, drag acceleration, a bigger or repositioned Fire area), then record the verdict in an ADR and delete `src/spike/` plus every `SPIKE(01)` hook.
- **2026-11-06:** Ticket 07 was built before this verdict, by the user's choice, with the real Reload button (`src/ui/ReloadButton.vue`) provisionally bottom left, where this spike's mock sits. When the verdict picks a corner, change it there.
- **2026-11-10:** Verdict (user's call), recorded in ADR 0009: neither spike scheme. A drag on the canvas turns the camera like mouse pointer lock, Shots go to the screen centre, and a touch-only Fire button (bottom right) holds the trigger. Reload stays bottom left. Phones play in landscape only, with a "Please turn your phone sideways to play" prompt in portrait that pauses the Round. Built in `core/TouchDragLook.ts`, `ui/FireButton.vue`, `ui/RotatePrompt.vue` and `composables/useLandscapeRequired.ts`; `src/spike/` and every `SPIKE(01)` hook are deleted. Still open: a real-phone playtest of the new scheme (drag sensitivity `TouchLookSensitivity`, Fire button size and place), then mark this done.
- **2026-11-10:** Playtest: working well. Tuned: drag sensitivity 1 → 1.5, Fire and Reload buttons round, and touch devices get 10 s more on every Level (`TouchTimeBonusSeconds`). Done.
