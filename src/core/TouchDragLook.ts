// Touch free look (ADR 0009): a finger dragged on the canvas turns the camera,
// like the mouse does under pointer lock, so Shots always go to the screen
// centre. The Fire button (UI) holds the trigger; a touch on the canvas never fires.
// One finger drags at a time; a second one on the canvas is ignored until it lifts.

import { Euler, MathUtils } from 'three'
import type { PerspectiveCamera } from 'three'

/** Scales the turn: at 1, a drag across the canvas's height turns the view by its vertical field of view. */
const TouchLookSensitivity = 1.5
/** Keeps the camera off straight up/down, like RailCamera's limit. */
const MaxTouchPitch = MathUtils.degToRad(89)

export interface TouchDragLookHandlers {
  /** A finger went down on the canvas (it may start or resume the Round). */
  onPress: () => void
  /** True while a drag may turn the camera (the Round is running). */
  isTurnAllowed: () => boolean
  /** The drag just turned the camera. */
  onTurn: () => void
}

export interface TouchDragLook {
  dispose: () => void
}

export const createTouchDragLook = (
  camera: PerspectiveCamera,
  canvas: HTMLCanvasElement,
  { onPress, isTurnAllowed, onTurn }: TouchDragLookHandlers,
): TouchDragLook => {
  const scratchEuler = new Euler(0, 0, 0, 'YXZ')
  let dragPointerId: number | null = null
  let lastX = 0
  let lastY = 0

  /** Radians per CSS pixel: the vertical field of view over the canvas's height. */
  const getRadiansPerPixel = () =>
    (MathUtils.degToRad(camera.fov) / Math.max(1, canvas.clientHeight)) * TouchLookSensitivity

  /** Dragging right turns the view right and dragging up looks up, as with a mouse. */
  const turnCameraByDrag = (deltaX: number, deltaY: number) => {
    const radiansPerPixel = getRadiansPerPixel()
    scratchEuler.setFromQuaternion(camera.quaternion)
    scratchEuler.y -= deltaX * radiansPerPixel
    scratchEuler.x = MathUtils.clamp(scratchEuler.x - deltaY * radiansPerPixel, -MaxTouchPitch, MaxTouchPitch)
    camera.quaternion.setFromEuler(scratchEuler)
    onTurn()
  }

  const handlePointerDown = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') return
    event.preventDefault()
    onPress()
    if (dragPointerId !== null) return
    dragPointerId = event.pointerId
    lastX = event.clientX
    lastY = event.clientY
    // Keeps the drag when the finger slides over the HUD.
    canvas.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: PointerEvent) => {
    if (event.pointerId !== dragPointerId) return
    const deltaX = event.clientX - lastX
    const deltaY = event.clientY - lastY
    lastX = event.clientX
    lastY = event.clientY
    if (isTurnAllowed() && (deltaX !== 0 || deltaY !== 0)) turnCameraByDrag(deltaX, deltaY)
  }

  const handlePointerEnd = (event: PointerEvent) => {
    if (event.pointerId === dragPointerId) dragPointerId = null
  }

  canvas.addEventListener('pointerdown', handlePointerDown)
  canvas.addEventListener('pointermove', handlePointerMove)
  canvas.addEventListener('pointerup', handlePointerEnd)
  canvas.addEventListener('pointercancel', handlePointerEnd)
  canvas.addEventListener('lostpointercapture', handlePointerEnd)

  const dispose = () => {
    canvas.removeEventListener('pointerdown', handlePointerDown)
    canvas.removeEventListener('pointermove', handlePointerMove)
    canvas.removeEventListener('pointerup', handlePointerEnd)
    canvas.removeEventListener('pointercancel', handlePointerEnd)
    canvas.removeEventListener('lostpointercapture', handlePointerEnd)
  }

  return { dispose }
}
