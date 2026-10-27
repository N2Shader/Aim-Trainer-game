// A Section's look (ADR 0007): its view turned from the rail's direction of
// travel by a yaw (positive: right) and tilted by a pitch (positive: up).
// The yaw also turns the Section's frame, so walls and Targets authored in it
// stay in view; the pitch only tilts the camera.

import { MathUtils, Vector3 } from 'three'
import type { LookAtConfig, SectionConfig } from '../levels/types'

export const ForwardLook: Readonly<LookAtConfig> = { yaw: 0, pitch: 0 }

const UpAxis = new Vector3(0, 1, 0)

export const getSectionLook = (section: Readonly<SectionConfig>): Readonly<LookAtConfig> => section.lookAt ?? ForwardLook

/** Turns a horizontal direction by `yaw` degrees about the up axis, positive to the right, in place. */
export const turnByYaw = (direction: Vector3, yaw: number) => direction.applyAxisAngle(UpAxis, -MathUtils.degToRad(yaw))

/** Tilts a horizontal unit direction up by `pitch` degrees, in place; it stays a unit vector. */
export const tiltByPitch = (direction: Vector3, pitch: number) => {
  const pitchRadians = MathUtils.degToRad(pitch)
  return direction.multiplyScalar(Math.cos(pitchRadians)).setY(Math.sin(pitchRadians))
}

/** Wraps a yaw into -180..180, so turning past behind keeps going. */
export const wrapYaw = (yaw: number) => yaw - 360 * Math.round(yaw / 360)

/** Writes the look of unit `direction` from the horizontal unit `forward` into `out` (the inverse of turn + tilt). */
export const getLookFromDirection = (forward: Readonly<Vector3>, direction: Readonly<Vector3>, out: LookAtConfig) => {
  // Positive yaw turns right, which is a negative turn about the up axis.
  const turnAboutUp = Math.atan2(forward.z * direction.x - forward.x * direction.z, forward.x * direction.x + forward.z * direction.z)
  out.yaw = -MathUtils.radToDeg(turnAboutUp)
  out.pitch = MathUtils.radToDeg(Math.asin(MathUtils.clamp(direction.y, -1, 1)))
  return out
}

/** Writes the look between `from` and `to` at `amount` (0..1) into `out`. */
export const blendLooks = (
  from: Readonly<LookAtConfig>,
  to: Readonly<LookAtConfig>,
  amount: number,
  out: LookAtConfig,
): LookAtConfig => {
  out.yaw = MathUtils.lerp(from.yaw, to.yaw, amount)
  out.pitch = MathUtils.lerp(from.pitch, to.pitch, amount)
  return out
}
