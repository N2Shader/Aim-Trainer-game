import { describe, expect, it } from 'vitest'
import { createPokiPlatform } from './PokiPlatform'
import type { PokiSdk } from './PokiPlatform'

/** A stand-in SDK that records every call in order; its commercial break ends when the test says. */
const createFakeSdk = (overrides: Partial<PokiSdk> = {}) => {
  const calls: string[] = []
  let endBreak: () => void = () => {}
  const sdk: PokiSdk = {
    init: async () => {
      calls.push('init')
    },
    gameLoadingFinished: () => calls.push('gameLoadingFinished'),
    gameplayStart: () => calls.push('gameplayStart'),
    gameplayStop: () => calls.push('gameplayStop'),
    commercialBreak: () => {
      calls.push('commercialBreak')
      return new Promise<void>((resolve) => {
        endBreak = resolve
      })
    },
    ...overrides,
  }
  return { sdk, calls, endBreak: () => endBreak() }
}

describe('Poki platform', () => {
  it('lets the game load when init() fails', async () => {
    const { sdk } = createFakeSdk({ init: () => Promise.reject(new Error('blocked')) })
    await expect(createPokiPlatform(sdk).init()).resolves.toBeUndefined()
  })

  it('never sends gameplayStart or gameplayStop twice in a row, nor a stop before any start', () => {
    const { sdk, calls } = createFakeSdk()
    const poki = createPokiPlatform(sdk)
    poki.gameLoadingFinished()
    poki.gameplayStop()
    poki.gameplayStart()
    poki.gameplayStart()
    poki.gameplayStop()
    poki.gameplayStop()
    poki.gameplayStart()
    expect(calls).toEqual(['gameLoadingFinished', 'gameplayStart', 'gameplayStop', 'gameplayStart'])
  })

  it('sends gameLoadingFinished once, before the first gameplayStart even if the press came first', () => {
    const { sdk, calls } = createFakeSdk()
    const poki = createPokiPlatform(sdk)
    poki.gameplayStart()
    poki.gameLoadingFinished()
    poki.gameplayStop()
    poki.gameLoadingFinished()
    expect(calls).toEqual(['gameLoadingFinished', 'gameplayStart', 'gameplayStop'])
  })

  it('sends no events during a commercial break and says when the ad break starts and ends', async () => {
    const { sdk, calls, endBreak } = createFakeSdk()
    const poki = createPokiPlatform(sdk)
    const adBreakChanges: boolean[] = []
    poki.onAdBreakChange((isAdBreak) => adBreakChanges.push(isAdBreak))
    poki.gameplayStart()
    const adBreak = poki.commercialBreak()
    expect(adBreakChanges).toEqual([true])
    poki.gameplayStart()
    poki.gameplayStop()
    endBreak()
    await adBreak
    expect(adBreakChanges).toEqual([true, false])
    poki.gameplayStart()
    expect(calls).toEqual(['gameLoadingFinished', 'gameplayStart', 'gameplayStop', 'commercialBreak', 'gameplayStart'])
  })

  it('never sends commercialBreak twice in a row, whether the second asks during the first or after it', async () => {
    const { sdk, calls, endBreak } = createFakeSdk()
    const poki = createPokiPlatform(sdk)
    const firstBreak = poki.commercialBreak()
    const overlappingBreak = poki.commercialBreak()
    endBreak()
    await Promise.all([firstBreak, overlappingBreak])
    await poki.commercialBreak()
    expect(calls).toEqual(['commercialBreak'])
  })

  it('ends the ad break when the SDK break fails', async () => {
    const { sdk } = createFakeSdk({ commercialBreak: () => Promise.reject(new Error('no fill')) })
    const poki = createPokiPlatform(sdk)
    const adBreakChanges: boolean[] = []
    poki.onAdBreakChange((isAdBreak) => adBreakChanges.push(isAdBreak))
    await expect(poki.commercialBreak()).resolves.toBeUndefined()
    expect(adBreakChanges).toEqual([true, false])
  })

  it('lets the game load and play when the SDK is missing or ad-blocked', async () => {
    const poki = createPokiPlatform(undefined)
    await expect(poki.init()).resolves.toBeUndefined()
    poki.gameLoadingFinished()
    poki.gameplayStart()
    poki.gameplayStop()
    await expect(poki.commercialBreak()).resolves.toBeUndefined()
  })
})
