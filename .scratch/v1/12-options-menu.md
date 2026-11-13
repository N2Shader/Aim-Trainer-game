---
status: done
blocked-by: [01, 11]
---
# Options menu: Reduced motion, Aim assist, volume

## Done when
- An Options screen is reachable from level select and Results. It holds Reduced motion, Aim assist, music volume, effects volume and mute. Settings persist in the save.
- Aim assist snaps each Shot of a burst within a small radius to the nearest Target. The radius is tuned for the screen-centre crosshair (mouse and touch both aim there, ADR 0008, 0009) and the pen's aim under its tip, and it doesn't affect Best score.
- Reduced motion defaults to the OS setting until the player changes it.
- Reduced motion softens the Camera rail (moved here from ticket 09): today it only makes Targets appear without the emerge motion. It should also make the glide, the look turns between Sections (200°/s in `RailCamera.ts`) and the 0.3 s snap back gentler, and remove any camera sway or shake added by then (none exists yet).

## Comments

- **2026-11-13:** Re-scoped by the user while building (ADR 0012): Reduced motion and Aim assist are dropped from v1, and the old Reduced motion code (Targets appearing without the emerge motion under the OS setting) is removed. The "Done when" lines about them no longer apply.
- **2026-11-13:** Built. There's an unstyled Options screen with music volume, effects volume and mute. It opens from Level select and Results, and Back returns to whichever one opened it. The menu ignores it during an ad break. Settings are saved (`options` in the save; old or corrupt values fall back to full volume, not muted). A detached watch, linked once per session by the first Game, applies them to the session audio at once, so the music over the menus changes too. Gain changes glide (~0.1 s, so a slider never clicks), except while the AudioContext is suspended, when they're set directly.
  - Files: `src/storage/PlayerOptions.ts` (new), `src/storage/SaveData.ts`, `src/storage/SaveData.test.ts`, `src/composables/useStorage.ts`, `src/composables/useGame.ts`, `src/core/AudioManager.ts`, `src/core/Game.ts`, `src/core/TargetSpawner.ts`, `src/core/types.ts`, `src/ui/Options.vue` (new), `src/ui/LevelSelect.vue`, `src/ui/Results.vue`, `src/ui/format.ts`, `src/App.vue`, `docs/adr/0012-no-reduced-motion-or-aim-assist-in-v1.md` (new), `.scratch/v1/spec.md`, `GLOSSARY.md`, `CLAUDE.md`.
  - Follow-ups: ticket 16 still says motion "respects Reduced motion" (left unedited, see ADR 0012). `ReloadButton.vue` keeps its OS `prefers-reduced-motion` CSS, so decide whether to keep it. The options link only starts when the first Game mounts; if the game ever opens on a menu instead of a Round, it has to move.
