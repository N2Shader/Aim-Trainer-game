// Moving Targets: once emerged, they fly between random points of their
// type's flight area (in the Section's frame), at a random speed per leg.
// Reuses each Target's vectors: no allocations per step.

import type { MovingTargetTypeConfig } from '../levels/types'
import type { Target } from './TargetPool'

const getRandomBetween = (min: number, max: number, random: () => number) => min + (max - min) * random()

/** Picks the next leg: a random point of the flight area and a random speed. */
export const startFlightLeg = (target: Target, { speed, flightArea }: MovingTargetTypeConfig, random: () => number) => {
  const { width, minHeight, maxHeight, distance } = flightArea
  target.flightDestination.set(
    getRandomBetween(-width / 2, width / 2, random),
    getRandomBetween(minHeight, maxHeight, random),
    -distance,
  )
  target.flightSpeed = getRandomBetween(speed.min, speed.max, random)
}

/** Moves the Target along its leg; starts a new leg when it arrives. */
export const updateFlight = (
  target: Target,
  type: MovingTargetTypeConfig,
  random: () => number,
  stepSeconds: number,
) => {
  if (!target.isFlying) {
    target.isFlying = true
    startFlightLeg(target, type, random)
  }
  const { position } = target.mesh
  const remaining = position.distanceTo(target.flightDestination)
  const stepDistance = target.flightSpeed * stepSeconds
  if (stepDistance < remaining) {
    position.lerp(target.flightDestination, stepDistance / remaining)
    return
  }
  position.copy(target.flightDestination)
  startFlightLeg(target, type, random)
}
