// The game's only weapon (ADR 0004): fully automatic, so holding the trigger
// fires Shots at a fixed rate, as long as its Magazine allows. Advanced by the
// fixed-timestep loop, so the rate never depends on frame rate.

import type { WeaponConfig } from '../levels/types'
import { createMagazine } from './Magazine'
import type { MagazineSnapshot } from './Magazine'

export interface MachineGunMagazineSnapshot extends MagazineSnapshot {
  /** The player tried to fire on this empty or reloading Magazine; true until its Reload ends. */
  isDryFiring: boolean
}

export interface MachineGunHandlers {
  /** The trigger tried to fire on an empty or reloading Magazine: once per pull, never at the fire rate. */
  onDryFire?: () => void
  /** A Reload started; it takes `reloadSeconds`. */
  onReloadStart?: (reloadSeconds: number) => void
  /** The Magazine's snapshot changed by something other than a Shot, which the caller already knows about. */
  onMagazineChange?: () => void
}

export interface MachineGun {
  pullTrigger: () => void
  releaseTrigger: () => void
  /** The player asks for a Reload: ignored with unlimited Shots, on a full Magazine or during one. */
  requestReload: () => void
  /**
   * Advances the Reload and the fire timer one step; returns true when a Shot fires this step.
   * With `isFiringAllowed` false (Travel) the trigger does nothing, not even a Dry fire, but a Reload goes on.
   */
  update: (stepSeconds: number, isFiringAllowed?: boolean) => boolean
  /** Null with unlimited Shots. */
  getMagazineSnapshot: () => MachineGunMagazineSnapshot | null
}

export const createMachineGun = (
  { fireRate, magazine: magazineConfig }: WeaponConfig,
  { onDryFire, onReloadStart, onMagazineChange }: MachineGunHandlers = {},
): MachineGun => {
  const shotInterval = 1 / fireRate
  let isTriggerHeld = false
  let cooldown = 0
  /** A pull not yet seen by `update`, so a tap shorter than a step still fires. */
  let hasPendingPull = false
  /** This pull already Dry fired, so holding the trigger doesn't repeat it. */
  let hasPullDryFired = false
  let isDryFiring = false

  const magazine = createMagazine(magazineConfig, {
    onReloadStart: (reloadSeconds) => {
      onReloadStart?.(reloadSeconds)
      onMagazineChange?.()
    },
    onReloadEnd: () => {
      hasPullDryFired = false
      isDryFiring = false
      onMagazineChange?.()
    },
  })

  const pullTrigger = () => {
    isTriggerHeld = true
    hasPendingPull = true
    hasPullDryFired = false
  }

  const releaseTrigger = () => {
    isTriggerHeld = false
  }

  const dryFireOncePerPull = () => {
    if (hasPullDryFired) return
    hasPullDryFired = true
    isDryFiring = true
    onDryFire?.()
    onMagazineChange?.()
  }

  const update = (stepSeconds: number, isFiringAllowed = true) => {
    magazine.update(stepSeconds)
    const wantsShot = isFiringAllowed && (isTriggerHeld || hasPendingPull)
    hasPendingPull = false
    cooldown -= stepSeconds
    if (!wantsShot || cooldown > 0) {
      // A resting gun is just ready; it never banks Shots for a later burst.
      cooldown = Math.max(cooldown, 0)
      return false
    }
    if (!magazine.canFire()) {
      cooldown = 0
      dryFireOncePerPull()
      return false
    }
    // Carry the leftover so the average rate is exact; a step longer than an
    // interval restarts the cycle instead of banking catch-up Shots.
    cooldown += shotInterval
    if (cooldown < 0) cooldown = shotInterval
    magazine.spendShot()
    return true
  }

  const getMagazineSnapshot = () => {
    const snapshot = magazine.getSnapshot()
    return snapshot && { ...snapshot, isDryFiring }
  }

  return { pullTrigger, releaseTrigger, requestReload: magazine.requestReload, update, getMagazineSnapshot }
}
