# On touch, a drag turns the view and a Fire button shoots; phones play in landscape

Ticket 01's spike tried two touch schemes: hold-to-fire under the finger, and a drag that moved the crosshair like a trackpad with a held Fire button. Neither felt right: under the finger the thumb hides the Target, and moving a crosshair over a fixed view isn't how mouse players play since ADR 0008. We picked a third scheme, the touch version of mouse free look.

- **Drag to look:** a finger dragged anywhere on the canvas turns the camera, the way the mouse does under pointer lock (`core/TouchDragLook.ts`, no new package). Dragging right turns right; dragging up looks up. At sensitivity 1, a drag across the canvas's height turns the view by its vertical field of view; after the first playtest it's 1.5 (`TouchLookSensitivity`, a camera-feel constant). The same limits as the mouse apply: up to `MaxPlayerYaw` either side of the Look, and the snap back when a Section is Cleared (ADR 0008). One finger drags at a time, and a drag turns the view only while the Round runs.
- **Shots go to the screen centre:** as under pointer lock. A touch on the canvas never fires. (Since 2026-11-24 no crosshair is drawn there, ADR 0008's update.)
- **Fire button:** holding it holds the Machine gun's trigger (ADR 0004). It shows bottom right, while the Round runs, on touch devices of any size (`pointer: coarse`, like the Reload button). The left thumb drags, the right thumb fires.
- **Reload button:** stays bottom left (ticket 07's provisional corner), across from Fire.
- **First press:** a tap on the canvas starts or resumes the Round and never fires, as with a mouse.
- **Touch time bonus:** dragging and holding Fire is slower than a mouse, so on touch devices (`pointer: coarse`) every Level's Round gets 10 s more (`TouchTimeBonusSeconds` in `core/Timer.ts`), on top of the Difficulty's time limit. Best scores are still kept per Level × Difficulty, shared across devices.
- **Pen:** keeps ADR 0008's fallback: it aims under the tip and fires on press.
- **Phones in landscape only:** a phone held in portrait (`orientation: portrait`, narrower than 600 CSS px, `pointer: coarse`) gets a full-screen "Please turn your phone sideways to play" prompt over the game. It takes every press, and it pauses a running Round. Once the phone is turned back, the Round shows Paused until a tap. Tablets stay playable in both orientations, and a narrow desktop window is never blocked.

## Why landscape on phones

With a drag thumb and a Fire thumb, a portrait phone leaves both thumbs in the bottom half of a narrow screen, and the widened field of view makes Targets small. Poki asks for "portrait or landscape, or both" on mobile, so landscape-only phones are allowed. We give up what Poki's portrait advice promises: more players entering gameplay and eligibility for Gamebar Display ads.

## Consequences

- Amends ADR 0001 (portrait-first, both orientations playable): phones are landscape only; tablets and desktop keep both.
- Amends ADR 0008's touch bullet: on touch the view is no longer fixed and the player no longer aims under the finger. A Section's Look still has to show every Target, since it's the view on arrival.
- CLAUDE.md game rule 4, the spec's Camera rule and the glossary's Camera rail entry now cover touch free look.
- Aim assist (ticket 12) only needs to work for the screen-centre crosshair on touch; the pen still aims under its tip.
- The spike code (`src/spike/` and every `SPIKE(01)` hook) is deleted.
