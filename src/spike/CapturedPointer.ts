// SPIKE(01): one held pointer per element. The first pointer down owns the element
// (pointer capture) until it goes up, is cancelled or loses capture.

interface CapturedPointerHandlers {
  onPress: (event: PointerEvent) => void
  onDrag?: (event: PointerEvent) => void
  onRelease: () => void
}

export const createCapturedPointer = ({ onPress, onDrag, onRelease }: CapturedPointerHandlers) => {
  let heldPointerId: number | null = null

  const handlePointerDown = (event: PointerEvent) => {
    if (heldPointerId !== null) return
    event.preventDefault()
    heldPointerId = event.pointerId
    if (event.currentTarget instanceof Element) event.currentTarget.setPointerCapture(event.pointerId)
    onPress(event)
  }

  const handlePointerMove = (event: PointerEvent) => {
    if (event.pointerId === heldPointerId) onDrag?.(event)
  }

  const releaseHeldPointer = () => {
    if (heldPointerId === null) return
    heldPointerId = null
    onRelease()
  }

  /** pointerup, pointercancel and lostpointercapture all end the hold. */
  const handlePointerEnd = (event: PointerEvent) => {
    if (event.pointerId === heldPointerId) releaseHeldPointer()
  }

  return { handlePointerDown, handlePointerMove, handlePointerEnd, releaseHeldPointer }
}
