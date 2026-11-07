// The Machine gun's ammo state machine (no three): ready -> empty -> reloading -> ready,
// or ready -> reloading when the player reloads early. With no config it has unlimited
// Shots and nothing to reload, so callers treat every Difficulty the same.

import type { MagazineConfig } from '../levels/types'

export type MagazineStatus = 'ready' | 'empty' | 'reloading'

export interface MagazineSnapshot {
  shotsLeft: number
  size: number
  status: MagazineStatus
  reload: MagazineConfig['reload']
}

export interface MagazineHandlers {
  /** A Reload started; it takes `reloadSeconds`. */
  onReloadStart?: (reloadSeconds: number) => void
  /** A Reload ended: the Magazine is full. */
  onReloadEnd?: () => void
}

export interface Magazine {
  canFire: () => boolean
  spendShot: () => void
  /** The player asks for a Reload: ignored when there is nothing to refill or one is under way. */
  requestReload: () => void
  /** Advances the reload delay and the Reload one step. */
  update: (stepSeconds: number) => void
  /** Null with unlimited Shots: there is no Magazine to show. */
  getSnapshot: () => MagazineSnapshot | null
}

const createUnlimitedMagazine = (): Magazine => ({
  canFire: () => true,
  spendShot: () => {},
  requestReload: () => {},
  update: () => {},
  getSnapshot: () => null,
})

const createLimitedMagazine = (config: MagazineConfig, handlers: MagazineHandlers): Magazine => {
  let shotsLeft = config.size
  let isReloading = false
  /** Seconds left of the Reload, or of the wait before an automatic one while empty. */
  let secondsLeft = 0

  const getStatus = (): MagazineStatus => {
    if (isReloading) return 'reloading'
    return shotsLeft > 0 ? 'ready' : 'empty'
  }

  const startReload = () => {
    isReloading = true
    secondsLeft = config.reloadSeconds
    handlers.onReloadStart?.(config.reloadSeconds)
  }

  const endReload = () => {
    isReloading = false
    shotsLeft = config.size
    handlers.onReloadEnd?.()
  }

  const spendShot = () => {
    shotsLeft -= 1
    if (shotsLeft === 0 && config.reload === 'automatic') secondsLeft = config.reloadDelay
  }

  const requestReload = () => {
    if (!isReloading && shotsLeft < config.size) startReload()
  }

  const update = (stepSeconds: number) => {
    if (!isReloading && (shotsLeft > 0 || config.reload === 'manual')) return
    secondsLeft -= stepSeconds
    if (secondsLeft > 0) return
    if (isReloading) endReload()
    else startReload()
  }

  return {
    canFire: () => getStatus() === 'ready',
    spendShot,
    requestReload,
    update,
    getSnapshot: () => ({ shotsLeft, size: config.size, status: getStatus(), reload: config.reload }),
  }
}

export const createMagazine = (config: MagazineConfig | undefined, handlers: MagazineHandlers = {}): Magazine =>
  config ? createLimitedMagazine(config, handlers) : createUnlimitedMagazine()
