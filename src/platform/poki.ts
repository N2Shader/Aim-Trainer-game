// ============================================================================
// POKI SDK WRAPPER — STUB ONLY. No real SDK code yet.
// ----------------------------------------------------------------------------
// When integrating:
//   1. Load the Poki SDK script (index.html or a dynamic <script> inject).
//   2. Replace each no-op below with the matching `PokiSDK.*` call.
//   3. Pause the game loop + mute audio around commercialBreak/rewardedBreak.
// Keep all SDK access behind this module so the rest of the game never
// touches `window.PokiSDK` directly (and runs fine without it locally).
// ============================================================================

export interface PokiPlatform {
  init: () => Promise<void>
  gameLoadingFinished: () => void
  gameplayStart: () => void
  gameplayStop: () => void
  /** Resolves when the ad is done (or immediately when no ad is shown). */
  commercialBreak: () => Promise<void>
  /** Resolves `true` if the player earned the reward. */
  rewardedBreak: () => Promise<boolean>
}

export const Poki: PokiPlatform = {
  init: async () => {},
  gameLoadingFinished: () => {},
  gameplayStart: () => {},
  gameplayStop: () => {},
  commercialBreak: async () => {},
  rewardedBreak: async () => false,
}
