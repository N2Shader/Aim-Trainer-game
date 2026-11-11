---
status: done
blocked-by: [04]
---
# Poki SDK integration

Replace the stub in `platform/poki.ts` with real calls, following `docs/research/poki-requirements.md`.

## Done when
- The SDK script tag is in `<head>`. `init()` failing or being ad-blocked never stops the game.
- `gameLoadingFinished` fires when loading is done.
- `gameplayStart` fires on the first input of a Round, and `gameplayStop` at Round end.
- `commercialBreak` runs before the next Round (Retry, Try Harder, or Levels → start).
- The game pauses during ads, and audio mutes once ticket 11 lands.
- No SDK event fires twice in a row.
- Space, the arrow keys and wheel scrolling don't scroll the parent page.
- Typed declarations exist for only the calls we use, with no `@poki/sdk` dependency.

## Comments

- **2026-11-11:** Done.
  - **What was built:**
    - The SDK script loads in `<head>`.
    - `platform/PokiPlatform.ts` puts the SDK behind Poki's rules:
      - init never rejects;
      - a missing or blocked SDK turns every call into a no-op;
      - no event is sent twice in a row, and none during a break;
      - a break stops gameplay first.
    - `gameLoadingFinished` fires when the first Round's files are in. Each Game has one three.js LoadingManager (`core/AssetLoading.ts`, the user's choice), passed to the gun, the KTX2 transcoder, the muzzle flash, the Impact marks and the Target art. If the player presses first, it is sent just before `gameplayStart`, to keep Poki's order.
    - A `commercialBreak` runs before Retry, Try Harder and Levels → start, never before the opening Round. No Game exists during the break, the session audio is suspended (`onAdBreakChange` → `setAdPlaying`), and the menu ignores presses.
    - `platform/PageScroll.ts` stops Space, the arrow keys and the wheel from scrolling the parent page. Focused buttons and fields keep their keys.
    - `rewardedBreak` was removed (rewarded ads are a v1 non-goal).
  - **Files:**
    - `index.html`, `src/main.ts`, `src/App.vue`, `src/composables/useGame.ts`, `src/platform/{poki,PokiPlatform,PageScroll}.ts` (+ tests).
    - `src/core/{AssetLoading,Game,types,MachineGunModel,MuzzleFlashModel,ImpactMarks,ImpactMarkTexture,TargetPool,TargetArt,AudioManager}.ts`, `CLAUDE.md`.
  - **Tests:** `PokiPlatform.test.ts` (7), `PageScroll.test.ts` (3).
  - **Follow-ups:**
    - Ticket 13's loading screen can listen to the Game's `loaded` event, and a progress bar can use the manager's `onProgress`. A Level's models must be given the same manager and start in the same tick.
    - Pause/unpause has no `commercialBreak` yet. Poki suggests one on unpause, but the ticket only asks for one before the next Round.
    - The wheel is blocked on the whole page. If a menu ever overflows its frame, it can't be wheel-scrolled (ticket 16).
    - Poki's [Expect] pause on Esc or Space: Esc pauses through the pointer lock, but Space doesn't (ticket 19's QA).
