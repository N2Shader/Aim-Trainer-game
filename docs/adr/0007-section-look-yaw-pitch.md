# A Section's look is a yaw and pitch from the rail, and the yaw turns the whole Section

ADR 0006 reserved each Section's `lookAt` and kept it `null`: the camera always looked forward along the rail. Sections now set a look: `"lookAt": { "yaw": 40, "pitch": -5 }`, in degrees. The yaw turns the view from the rail's direction of travel (positive: right, -180..180). The pitch tilts it (positive: up, -60..60). `null` still means looking forward.

The look is relative to the rail, not a point in the world. Editing the rail or moving a Section's `at` keeps the look's meaning, the same way progress keeps `at`'s meaning (ADR 0006).

The yaw turns the Section's whole frame, so walls, Spawn points and Targets turn with the view and stay authored as "x right, distance ahead" of what the player sees. This keeps game rule 4: each Section is one fixed, authored view with every Target on screen. The pitch only tilts the camera; walls stay upright and Targets keep facing the Section's horizontal view.

During Travel, the look turns from the leaving Section's look to forward, follows the rail for the rest of the glide, and turns to the next Section's look just before arriving. Each turn runs at a fixed turn speed (200°/s) with the travel easing; a glide too short for both turns (or none, when two Sections share a stop) is lengthened to fit them. On the way to the rail end after the last Section, it only turns to forward. (Amended 2026-10-31: the look used to blend from Section to Section over the whole glide.)

The `#debug` Scrub view sets looks: drag on the canvas to turn, then copy `lookAt`, copy a whole new Section at that spot, or set an existing Section to the Scrub view.

## Consequences

- The player still never turns the view. The look is authored per Section, and only Travel changes it (game rule 4).
- `Levels.test.ts` measures wall clearance in the turned Section frame.
- The look is a Section setting, so a Difficulty never changes it.
- Amended by ADR 0008: with a mouse, the player turns the view freely at a Section. The camera arrives facing the Look, and Travel blends from wherever the player was looking.
