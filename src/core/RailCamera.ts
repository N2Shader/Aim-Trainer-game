// Moves a camera along the Camera rail, looking along it turned by the current
// Section's look (ADR 0007). It holds still at a Section and glides to the
// next one with the Level's travel speed and easing, read when each glide
// starts (ADR 0006). During a glide the rail's look turns to forward, follows
// the rail, and turns to the next Section's look just before arriving (ADR 0007);
// each turn runs at MaxLookTurnSpeed with the travel easing, and a short glide
// (or none, when two Sections share a stop) lasts long enough for both turns.
// With the mouse, the player turns the camera freely, during a glide too
// (ADR 0008): the camera looks along the rail's look plus the player's offset.
// The offset the player had when the glide started fades out quickly (the
// snap back), while each turn made during the glide stays. The player can't
// turn further than MaxPlayerYaw to either side of the rail's look.

import { MathUtils, Vector3 } from 'three'
import type { Camera } from 'three'
import type { LookAtConfig, TravelConfig } from '../levels/types'
import { Easings } from './Easing'
import type { Rail } from './Rail'
import { blendLooks, ForwardLook, getLookFromDirection, tiltByPitch, turnByYaw, wrapYaw } from './SectionLook'

/** How long the player's offset from the Section's look takes to fade out when a glide starts. */
const RecenterSeconds = 0.3
const RecenterEasing = Easings.easeOutCubic
/** Keeps the camera off straight up/down, where its yaw can't be read back. */
const MaxCameraPitch = 89
/** How far the player can turn left or right of the rail's look, in degrees. */
const MaxPlayerYaw = 60
/** How fast the rail's look turns during a glide, in degrees per second (average over the eased turn). */
const MaxLookTurnSpeed = 200

export interface RailCamera {
  /** Rail progress (0..1) the camera is at. */
  getProgress: () => number
  /** The rail's look now: the Section's at a stop, blending during a glide. The player's turns aren't in it. */
  getLook: () => Readonly<LookAtConfig>
  /** Puts the camera at `progress` now, with `look` (default: the rail's look), dropping the player's turns. */
  placeAt: (progress: number, look?: Readonly<LookAtConfig>) => void
  /** Starts a glide to `progress`, ending with `look`; `onArrive` runs from `update` when it gets there. */
  travelTo: (progress: number, look: Readonly<LookAtConfig>, onArrive: () => void) => void
  isTraveling: () => boolean
  /** Seconds until the current glide arrives; null when not traveling. */
  getTravelSecondsLeft: () => number | null
  /** Call after the mouse turns the camera: pulls it back within MaxPlayerYaw of the rail's look. */
  limitPlayerTurn: () => void
  update: (stepSeconds: number) => void
}

/** Time the look needs to blend from `from` to `to` at MaxLookTurnSpeed; `blendLooks` turns the yaw without wrapping. */
const getLookTurnSeconds = (from: Readonly<LookAtConfig>, to: Readonly<LookAtConfig>) =>
  Math.max(Math.abs(to.yaw - from.yaw), Math.abs(to.pitch - from.pitch)) / MaxLookTurnSpeed

/** Writes `first - second` into `out`, the yaw the short way round. */
const subtractLooks = (first: Readonly<LookAtConfig>, second: Readonly<LookAtConfig>, out: LookAtConfig) => {
  out.yaw = wrapYaw(first.yaw - second.yaw)
  out.pitch = first.pitch - second.pitch
  return out
}

