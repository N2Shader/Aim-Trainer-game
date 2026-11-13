import type { MachineGunMagazineSnapshot } from '../core/MachineGun'

export const formatAccuracy = (accuracy: number): string => `${Math.round(accuracy * 100)}%`

/** A 0..1 volume as a percentage, e.g. `80%`. */
export const formatVolume = (volume: number): string => `${Math.round(volume * 100)}%`

/** Shots left and, when it can't fire, why, e.g. `0/30 Reloading`. */
export const formatMagazine = ({ shotsLeft, size, status }: MachineGunMagazineSnapshot): string => {
  const shotsText = `${shotsLeft}/${size}`
  if (status === 'empty') return `${shotsText} Empty`
  return status === 'reloading' ? `${shotsText} Reloading` : shotsText
}

/** Timer seconds with one decimal, e.g. `12.4s`. */
export const formatTimeLeft = (seconds: number): string => `${seconds.toFixed(1)}s`
