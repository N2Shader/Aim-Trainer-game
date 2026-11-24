// Mouse free look (ADR 0008): three's PointerLockControls locks the pointer to
// the canvas and turns the camera with the mouse, so Shots go to the
// screen centre (no crosshair is drawn). Touch and pen have no pointer lock and keep aiming under the
// finger with the Section's fixed view.

import type { PerspectiveCamera } from 'three'
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'

export interface PointerLockLookHandlers {
  onLock: () => void
  /** Esc, a tab switch or `unlock` released the pointer. */
  onUnlock: () => void
  /** The browser refused a lock: for about a second after Esc, or always (e.g. an iframe without permission). */
  onLockRefused: () => void
  /** The mouse just turned the camera. */
  onTurn: () => void
}

export interface PointerLockLook {
  /** False where the browser has no Pointer Lock API (e.g. iOS Safari). */
  isSupported: boolean
  isLocked: () => boolean
  /** Asks for the lock; call it from a user's press. `onLock` runs if the browser grants it. */
  requestLock: () => void
  unlock: () => void
  /** Off: the mouse no longer turns the camera (e.g. while a #debug camera is in use). */
  setEnabled: (isEnabled: boolean) => void
  dispose: () => void
}

export const createPointerLockLook = (
  camera: PerspectiveCamera,
  canvas: HTMLCanvasElement,
  { onLock, onUnlock, onLockRefused, onTurn }: PointerLockLookHandlers,
): PointerLockLook => {
  const controls = new PointerLockControls(camera, canvas)
  const isSupported = typeof canvas.requestPointerLock === 'function'
  // Own flag: the controls fire 'lock' and 'unlock' before they update `isLocked`.
  let isLocked = false

  const handleLock = () => {
    isLocked = true
    onLock()
  }

  const handleUnlock = () => {
    isLocked = false
    onUnlock()
  }

  const requestLock = () => {
    if (!isSupported || isLocked) return
    // Refusals arrive as a 'pointerlockerror' event; the promise (where there is one) only needs catching.
    void Promise.resolve(canvas.requestPointerLock()).catch(() => {})
  }

  const unlock = () => {
    if (isLocked) controls.unlock()
  }

  controls.addEventListener('lock', handleLock)
  controls.addEventListener('unlock', handleUnlock)
  controls.addEventListener('change', onTurn)
  canvas.ownerDocument.addEventListener('pointerlockerror', onLockRefused)

  const dispose = () => {
    controls.removeEventListener('lock', handleLock)
    controls.removeEventListener('unlock', handleUnlock)
    controls.removeEventListener('change', onTurn)
    canvas.ownerDocument.removeEventListener('pointerlockerror', onLockRefused)
    unlock()
    controls.dispose()
  }

  return {
    isSupported,
    isLocked: () => isLocked,
    requestLock,
    unlock,
    setEnabled: (isEnabled) => {
      controls.enabled = isEnabled
    },
    dispose,
  }
}
