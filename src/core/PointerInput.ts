// Unified mouse + touch + pen input via Pointer Events.

export interface PointerInputHandlers {
  /** Pointer moved; CSS pixels relative to the canvas. */
  onAim: (x: number, y: number) => void
  /** Primary press; normalized device coordinates (-1..1, y up). */
  onFire: (ndcX: number, ndcY: number) => void
}

export interface PointerInput {
  dispose: () => void
}

export const createPointerInput = (
  canvas: HTMLCanvasElement,
  { onAim, onFire }: PointerInputHandlers,
): PointerInput => {
  const getCanvasPoint = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top, rect }
  }

  const handlePointerMove = (event: PointerEvent) => {
    const { x, y } = getCanvasPoint(event)
    onAim(x, y)
  }

  const handlePointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()
    const { x, y, rect } = getCanvasPoint(event)
    onAim(x, y)
    onFire((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1)
  }

  const preventContextMenu = (event: Event) => event.preventDefault()

  canvas.addEventListener('pointermove', handlePointerMove)
  canvas.addEventListener('pointerdown', handlePointerDown)
  canvas.addEventListener('contextmenu', preventContextMenu)

  const dispose = () => {
    canvas.removeEventListener('pointermove', handlePointerMove)
    canvas.removeEventListener('pointerdown', handlePointerDown)
    canvas.removeEventListener('contextmenu', preventContextMenu)
  }

  return { dispose }
}
