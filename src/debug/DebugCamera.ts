// #debug view modes:
// - play: the Round runs and the Camera rail moves the camera, as in the game.
// - scrub: the Round is paused; the mouse wheel moves the camera along the rail
//   and dragging turns the view (the look a Section can copy).
// - orbit: the Round is paused; an orbit camera looks at the whole course and
//   draws the gameplay camera's frustum.
// - targets: scrub, with one Target of every type in a row in front of the camera
//   (TargetGallery), to build and check them under the Hallway's lights.

import { CameraHelper, PerspectiveCamera } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createRailCamera } from '../core/RailCamera'
import { ForwardLook, getSectionLook, wrapYaw } from '../core/SectionLook'
import type { GameDebugAccess } from '../core/types'
import type { LookAtConfig } from '../levels/types'
import { createScrubLookDrag } from './ScrubLookDrag'

export type DebugViewMode = 'play' | 'scrub' | 'orbit' | 'targets'

/** Modes where the wheel and drag move the gameplay camera along the rail. */
const isScrubView = (mode: DebugViewMode) => mode === 'scrub' || mode === 'targets'

/** Rail progress per wheel pixel: one mouse-wheel notch (~100 px) moves 5% of the rail. */
const ScrubProgressPerWheelPixel = 0.0005
/** Pixels per wheel line, for browsers that report lines (Firefox). */
const WheelLineHeight = 33
const OrbitFov = 50
const OrbitStartHeight = 55
const OrbitStartDistance = 45
/** Long frames (tab switch) are clamped so a preview glide doesn't jump. */
const MaxFrameSeconds = 0.1
/** Sections closer than this ahead of the scrub position don't count as the next stop. */
const NextStopMargin = 0.001
/** Look limits, as in the Level schema. */
export const MaxLookYaw = 180
export const MaxLookPitch = 60

/** Bound to the panel. `progress` is the scrub position on the rail, 0..1; `look` the scrub view's turn. */
export interface DebugViewParams {
  mode: DebugViewMode
  progress: number
  look: LookAtConfig
}

export interface DebugCamera {
  params: DebugViewParams
  setMode: (mode: DebugViewMode) => void
  setScrubProgress: (progress: number) => void
  /** Turns the scrub view to `look` (clamped to the schema's limits). */
  setScrubLook: (look: Readonly<LookAtConfig>) => void
  /** Glides from the scrub position to the next Section with the live travel speed and easing, turning to its look. */
  previewNextMove: () => void
  /** Re-applies the mode after a world edit (rail points, a Section's `at`). */
  refresh: () => void
  dispose: () => void
}

const clampProgress = (progress: number) => Math.min(1, Math.max(0, progress))
const clampMagnitude = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value))