export const createRailCamera = (camera: Camera, rail: Rail, travel: Readonly<TravelConfig>): RailCamera => {
  const railPoint = new Vector3()
  const lookDirection = new Vector3()
  const railForward = new Vector3()
  /** The rail's look, without the player's turns. */
  const look: LookAtConfig = { ...ForwardLook }
  const fromLook: LookAtConfig = { ...ForwardLook }
  const toLook: LookAtConfig = { ...ForwardLook }
  /** Where the camera really looks: the rail's look plus the player's offset. */
  const cameraLook: LookAtConfig = { ...ForwardLook }
  /** The player's offset when the glide started; it fades out over RecenterSeconds. */
  const startOffset: LookAtConfig = { ...ForwardLook }
  /** The player's turns during the glide; they stay. */
  const travelOffset: LookAtConfig = { ...ForwardLook }
  const mouseTurn: LookAtConfig = { ...ForwardLook }
  const nextCameraLook: LookAtConfig = { ...ForwardLook }
  /** Where the mouse turned the camera, limited by `limitPlayerTurn`. */
  const mouseLook: LookAtConfig = { ...ForwardLook }
  let progress = 0
  let fromProgress = 0
  let toProgress = 0
  let travelElapsed = 0
  let travelDuration = 0
  /** How long a glide's look takes to turn from the leaving Section's to forward, and from forward to the next one's. */
  let turnOutSeconds = 0
  let turnInSeconds = 0
  let onTravelArrive: (() => void) | null = null

  /** Turns the camera, where it stands at `progress`, to `cameraLookNow`. */
  const aimCamera = (cameraLookNow: Readonly<LookAtConfig>) => {
    turnByYaw(rail.getForwardAt(progress, lookDirection), cameraLookNow.yaw)
    tiltByPitch(lookDirection, cameraLookNow.pitch)
    camera.lookAt(lookDirection.add(camera.position))
  }

  const placeCamera = (cameraProgress: number, nextCameraLook: Readonly<LookAtConfig>) => {
    progress = cameraProgress
    cameraLook.yaw = wrapYaw(nextCameraLook.yaw)
    cameraLook.pitch = MathUtils.clamp(nextCameraLook.pitch, -MaxCameraPitch, MaxCameraPitch)
    camera.position.copy(rail.getPointAt(progress, railPoint))
    aimCamera(cameraLook)
  }

  const placeAt = (nextProgress: number, nextLook: Readonly<LookAtConfig> = look) => {
    Object.assign(look, nextLook)
    placeCamera(nextProgress, look)
  }

  /** Writes where the camera really looks now, which the mouse may have turned, into `out`. */
  const readCameraLook = (out: LookAtConfig) =>
    getLookFromDirection(rail.getForwardAt(progress, railForward), camera.getWorldDirection(lookDirection), out)

  // Only aims the camera: `cameraLook` stays where the last step placed it, so a glide still reads the mouse's turn.
  const limitPlayerTurn = () => {
    readCameraLook(mouseLook)
    const yawOffset = wrapYaw(mouseLook.yaw - look.yaw)
    if (Math.abs(yawOffset) <= MaxPlayerYaw) return
    mouseLook.yaw = look.yaw + Math.sign(yawOffset) * MaxPlayerYaw
    mouseLook.pitch = MathUtils.clamp(mouseLook.pitch, -MaxCameraPitch, MaxCameraPitch)
    aimCamera(mouseLook)
  }

  const getGlideSeconds = (destination: number) => (Math.abs(destination - progress) * rail.getLength()) / travel.speed

  const travelTo = (destination: number, destinationLook: Readonly<LookAtConfig>, onArrive: () => void) => {
    subtractLooks(readCameraLook(cameraLook), look, startOffset)
    Object.assign(travelOffset, ForwardLook)
    fromProgress = progress
    toProgress = destination
    Object.assign(fromLook, look)
    Object.assign(toLook, destinationLook)
    travelElapsed = 0
    turnOutSeconds = getLookTurnSeconds(fromLook, ForwardLook)
    turnInSeconds = getLookTurnSeconds(ForwardLook, toLook)
    travelDuration = Math.max(getGlideSeconds(destination), turnOutSeconds + turnInSeconds)
    onTravelArrive = onArrive
  }

  /** Writes the rail's look during a glide: turns from the leaving look to forward, follows the rail, then turns to the arriving look. */
  const blendTravelLook = (out: LookAtConfig) => {
    const easing = Easings[travel.easing]
    const turnInStart = travelDuration - turnInSeconds
    if (travelElapsed < turnOutSeconds) return blendLooks(fromLook, ForwardLook, easing(travelElapsed / turnOutSeconds), out)
    if (travelElapsed <= turnInStart || turnInSeconds === 0) return Object.assign(out, ForwardLook)
    return blendLooks(ForwardLook, toLook, easing(Math.min(1, (travelElapsed - turnInStart) / turnInSeconds)), out)
  }

  /** Keeps what the mouse turned since the last step, then places the camera on the rail's look plus the offsets. */
  const placeTravelCamera = (travelProgress: number) => {
    const easedProgress = Easings[travel.easing](travelProgress)
    // Read at the progress the camera was placed at, so only the mouse's turn shows.
    subtractLooks(readCameraLook(mouseTurn), cameraLook, mouseTurn)
    travelOffset.yaw += mouseTurn.yaw
    travelOffset.pitch += mouseTurn.pitch
    blendTravelLook(look)
    const startOffsetLeft = 1 - RecenterEasing(Math.min(1, travelElapsed / RecenterSeconds))
    const yawOffset = startOffset.yaw * startOffsetLeft + travelOffset.yaw
    const limitedYawOffset = MathUtils.clamp(yawOffset, -MaxPlayerYaw, MaxPlayerYaw)
    nextCameraLook.yaw = look.yaw + limitedYawOffset
    // As the start offset fades, the turns made during the glide may pass the limit: drop the excess.
    travelOffset.yaw -= yawOffset - limitedYawOffset
    const pitch = look.pitch + startOffset.pitch * startOffsetLeft + travelOffset.pitch
    nextCameraLook.pitch = MathUtils.clamp(pitch, -MaxCameraPitch, MaxCameraPitch)
    // Pushing past straight up/down doesn't build up, so looking back responds at once.
    travelOffset.pitch -= pitch - nextCameraLook.pitch
    placeCamera(fromProgress + (toProgress - fromProgress) * easedProgress, nextCameraLook)
  }

  const update = (stepSeconds: number) => {
    if (!onTravelArrive) return
    travelElapsed += stepSeconds
    const travelProgress = travelDuration > 0 ? Math.min(1, travelElapsed / travelDuration) : 1
    placeTravelCamera(travelProgress)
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
    getTravelSecondsLeft: () => (onTravelArrive ? Math.max(0, travelDuration - travelElapsed) : null),
    limitPlayerTurn,
    update,
  }
}
