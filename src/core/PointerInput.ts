// Unified mouse + touch + pen input via Pointer Events. Holding the primary
// pointer down holds the Machine gun's trigger; aim keeps following it.

/** `PointerEvent.buttons` bit for the primary button (left mouse, finger, pen tip). */
const PrimaryButtonMask = 1

export interface PointerInputHandlers {
  /** Pointer moved; CSS pixels relative to the canvas. */
  onAim: (x: number, y: number) => void
  /** Primary pointer went down: start firing. */
  onTriggerPull: () => void
  /** Pointer lost (up, cancel, left the canvas, tab hidden): stop firing. */
  onTriggerRelease: () => void
}

/** Normalized device coordinates (-1..1, y up). */
export interface AimNdc {
  x: number
  y: number
}

export interface PointerInput {
  /** Latest aim in NDC; one reused object, updated in place. */
  aimNdc: Readonly<AimNdc>
  /** SPIKE(01): aims at CSS pixels relative to the canvas, for the touch spike's drag pad. */
  setAimFromCanvasPixels: (x: number, y: number) => void
  dispose: () => void
}

export const createPointerInput = (
  canvas: HTMLCanvasElement,
  { onAim, onTriggerPull, onTriggerRelease }: PointerInputHandlers,
): PointerInput => {
  const aimNdc: AimNdc = { x: 0, y: 0 }
  let firingPointerId: number | null = null

  const setAimInRect = (x: number, y: number, rect: DOMRect) => {
    aimNdc.x = (x / rect.width) * 2 - 1
    aimNdc.y = -(y / rect.height) * 2 + 1
    onAim(x, y)
  }

  const setAimFromCanvasPixels = (x: number, y: number) => setAimInRect(x, y, canvas.getBoundingClientRect())

  const updateAim = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect()
    setAimInRect(event.clientX - rect.left, event.clientY - rect.top, rect)
  }

  const releaseTrigger = () => {
    if (firingPointerId === null) return
    firingPointerId = null
    onTriggerRelease()
  }

  const handlePointerMove = (event: PointerEvent) => {
    // While firing, only the firing pointer aims, so a second finger can't drag the burst.
    if (firingPointerId !== null && event.pointerId !== firingPointerId) return
    updateAim(event)
    // With another mouse button still down, releasing the primary sends a move, not a pointerup.
    if (firingPointerId !== null && (event.buttons & PrimaryButtonMask) === 0) releaseTrigger()
  }

  const handlePointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()
    updateAim(event)
    firingPointerId = event.pointerId
    onTriggerPull()
  }

  const handlePointerLost = (event: PointerEvent) => {
    if (event.pointerId === firingPointerId) releaseTrigger()
  }

  const handleVisibilityChange = () => {
    if (document.hidden) releaseTrigger()
  }

  const preventContextMenu = (event: Event) => event.preventDefault()

  canvas.addEventListener('pointermove', handlePointerMove)
  canvas.addEventListener('pointerdown', handlePointerDown)
  canvas.addEventListener('pointerup', handlePointerLost)
  canvas.addEventListener('pointercancel', handlePointerLost)
  canvas.addEventListener('pointerleave', handlePointerLost)
  canvas.addEventListener('contextmenu', preventContextMenu)
  document.addEventListener('visibilitychange', handleVisibilityChange)
  window.addEventListener('blur', releaseTrigger)

  const dispose = () => {
    canvas.removeEventListener('pointermove', handlePointerMove)
    canvas.removeEventListener('pointerdown', handlePointerDown)
    canvas.removeEventListener('pointerup', handlePointerLost)
    canvas.removeEventListener('pointercancel', handlePointerLost)
    canvas.removeEventListener('pointerleave', handlePointerLost)
    canvas.removeEventListener('contextmenu', preventContextMenu)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    window.removeEventListener('blur', releaseTrigger)
  }

  return { aimNdc, setAimFromCanvasPixels, dispose }
}