/** `onParamsChange` runs when the mode, scrub position or scrub look changes from outside the panel. */
export const createDebugCamera = (access: GameDebugAccess, onParamsChange: () => void): DebugCamera => {
  const { canvas, camera, rail, level, scene } = access
  const params: DebugViewParams = { mode: 'play', progress: access.getCameraProgress(), look: { ...access.getCameraLook() } }
  let activeMode: DebugViewMode = 'play'
  /** Moves the gameplay camera while the Round is paused. Replaced on mode change, which cancels a preview. */
  let scrubCamera = createRailCamera(camera, rail, level.travel)
  const orbitCamera = new PerspectiveCamera(OrbitFov, 1, 0.1, 500)
  orbitCamera.position.set(0, OrbitStartHeight, OrbitStartDistance)
  const orbitControls = new OrbitControls(orbitCamera, canvas)
  orbitControls.enableDamping = true
  orbitControls.enabled = false
  const frustumHelper = new CameraHelper(camera)
  frustumHelper.visible = false
  scene.add(frustumHelper)
  let frameId = 0
  let lastFrameTime = performance.now()

  const applyMode = () => {
    const isOrbit = activeMode === 'orbit'
    orbitControls.enabled = isOrbit
    frustumHelper.visible = isOrbit
    access.setRenderCamera(isOrbit ? orbitCamera : null)
    access.setPaused(activeMode !== 'play')
    if (isScrubView(activeMode)) scrubCamera.placeAt(params.progress, params.look)
    // Puts the gameplay camera back where the Round has it.
    if (activeMode === 'play') access.refreshWorld()
  }

  const setMode = (mode: DebugViewMode) => {
    // The panel writes `params.mode` before calling this, so `activeMode` is the one to compare.
    params.mode = mode
    if (mode === activeMode) return
    if (activeMode === 'play') {
      params.progress = access.getCameraProgress()
      Object.assign(params.look, access.getCameraLook())
    }
    activeMode = mode
    scrubCamera = createRailCamera(camera, rail, level.travel)
    applyMode()
    onParamsChange()
  }

  const setScrubProgress = (progress: number) => {
    if (scrubCamera.isTraveling()) return
    params.progress = clampProgress(progress)
    if (isScrubView(activeMode)) scrubCamera.placeAt(params.progress, params.look)
  }

  const setScrubLook = (look: Readonly<LookAtConfig>) => {
    if (scrubCamera.isTraveling()) return
    params.look.yaw = clampMagnitude(wrapYaw(look.yaw), MaxLookYaw)
    params.look.pitch = clampMagnitude(look.pitch, MaxLookPitch)
    if (isScrubView(activeMode)) scrubCamera.placeAt(params.progress, params.look)
  }

  const turnScrubLook = (yawDelta: number, pitchDelta: number) => {
    setScrubLook({ yaw: params.look.yaw + yawDelta, pitch: params.look.pitch + pitchDelta })
    onParamsChange()
  }

  const handleWheel = (event: WheelEvent) => {
    if (!isScrubView(activeMode)) return
    event.preventDefault()
    const wheelPixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * WheelLineHeight : event.deltaY
    setScrubProgress(params.progress + wheelPixels * ScrubProgressPerWheelPixel)
    onParamsChange()
  }

  /** The next Section's stop and look ahead of `progress`; past the last one, the rail end looking forward. */
  const findNextStop = (progress: number) => {
    // Sorted because a debug edit of `at` can put Sections out of rail order.
    const nextSection = level.sections
      .filter(({ at }) => at > progress + NextStopMargin)
      .sort((first, second) => first.at - second.at)[0]
    return nextSection ? { at: nextSection.at, look: getSectionLook(nextSection) } : { at: 1, look: ForwardLook }
  }

  const previewNextMove = () => {
    if (!isScrubView(activeMode)) setMode('scrub')
    if (scrubCamera.isTraveling()) return
    scrubCamera.placeAt(params.progress, params.look)
    const nextStop = findNextStop(params.progress)
    scrubCamera.travelTo(nextStop.at, nextStop.look, () => {})
  }

  const syncOrbitAspect = () => {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight)
    if (orbitCamera.aspect === aspect) return
    orbitCamera.aspect = aspect
    orbitCamera.updateProjectionMatrix()
  }

  const runFrame = (time: number) => {
    const frameSeconds = Math.min((time - lastFrameTime) / 1000, MaxFrameSeconds)
    lastFrameTime = time
    if (activeMode === 'orbit') {
      syncOrbitAspect()
      orbitControls.update()
      frustumHelper.update()
    }
    if (scrubCamera.isTraveling()) {
      scrubCamera.update(frameSeconds)
      params.progress = scrubCamera.getProgress()
      Object.assign(params.look, scrubCamera.getLook())
      onParamsChange()
    }
    frameId = requestAnimationFrame(runFrame)
  }

  const refresh = () => {
    if (!scrubCamera.isTraveling()) applyMode()
  }

  const dispose = () => {
    cancelAnimationFrame(frameId)
    canvas.removeEventListener('wheel', handleWheel)
    disposeLookDrag()
    orbitControls.dispose()
    scene.remove(frustumHelper)
    frustumHelper.dispose()
    access.setRenderCamera(null)
    access.setPaused(false)
  }

  canvas.addEventListener('wheel', handleWheel, { passive: false })
  const disposeLookDrag = createScrubLookDrag(canvas, () => isScrubView(activeMode) && !scrubCamera.isTraveling(), turnScrubLook)
  frameId = requestAnimationFrame(runFrame)

  return { params, setMode, setScrubProgress, setScrubLook, previewNextMove, refresh, dispose }
}
