// The Machine gun model's animations, on one mixer:
// - `ar15_fire`: restarted by every Shot.
// - `ar15_reload`: a Reload, at ReloadSpeed. Game blocks Shots while it plays (`isReloading`).
// - `ar15_lower_raise`: while the camera travels. Its first half lowers the gun and holds at
//   the midpoint; its second half raises it, started so it ends on arrival. A Reload during
//   the glide blends in over the lowered gun and ends with it up, so the raise is skipped.
// Paused and finished actions hold their pose, so the mixer only advances while one plays.

import { AnimationMixer, LoopOnce } from 'three'
import type { AnimationAction, AnimationClip, Object3D } from 'three'

const FireClipName = 'ar15_fire'
const ReloadClipName = 'ar15_reload'
const LowerRaiseClipName = 'ar15_lower_raise'
/** Playback speed of the reload animation: 2× turns its 5.6 s into ~2.8 s. */
const ReloadSpeed = 2
/** Seconds a Reload or a lowering blends in over the pose before it, so switches don't snap. */
const BlendSeconds = 0.2
/** Where `ar15_lower_raise` holds the lowered gun, as a fraction of its length. */
const LoweredPoint = 0.5

type LowerRaisePhase = 'raised' | 'lowering' | 'lowered' | 'raising'

export interface MachineGunAnimations {
  /** Restarts the fire animation for one Shot. */
  playShot: () => void
  /** Plays the reload animation; ignored while one is already playing. */
  playReload: () => void
  /** True while the reload animation plays; the Machine gun can't fire until it ends. */
  isReloading: () => boolean
  /** Call every step before `update`: seconds until the camera arrives, or null at a Section. */
  followTravel: (travelSecondsLeft: number | null) => void
  update: (stepSeconds: number) => void
  dispose: () => void
}

/** An animation played once and held on its last frame. */
const createOneShotAction = (
  mixer: AnimationMixer,
  root: Object3D,
  clips: readonly AnimationClip[],
  clipName: string,
) => {
  const clip = clips.find(({ name }) => name === clipName)
  if (!clip) {
    console.warn(`Machine gun model has no "${clipName}" animation`)
    return null
  }
  const action = mixer.clipAction(clip, root)
  action.setLoop(LoopOnce, 1)
  action.clampWhenFinished = true
  return action
}

export const createMachineGunAnimations = (root: Object3D, clips: readonly AnimationClip[]): MachineGunAnimations => {
  const mixer = new AnimationMixer(root)
  const fireAction = createOneShotAction(mixer, root, clips, FireClipName)
  const reloadAction = createOneShotAction(mixer, root, clips, ReloadClipName)
  reloadAction?.setEffectiveTimeScale(ReloadSpeed)
  const lowerRaiseAction = createOneShotAction(mixer, root, clips, LowerRaiseClipName)
  const actions = [fireAction, reloadAction, lowerRaiseAction].filter(
    (action): action is AnimationAction => action !== null,
  )
  let lowerRaisePhase: LowerRaisePhase = 'raised'
  let wasTraveling = false

  // Pose the arms on the fire animation's first frame until the first Shot.
  fireAction?.play()
  mixer.update(0)
  if (fireAction) fireAction.paused = true

  /** Starts `next` from its beginning and blends every other action out under it. */
  const blendTo = (next: AnimationAction) => {
    actions.forEach((action) => {
      if (action !== next && action.isScheduled()) action.fadeOut(BlendSeconds)
    })
    next.reset().fadeIn(BlendSeconds).play()
  }

  const isReloading = () => reloadAction?.isRunning() ?? false

  const playShot = () => {
    if (!fireAction) return
    // A finished Reload or raise holds its last frame; stop it so it doesn't blend into the fire pose.
    actions.forEach((action) => {
      if (action !== fireAction) action.stop()
    })
    lowerRaisePhase = 'raised'
    fireAction.reset().play()
  }

  const playReload = () => {
    if (!reloadAction || isReloading()) return
    blendTo(reloadAction)
    // The Reload ends with the gun up, so a glide's raise is no longer needed.
    lowerRaisePhase = 'raised'
  }

  const startLowering = () => {
    if (!lowerRaiseAction || isReloading()) return
    blendTo(lowerRaiseAction)
    lowerRaisePhase = 'lowering'
  }

  /** Plays the rest of the animation (the raise) once it just fits in the glide, so it ends on arrival. */
  const startRaisingInTime = (travelSecondsLeft: number) => {
    if (!lowerRaiseAction) return
    const raiseSecondsLeft = lowerRaiseAction.getClip().duration - lowerRaiseAction.time
    if (travelSecondsLeft > raiseSecondsLeft) return
    lowerRaiseAction.paused = false
    lowerRaisePhase = 'raising'
  }

  const followTravel = (travelSecondsLeft: number | null) => {
    const isTraveling = travelSecondsLeft !== null
    // Lowers once per glide: a Reload that ends mid-glide leaves the gun up.
    if (isTraveling && !wasTraveling) startLowering()
    wasTraveling = isTraveling
    if (lowerRaisePhase === 'lowering' || lowerRaisePhase === 'lowered') startRaisingInTime(travelSecondsLeft ?? 0)
  }

  const holdAtLoweredPoint = () => {
    if (!lowerRaiseAction || lowerRaisePhase !== 'lowering') return
    const loweredSeconds = lowerRaiseAction.getClip().duration * LoweredPoint
    if (lowerRaiseAction.time < loweredSeconds) return
    lowerRaiseAction.time = loweredSeconds
    lowerRaiseAction.paused = true
    lowerRaisePhase = 'lowered'
    // The step may have passed the midpoint; show the exact lowered pose.
    mixer.update(0)
  }

  const update = (stepSeconds: number) => {
    if (!actions.some((action) => action.isRunning())) return
    mixer.update(stepSeconds)
    holdAtLoweredPoint()
    if (lowerRaisePhase === 'raising' && !lowerRaiseAction?.isRunning()) lowerRaisePhase = 'raised'
  }

  const dispose = () => {
    mixer.stopAllAction()
    mixer.uncacheRoot(root)
  }

  return { playShot, playReload, isReloading, followTravel, update, dispose }
}
