// Fixed-timestep loop: simulation advances in constant steps regardless of
// frame rate; rendering happens once per animation frame. Automatically
// pauses while the tab is hidden and resumes without a time jump.

const DefaultFixedStep = 1 / 60
/** Clamp long frames (debugger, slow device) to avoid a spiral of death. */
const MaxFrameTime = 0.25

export interface GameLoopCallbacks {
  update: (stepSeconds: number) => void
  render: () => void
}

export interface GameLoop {
  start: () => void
  stop: () => void
  dispose: () => void
}

export const createGameLoop = (
  { update, render }: GameLoopCallbacks,
  fixedStep = DefaultFixedStep,
): GameLoop => {
  let isActive = false
  let frameId = 0
  let lastTime = 0
  let accumulator = 0

  const runFrame = (time: number) => {
    accumulator += Math.min((time - lastTime) / 1000, MaxFrameTime)
    lastTime = time

    while (isActive && accumulator >= fixedStep) {
      update(fixedStep)
      accumulator -= fixedStep
    }
    render()

    frameId = isActive ? requestAnimationFrame(runFrame) : 0
  }

  const resumeFrames = () => {
    if (frameId !== 0) return
    lastTime = performance.now()
    accumulator = 0
    frameId = requestAnimationFrame(runFrame)
  }

  const haltFrames = () => {
    cancelAnimationFrame(frameId)
    frameId = 0
  }

  const handleVisibilityChange = () => {
    if (!isActive) return
    if (document.hidden) haltFrames()
    else resumeFrames()
  }

  document.addEventListener('visibilitychange', handleVisibilityChange)

  const start = () => {
    isActive = true
    if (!document.hidden) resumeFrames()
  }

  const stop = () => {
    isActive = false
    haltFrames()
  }

  const dispose = () => {
    stop()
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }

  return { start, stop, dispose }
}
