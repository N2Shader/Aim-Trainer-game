// The Round's play state (ADR 0008): it waits 'loading' until the Round's files are in
// (ADR 0002), with presses ignored, then waits 'ready' for the player's first
// press, runs, pauses when the mouse leaves pointer lock (Esc), and resumes on
// the next press. With a mouse, a press locks the pointer and the Round plays
// once the lock is granted; touch and pen play at once, with no lock. If the
// first lock is refused, the Round plays unlocked, aiming at the cursor.
// On touch, a drag turns the camera and the aim is the screen centre (ADR 0009);
// the Round pauses when the game asks (the phone turned to portrait).

import type { PerspectiveCamera } from 'three'
import type { PointerInput } from './PointerInput'
import { createPointerLockLook } from './PointerLockLook'
import { createTouchDragLook } from './TouchDragLook'
import type { GameStatus } from './types'

export interface PlayControlOptions {
  camera: PerspectiveCamera
  canvas: HTMLCanvasElement
  input: PointerInput
  /** The status or the pointer lock changed. */
  onChange: () => void
  /** The mouse (under pointer lock) or a finger's drag just turned the camera. */
  onLookTurn: () => void
}

export interface PlayControl {
  getStatus: () => GameStatus
  /** Every file of the Round has loaded or failed: 'loading' becomes 'ready'. */
  markLoaded: () => void
  /** A press while the Round isn't running: plays (or locks the pointer first). False when it's running. */
  handlePlayPress: (pointerType: string) => boolean
  /** Pauses a running Round until the next press; the pointer is released. */
  pause: () => void
  /** The Round is over: it stays 'ended' and the pointer is released for the Results buttons. */
  end: () => void
  /** A #debug camera is in use: no presses play, and the mouse no longer turns the camera. */
  setDebugPaused: (isPaused: boolean) => void
  dispose: () => void
}

export const createPlayControl = ({ camera, canvas, input, onChange, onLookTurn }: PlayControlOptions): PlayControl => {
  let status: GameStatus = 'loading'
  let isDebugPaused = false

  const setStatus = (nextStatus: GameStatus) => {
    status = nextStatus
    onChange()
  }

  /** Starts or resumes the Round; false if it can't (running or ended). */
  const play = () => {
    if (status !== 'ready' && status !== 'paused') return false
    setStatus('running')
    return true
  }

  const pointerLock = createPointerLockLook(camera, canvas, {
    onLock: () => {
      input.setAimCentered(true)
      if (!play()) onChange()
    },
    onUnlock: () => {
      input.setAimCentered(false)
      if (status === 'running') setStatus('paused')
      else onChange()
    },
    // Refused on the first press, the lock may never be allowed here, so play without it.
    // Refused on a resume, it's the browser's short wait after Esc: the player presses again.
    onLockRefused: () => {
      if (status === 'ready' && !isDebugPaused) play()
    },
    onTurn: onLookTurn,
  })

  const markLoaded = () => {
    if (status === 'loading') setStatus('ready')
  }

  const handlePlayPress = (pointerType: string) => {
    if (status === 'running') return false
    if (status === 'loading' || status === 'ended' || isDebugPaused) return true
    if (pointerType === 'mouse' && pointerLock.isSupported) pointerLock.requestLock()
    else play()
    return true
  }

  // A finger on the canvas plays or resumes; while running, its drag turns the camera.
  const touchLook = createTouchDragLook(camera, canvas, {
    onPress: () => {
      if (!input.isAimCentered()) {
        input.setAimCentered(true)
        // Shots now go to the screen centre; the state tells the UI.
        onChange()
      }
      handlePlayPress('touch')
    },
    isTurnAllowed: () => status === 'running' && !isDebugPaused,
    onTurn: onLookTurn,
  })

  const pause = () => {
    if (status !== 'running') return
    // Unlocking pauses through `onUnlock`; without a lock, pause here.
    if (pointerLock.isLocked()) pointerLock.unlock()
    else setStatus('paused')
  }

  const end = () => {
    status = 'ended'
    pointerLock.unlock()
  }

  const setDebugPaused = (isPaused: boolean) => {
    isDebugPaused = isPaused
    pointerLock.setEnabled(!isPaused)
    if (isPaused) pointerLock.unlock()
  }

  const dispose = () => {
    touchLook.dispose()
    pointerLock.dispose()
  }

  return {
    getStatus: () => status,
    markLoaded,
    handlePlayPress,
    pause,
    end,
    setDebugPaused,
    dispose,
  }
}
