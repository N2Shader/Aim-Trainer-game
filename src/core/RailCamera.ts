// Moves a camera along the Camera rail, looking along it turned by the current
// Section's look (ADR 0007). It holds still at a Section and glides to the
// next one with the Level's travel speed and easing, read when each glide
// starts (ADR 0006); the look blends to the next Section's with the same easing.

import { Vector3 } from 'three'
import type { Camera } from 'three'
import type { LookAtConfig, TravelConfig } from '../levels/types'
import { Easings } from './Easing'
import type { Rail } from './Rail'
import { blendLooks, ForwardLook, tiltByPitch, turnByYaw } from './SectionLook'

export interface RailCamera {
  /** Rail progress (0..1) the camera is at. */
  getProgress: () => number
  /** The look the camera has now. */
  getLook: () => Readonly<LookAtConfig>
  /** Puts the camera at `progress` now, with `look` (default: the look it has). */
  placeAt: (progress: number, look?: Readonly<LookAtConfig>) => void
  /** Starts a glide to `progress`, ending with `look`; `onArrive` runs from `update` when it gets there. */
  travelTo: (progress: number, look: Readonly<LookAtConfig>, onArrive: () => void) => void
  isTraveling: () => boolean
  update: (stepSeconds: number) => void
}

export const createRailCamera = (camera: Camera, rail: Rail, travel: Readonly<TravelConfig>): RailCamera => {
  const railPoint = new Vector3()
  const lookDirection = new Vector3()
  const look: LookAtConfig = { ...ForwardLook }
  const fromLook: LookAtConfig = { ...ForwardLook }
  const toLook: LookAtConfig = { ...ForwardLook }
  let progress = 0
  let fromProgress = 0
  let toProgress = 0
  let travelElapsed = 0
  let travelDuration = 0
  let onTravelArrive: (() => void) | null = null

  const placeAt = (nextProgress: number, nextLook: Readonly<LookAtConfig> = look) => {
    progress = nextProgress
    Object.assign(look, nextLook)
    rail.getPointAt(progress, railPoint)
    turnByYaw(rail.getForwardAt(progress, lookDirection), look.yaw)
    tiltByPitch(lookDirection, look.pitch)
    camera.position.copy(railPoint)
    camera.lookAt(lookDirection.add(railPoint))
  }

  const travelTo = (destination: number, destinationLook: Readonly<LookAtConfig>, onArrive: () => void) => {
    fromProgress = progress
    toProgress = destination
    Object.assign(fromLook, look)
    Object.assign(toLook, destinationLook)
    travelElapsed = 0
    travelDuration = (Math.abs(destination - progress) * rail.getLength()) / travel.speed
    onTravelArrive = onArrive
  }

  const update = (stepSeconds: number) => {
    if (!onTravelArrive) return
    travelElapsed += stepSeconds
    const travelProgress = travelDuration > 0 ? Math.min(1, travelElapsed / travelDuration) : 1
    const easedProgress = Easings[travel.easing](travelProgress)
    placeAt(fromProgress + (toProgress - fromProgress) * easedProgress, blendLooks(fromLook, toLook, easedProgress, look))
    if (travelProgress < 1) return
    const arrive = onTravelArrive
    onTravelArrive = null
    arrive()
  }

  return {
    getProgress: () => progress,
    getLook: () => look,
    placeAt,
    travelTo,
    isTraveling: () => onTravelArrive !== null,
    update,
  }
}
