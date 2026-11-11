// How many of the Hallway's ceiling panels this device can light at once (no three).
// With a GPU timer, it measures while the Round waits for its first press: it lights more and more
// panels and keeps the most whose frames fit the GPU budget. Without one, mouse devices start with
// more lit panels than touch devices. Either way, if the Round then plays under MinFramesPerSecond,
// it drops to half, once. The result is kept for the session, so each Retry starts with it.

/** Lit panel counts the measuring tries, fewest first; the Level's panel count is always the last. */
const CandidateCounts = [4, 6, 10, 14]
/** Milliseconds of GPU time a frame may take: 60 FPS is 16.7 ms, the rest is room for Targets, Tracers and marks. */
const GpuBudgetMs = 10
/** Timings skipped after each change: they can still be frames from before it, or the shader recompile. */
const WarmupTimings = 5
/** Timings per candidate; their median decides. */
const SampleTimings = 8
const MouseDefaultCount = 12
const TouchDefaultCount = 6
const MinLitCount = 4
const MinFramesPerSecond = 50
/** Seconds of play the frame rate is averaged over. */
const FrameRateWindowSeconds = 3

// The session's result, so a Retry doesn't measure (and recompile) again.
let sessionLitCount: number | null = null
let hasSessionDropped = false

export interface LightBudgetOptions {
  isTouchPrimary: boolean
  hasGpuTimer: boolean
  /** Lights this many panels at once (a short hitch: every lit material recompiles). */
  applyLitCount: (count: number) => void
}

export interface LightBudget {
  /** Called once the Hallway's panels exist; does nothing after the first call. */
  start: (panelCount: number) => void
  /** True while timings decide the count: the renders should be timed. */
  isMeasuring: () => boolean
  addGpuFrameMs: (milliseconds: number) => void
  /** Every rendered frame. `isRoundRunning` is false while the Round waits, is paused or has ended. */
  addFrame: (nowMs: number, isRoundRunning: boolean) => void
}

const getMedian = (values: readonly number[]) => [...values].sort((first, second) => first - second)[Math.floor(values.length / 2)] ?? 0

export const createLightBudget = ({ isTouchPrimary, hasGpuTimer, applyLitCount }: LightBudgetOptions): LightBudget => {
  let candidates: number[] = []
  let candidateIndex = 0
  let bestCount: number | null = null
  let skippedTimings = 0
  const timings: number[] = []
  let isMeasuringNow = false
  let currentCount = 0
  let windowStartMs: number | null = null
  let lastFrameMs: number | null = null
  const frameIntervals: number[] = []

  const getDefaultCount = (panelCount: number) => Math.min(panelCount, isTouchPrimary ? TouchDefaultCount : MouseDefaultCount)

  const useCount = (count: number) => {
    currentCount = count
    applyLitCount(count)
  }

  const tryCandidate = (index: number) => {
    candidateIndex = index
    skippedTimings = 0
    timings.length = 0
    useCount(candidates[index] ?? MinLitCount)
  }

  /** `isWhole` is false when the Round started before every candidate was tried: the session doesn't keep it. */
  const finishMeasuring = (count: number, isWhole: boolean) => {
    isMeasuringNow = false
    useCount(count)
    if (isWhole) sessionLitCount = count
  }

  const start = (panelCount: number) => {
    if (currentCount > 0 || panelCount === 0) return
    if (sessionLitCount !== null) return useCount(Math.min(panelCount, sessionLitCount))
    if (!hasGpuTimer) {
      sessionLitCount = getDefaultCount(panelCount)
      return useCount(sessionLitCount)
    }
    candidates = [...CandidateCounts.filter((count) => count < panelCount), panelCount]
    isMeasuringNow = true
    tryCandidate(0)
  }

  const judgeCandidate = () => {
    const fits = getMedian(timings) <= GpuBudgetMs
    if (fits) bestCount = candidates[candidateIndex] ?? bestCount
    const isLast = candidateIndex + 1 >= candidates.length
    if (!fits || isLast) finishMeasuring(bestCount ?? MinLitCount, true)
    else tryCandidate(candidateIndex + 1)
  }

  const addGpuFrameMs = (milliseconds: number) => {
    if (!isMeasuringNow) return
    if (skippedTimings < WarmupTimings) {
      skippedTimings++
      return
    }
    timings.push(milliseconds)
    if (timings.length >= SampleTimings) judgeCandidate()
  }

  const dropOnce = () => {
    hasSessionDropped = true
    sessionLitCount = Math.max(MinLitCount, Math.floor(currentCount / 2))
    useCount(sessionLitCount)
  }

  const restartWindow = (nowMs: number | null) => {
    windowStartMs = nowMs
    lastFrameMs = nowMs
    frameIntervals.length = 0
  }

  /**
   * Judges the frame rate over each window of play by its median frame, so one hitch (a shader
   * compiling) or a hidden tab's gap doesn't count as slow. A pause or the menu starts a new window.
   */
  const followFrameRate = (nowMs: number, isRoundRunning: boolean) => {
    if (!isRoundRunning || hasSessionDropped || currentCount <= MinLitCount) return restartWindow(null)
    if (windowStartMs === null || lastFrameMs === null) return restartWindow(nowMs)
    frameIntervals.push(nowMs - lastFrameMs)
    lastFrameMs = nowMs
    if (nowMs - windowStartMs < FrameRateWindowSeconds * 1000) return
    if (1000 / getMedian(frameIntervals) < MinFramesPerSecond) dropOnce()
    restartWindow(nowMs)
  }

  const addFrame = (nowMs: number, isRoundRunning: boolean) => {
    // The Round started mid-measure: keep the best so far, or the device default, and measure again next Round.
    const panelCount = candidates[candidates.length - 1] ?? MinLitCount
    if (isMeasuringNow && isRoundRunning) finishMeasuring(bestCount ?? getDefaultCount(panelCount), false)
    followFrameRate(nowMs, isRoundRunning)
  }

  return { start, isMeasuring: () => isMeasuringNow, addGpuFrameMs, addFrame }
}
