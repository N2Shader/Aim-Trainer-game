---
status: ready
blocked-by: [01, 11]
---
# Options menu: Reduced motion, Aim assist, volume

## Done when
- An Options screen is reachable from level select and Results. It holds Reduced motion, Aim assist, music volume, effects volume and mute. Settings persist in the save.
- Aim assist snaps each Shot of a burst within a small radius to the nearest Target. The radius is tuned for the screen-centre crosshair (mouse and touch both aim there, ADR 0008, 0009) and the pen's aim under its tip, and it doesn't affect Best score.
- Reduced motion defaults to the OS setting until the player changes it.
- Reduced motion softens the Camera rail (moved here from ticket 09): today it only makes Targets appear without the emerge motion. It should also make the glide, the look turns between Sections (200°/s in `RailCamera.ts`) and the 0.3 s snap back gentler, and remove any camera sway or shake added by then (none exists yet).
