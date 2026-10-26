// Scrub mode turning: drag on the canvas to turn the view left/right (yaw)
// and tilt it up/down (pitch), to find a Section's look.

/** Degrees of turn per dragged pixel. */
const DegreesPerPixel = 0.25

/** `onTurn` gets the yaw and pitch change in degrees: drag right turns right, drag up looks up. */
export const createScrubLookDrag = (
  canvas: HTMLCanvasElement,
  isActive: () => boolean,
  onTurn: (yawDelta: number, pitchDelta: number) => void,
): (() => void) => {
  let lastX = 0
  let lastY = 0
  let isDragging = false

  const handlePointerDown = (event: PointerEvent) => {
    if (!isActive() || !event.isPrimary || event.button !== 0) return
    isDragging = true
    lastX = event.clientX
    lastY = event.clientY
  }

  const handlePointerMove = (event: PointerEvent) => {
    if (!isDragging || !event.isPrimary) return
    // Released outside the window, or the primary button let go mid-drag.
    if ((event.buttons & 1) === 0 || !isActive()) {
      isDragging = false
      return
    }
    onTurn((event.clientX - lastX) * DegreesPerPixel, (lastY - event.clientY) * DegreesPerPixel)
    lastX = event.clientX
    lastY = event.clientY
  }

  const stopDragging = () => {
    isDragging = false
  }

  canvas.addEventListener('pointerdown', handlePointerDown)
  window.addEventListener('pointermove', handlePointerMove)
  window.addEventListener('pointerup', stopDragging)
  window.addEventListener('pointercancel', stopDragging)

  return () => {
    canvas.removeEventListener('pointerdown', handlePointerDown)
    window.removeEventListener('pointermove', handlePointerMove)
    window.removeEventListener('pointerup', stopDragging)
    window.removeEventListener('pointercancel', stopDragging)
  }
}
