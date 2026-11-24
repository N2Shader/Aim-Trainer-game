// The Poki SDK behind the rules its docs set (docs/research/poki-requirements.md): the game
// loads even if the SDK fails or is blocked, no event is sent twice in a row, and none while
// an ad break runs. No `window` here, so it runs in tests with a fake SDK; `poki.ts` hands
// it the real one.

/** The SDK calls the game uses: no `@poki/sdk` dependency, only these declarations. */
export interface PokiSdk {
  init: () => Promise<void>
  gameLoadingFinished: () => void
  gameplayStart: () => void
  gameplayStop: () => void
  /** Resolves when the break is over (with or without an ad). */
  commercialBreak: () => Promise<void>
}

export type AdBreakListener = (isAdBreak: boolean) => void

export interface PokiPlatform {
  /** Never rejects: the game loads whether the SDK is there, blocked or failing. */
  init: () => Promise<void>
  gameLoadingFinished: () => void
  gameplayStart: () => void
  gameplayStop: () => void
  /** Stops gameplay first if it runs. Resolves when the break is over, or at once when no ad can run. Never rejects. */
  commercialBreak: () => Promise<void>
  /** Told `true` when an ad break starts and `false` when it ends, to mute audio meanwhile. Returns the unsubscribe. */
  onAdBreakChange: (listener: AdBreakListener) => () => void
}

/** `sdk` is undefined when the script didn't load (offline, ad blocker). */
export const createPokiPlatform = (sdk: PokiSdk | undefined): PokiPlatform => {
  const adBreakListeners = new Set<AdBreakListener>()
  let isGameplayRunning = false
  let isLoadingFinished = false
  let isAdBreak = false
  /** Cleared by the next gameplayStart: Poki events never repeat back to back. */
  let isLastEventCommercialBreak = false
  let currentBreak: Promise<void> | null = null

  // Poki: "Initialized, something went wrong, load your game anyway".
  const init = async () => {
    try {
      await sdk?.init()
    } catch (error) {
      console.warn('Poki SDK failed to initialise; the game goes on without it', error)
    }
  }

  const gameLoadingFinished = () => {
    if (isLoadingFinished || isAdBreak) return
    isLoadingFinished = true
    sdk?.gameLoadingFinished()
  }

  // Poki's order is gameLoadingFinished → gameplayStart. The Round can't start while its files
  // load, but if gameplay ever starts first, loading counts as finished from then.
  const gameplayStart = () => {
    if (isGameplayRunning || isAdBreak) return
    gameLoadingFinished()
    isGameplayRunning = true
    isLastEventCommercialBreak = false
    sdk?.gameplayStart()
  }

  const gameplayStop = () => {
    if (!isGameplayRunning || isAdBreak) return
    isGameplayRunning = false
    sdk?.gameplayStop()
  }

  const setAdBreak = (nextIsAdBreak: boolean) => {
    isAdBreak = nextIsAdBreak
    adBreakListeners.forEach((listener) => listener(nextIsAdBreak))
  }

  /** The whole break counts as an ad: Poki's ad-start callback may never be called, so it isn't used. */
  const runCommercialBreak = async (adSdk: PokiSdk) => {
    setAdBreak(true)
    try {
      await adSdk.commercialBreak()
    } catch (error) {
      console.warn('Poki commercial break failed; the game goes on', error)
    } finally {
      setAdBreak(false)
    }
  }

  // Poki's order is gameplayStop → commercialBreak → gameplayStart. A break asked for while
  // one runs joins it; one asked for right after another, with no gameplay between, is skipped.
  const commercialBreak = () => {
    gameplayStop()
    if (!sdk || isLastEventCommercialBreak) return currentBreak ?? Promise.resolve()
    isLastEventCommercialBreak = true
    currentBreak = runCommercialBreak(sdk).finally(() => {
      currentBreak = null
    })
    return currentBreak
  }

  const onAdBreakChange = (listener: AdBreakListener) => {
    adBreakListeners.add(listener)
    return () => {
      adBreakListeners.delete(listener)
    }
  }

  return { init, gameLoadingFinished, gameplayStart, gameplayStop, commercialBreak, onAdBreakChange }
}
