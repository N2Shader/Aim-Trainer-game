// #debug view modes:
// - play: the Round runs and the Camera rail moves the camera, as in the game.
// - scrub: the Round is paused; the mouse wheel moves the camera along the rail.
// - orbit: the Round is paused; an orbit camera looks at the whole course and
//   draws the gameplay camera's frustum.

import { CameraHelper, PerspectiveCamera } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createRailCamera } from '../core/RailCamera'
import type { GameDebugAccess } from '../core/types'

export type DebugViewMode = 'play' | 'scrub' | 'orbit'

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

/** Bound to the panel. `progress` is the scrub position on the rail, 0..1. */
export interface DebugViewParams {
  mode: DebugViewMode
  progress: number
}

export interface DebugCamera {
  params: DebugViewParams
  setMode: (mode: DebugViewMode) => void
  setScrubProgress: (progress: number) => void
  /** Glides from the scrub position to the next Section with the live travel speed and easing. */
  previewNextMove: () => void
  /** Re-applies the mode after a world edit (rail points, a Section's `at`). */
  refresh: () => void
  dispose: () => void
}

const clampProgress = (progress: number) => Math.min(1, Math.max(0, progress))

/** `onParamsChange` runs when the mode or scrub position changes from outside the panel. */
export const createDebugCamera = (access: GameDebugAccess, onParamsChange: () => void): DebugCamera => {
  const { canvas, camera, rail, level, scene } = access
  const params: DebugViewParams = { mode: 'play', progress: access.getCameraProgress() }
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
    if (activeMode === 'scrub') scrubCamera.placeAt(params.progress)
    // Puts the gameplay camera back where the Round has it.
    if (activeMode === 'play') access.refreshWorld()
  }

  const setMode = (mode: DebugViewMode) => {
    // The panel writes `params.mode` before calling this, so `activeMode` is the one to compare.
    params.mode = mode
    if (mode === activeMode) return
    if (activeMode === 'play') params.progress = access.getCameraProgress()
    activeMode = mode
    scrubCamera = createRailCamera(camera, rail, level.travel)
    applyMode()
    onParamsChange()
  }

  const setScrubProgress = (progress: number) => {
    if (scrubCamera.isTraveling()) return
    params.progress = clampProgress(progress)
    if (activeMode === 'scrub') scrubCamera.placeAt(params.progress)
  }

  const handleWheel = (event: WheelEvent) => {
    if (activeMode !== 'scrub') return
    event.preventDefault()
    const wheelPixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * WheelLineHeight : event.deltaY
    setScrubProgress(params.progress + wheelPixels * ScrubProgressPerWheelPixel)
    onParamsChange()
  }

  const findNextStop = (progress: number) =>
    Math.min(1, ...level.sections.map(({ at }) => at).filter((at) => at > progress + NextStopMargin))

  const previewNextMove = () => {
    setMode('scrub')
    if (scrubCamera.isTraveling()) return
    scrubCamera.placeAt(params.progress)
    scrubCamera.travelTo(findNextStop(params.progress), () => {})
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
    orbitControls.dispose()
    scene.remove(frustumHelper)
    frustumHelper.dispose()
    access.setRenderCamera(null)
    access.setPaused(false)
  }

  canvas.addEventListener('wheel', handleWheel, { passive: false })
  frameId = requestAnimationFrame(runFrame)

  return { params, setMode, setScrubProgress, previewNextMove, refresh, dispose }
}
