// Moves a camera along the Camera rail, always looking forward along it. It
// holds still at a Section and glides to the next one with the Level's travel
// speed and easing, read when each glide starts (ADR 0006).

import { Vector3 } from 'three'
import type { Camera } from 'three'
import type { TravelConfig } from '../levels/types'
import { Easings } from './Easing'
import type { Rail } from './Rail'

export interface RailCamera {
  /** Rail progress (0..1) the camera is at. */
  getProgress: () => number
  /** Puts the camera at `progress` now. */
  placeAt: (progress: number) => void
  /** Starts a glide to `progress`; `onArrive` runs from `update` when it gets there. */
  travelTo: (progress: number, onArrive: () => void) => void
  isTraveling: () => boolean
  update: (stepSeconds: number) => void
}

export const createRailCamera = (camera: Camera, rail: Rail, travel: Readonly<TravelConfig>): RailCamera => {
  const railPoint = new Vector3()
  const lookPoint = new Vector3()
  let progress = 0
  let fromProgress = 0
  let toProgress = 0
  let travelElapsed = 0
  let travelDuration = 0
  let onTravelArrive: (() => void) | null = null

  const placeAt = (nextProgress: number) => {
    progress = nextProgress
    rail.getPointAt(progress, railPoint)
    rail.getForwardAt(progress, lookPoint).add(railPoint)
    camera.position.copy(railPoint)
    camera.lookAt(lookPoint)
  }

  const travelTo = (destination: number, onArrive: () => void) => {
    fromProgress = progress
    toProgress = destination
    travelElapsed = 0
    travelDuration = (Math.abs(destination - progress) * rail.getLength()) / travel.speed
    onTravelArrive = onArrive
  }

  const update = (stepSeconds: number) => {
    if (!onTravelArrive) return
    travelElapsed += stepSeconds
    const travelProgress = travelDuration > 0 ? Math.min(1, travelElapsed / travelDuration) : 1
    placeAt(fromProgress + (toProgress - fromProgress) * Easings[travel.easing](travelProgress))
    if (travelProgress < 1) return
    const arrive = onTravelArrive
    onTravelArrive = null
    arrive()
  }

  return { getProgress: () => progress, placeAt, travelTo, isTraveling: () => onTravelArrive !== null, update }
}
