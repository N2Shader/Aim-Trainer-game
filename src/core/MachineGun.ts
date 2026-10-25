// The game's only weapon (ADR 0004): fully automatic, so holding the trigger
// fires Shots at a fixed rate. Advanced by the fixed-timestep loop, so the
// rate never depends on frame rate.

import type { WeaponConfig } from '../levels/types'

export interface MachineGun {
  pullTrigger: () => void
  releaseTrigger: () => void
  /** Advances the fire timer one step; returns true when a Shot fires this step. */
  update: (stepSeconds: number) => boolean
}

export const createMachineGun = ({ fireRate }: WeaponConfig): MachineGun => {
  const shotInterval = 1 / fireRate
  let isTriggerHeld = false
  let cooldown = 0
  /** A pull not yet seen by `update`, so a tap shorter than a step still fires. */
  let hasPendingPull = false

  const pullTrigger = () => {
    isTriggerHeld = true
    hasPendingPull = true
  }

  const releaseTrigger = () => {
    isTriggerHeld = false
  }

  const update = (stepSeconds: number) => {
    const wantsShot = isTriggerHeld || hasPendingPull
    hasPendingPull = false
    cooldown -= stepSeconds
    if (!wantsShot || cooldown > 0) {
      // A resting gun is just ready; it never banks Shots for a later burst.
      cooldown = Math.max(cooldown, 0)
      return false
    }
    // Carry the leftover so the average rate is exact; a step longer than an
    // interval restarts the cycle instead of banking catch-up Shots.
    cooldown += shotInterval
    if (cooldown < 0) cooldown = shotInterval
    return true
  }

  return { pullTrigger, releaseTrigger, update }
}
