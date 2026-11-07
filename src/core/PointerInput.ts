// Unified mouse + touch + pen input via Pointer Events. Holding the primary
// pointer down holds the Machine gun's trigger; aim keeps following it, or
// stays at the screen centre while the mouse is pointer-locked (ADR 0008).
// The right mouse button asks for a Reload.

/** `PointerEvent.buttons` bit for the primary button (left mouse, finger, pen tip). */
const PrimaryButtonMask = 1
/** `PointerEvent.button` and `buttons` bit for the right mouse button. */
const SecondaryButton = 2
const SecondaryButtonMask = 2

/**
 * The right mouse button went down. With another button already held, Pointer Events
 * report it as a `pointermove` whose `button` is the one that changed, not a `pointerdown`.
 */
const isSecondaryButtonPress = (event: PointerEvent) =>
  event.pointerType === 'mouse' && event.button === SecondaryButton && (event.buttons & SecondaryButtonMask) !== 0

export interface PointerInputHandlers {
  /** Pointer moved; CSS pixels relative to the canvas. */
  onAim: (x: number, y: number) => void
  /** Primary pointer went down: start firing. `pointerType` is 'mouse', 'touch' or 'pen'. */
  onTriggerPull: (pointerType: string) => void
  /** Pointer lost (up, cancel, left the canvas, tab hidden): stop firing. */
  onTriggerRelease: () => void
  /** Right mouse button went down: ask for a Reload. */
  onReloadPress: () => void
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
  /** Centred: aim at the screen centre and ignore pointer positions (pointer lock). */
  setAimCentered: (isCentered: boolean) => void
  dispose: () => void
}

export const createPointerInput = (
  canvas: HTMLCanvasElement,
  { onAim, onTriggerPull, onTriggerRelease, onReloadPress }: PointerInputHandlers,
): PointerInput => {
  const aimNdc: AimNdc = { x: 0, y: 0 }
  let firingPointerId: number | null = null
  let isAimCentered = false

  const setAimInRect = (x: number, y: number, rect: DOMRect) => {
    aimNdc.x = (x / rect.width) * 2 - 1
    aimNdc.y = -(y / rect.height) * 2 + 1
    onAim(x, y)
  }

  const setAimFromCanvasPixels = (x: number, y: number) => setAimInRect(x, y, canvas.getBoundingClientRect())

  const updateAim = (event: PointerEvent) => {
    // A locked pointer's position is frozen; the camera turns instead.
    if (isAimCentered) return
    const rect = canvas.getBoundingClientRect()
    setAimInRect(event.clientX - rect.left, event.clientY - rect.top, rect)
  }

  const releaseTrigger = () => {
    if (firingPointerId === null) return
    firingPointerId = null
    onTriggerRelease()
  }

  const handlePointerMove = (event: PointerEvent) => {
    if (isSecondaryButtonPress(event)) onReloadPress()
    // While firing, only the firing pointer aims, so a second finger can't drag the burst.
    if (firingPointerId !== null && event.pointerId !== firingPointerId) return
    updateAim(event)
    // With another mouse button still down, releasing the primary sends a move, not a pointerup.
    if (firingPointerId !== null && (event.buttons & PrimaryButtonMask) === 0) releaseTrigger()
  }

  const handlePointerDown = (event: PointerEvent) => {
    if (isSecondaryButtonPress(event)) {
      onReloadPress()
      return
    }
    // Not `isPrimary`: a thumb on the HUD's Reload button is the primary touch, and a finger on the canvas must still fire.
    const isAnotherPointerFiring = firingPointerId !== null && firingPointerId !== event.pointerId
    if (isAnotherPointerFiring || event.button !== 0) return
    event.preventDefault()
    updateAim(event)
    firingPointerId = event.pointerId
    onTriggerPull(event.pointerType)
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

  const setAimCentered = (isCentered: boolean) => {
    isAimCentered = isCentered
    if (!isCentered) return
    aimNdc.x = 0
    aimNdc.y = 0
  }

  return { aimNdc, setAimFromCanvasPixels, setAimCentered, dispose }
}
