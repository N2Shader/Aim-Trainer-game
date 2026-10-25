---
status: ready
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
