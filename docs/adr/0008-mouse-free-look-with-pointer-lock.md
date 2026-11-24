# With a mouse, the player turns the view freely under pointer lock; Esc pauses

> **Amended by ADR 0009:** on touch, a drag turns the view the same way and a Fire button shoots at the screen centre. The touch bullet below is replaced.
>
> **Update 2026-11-24:** no crosshair is drawn. Shots still go to the screen centre under pointer lock and on touch. Without the lock (refused, or a pen), Shots go under the pointer and the system cursor stays visible to show where.

Aiming a crosshair across a fixed view didn't feel right with a mouse. With a mouse, the game now uses the Pointer Lock API through three.js's `PointerLockControls` (`three/addons`, no new package). The cursor is hidden, the mouse turns the camera freely, and the crosshair is always the screen centre, which is where Shots go. We picked full free look over two alternatives: keeping the view fixed and moving the crosshair with mouse deltas, and turning only a few degrees around the Section's Look.

This replaces game rule 4's "the player never turns the view" for mouse play. The rest of the rail-shooter model stays: the player never moves, and the camera only travels when the current Section is Cleared.

- **At a Section:** the camera arrives facing the Section's Look (ADR 0007), plus any turn the player made during Travel. On touch that's exactly the Look, with every Target on screen. From there, the player looks around freely, up to 45° to either side of the Section's Look (pitch keeps three's default limit: straight up or down). The side limit keeps the player from turning their back on the Section and losing the Targets. It is a camera-feel constant (`MaxPlayerYaw` in `RailCamera.ts`) and applies during Travel too, measured from the rail's blending look.
- **During Travel:** the player keeps free look; only the Machine gun is blocked. The camera looks along the rail's Look (blending to the next Section's, as before) plus the player's offset, so the rail's turns carry the view like a vehicle would. The offset the player had when the Section was Cleared fades out in 0.3 s with an ease-out (the snap back), so a player who Cleared the last Target looking at the floor doesn't glide the whole way looking down. Turns made during the glide stay, and the player arrives with them. On touch there is no offset, so Travel looks as it did. The snap back is a camera-feel constant in `RailCamera.ts`, not Level config. GSAP was rejected for it: it would be a new dependency, and its own ticker wouldn't pause with the game loop. A first version blocked mouse look during Travel and felt unnatural.
- **Touch and pen:** there is no pointer lock on phones and tablets. The view stays fixed on the Section's Look and the player aims under the finger, as before (ticket 01 still decides the touch scheme).
- **Ready and Paused:** a Round waits, "ready", until the player's first press: "Click or tap when ready to begin". With a mouse, that press asks for the lock, and the Round starts once it's granted. That first press never fires. When the mouse leaves pointer lock (Esc, a tab switch), the Round pauses: "Paused. Click to resume". The Timer, Emergence and Travel stop until a press locks the pointer again. Both messages are centred over a dimmed overlay.
- **Lock refused:** if the browser refuses the first lock (e.g. an iframe without permission), the Round plays without it, aiming at the cursor over the fixed view. A refusal on resume is the browser's short wait after Esc, so the game stays paused until the next press.

## Consequences

- CLAUDE.md game rule 4, the spec's Camera rule and the glossary's Camera rail and Look entries now cover mouse free look. This amends ADR 0005's "the player never moves or turns the view" and ADR 0007's "the player still never turns the view".
- "Manual pause" is no longer a v1 non-goal: Esc pauses, which also covers Poki's "ESC or spacebar for pause/resume" expectation.
- Poki `gameplayStart` fires on the first press (Poki: on first input, not on load) and on each resume. `gameplayStop` fires on pause and at the end. A `commercialBreak` on resume is left to the Poki SDK ticket (10).
- Section authoring doesn't change: the Look still has to show every Target, because that's the view the player gets on arrival, and on touch it's the only view.
- Targets may now be behind or beside a mouse player. A future Section could use this on purpose, but none does yet.
- Aim assist (ticket 12) has to work for both the screen-centre crosshair and the finger.
