// The Round's Timer, free of three.js: counts down from the Level's time limit
// and takes Time penalties off it. It never goes below zero.

export interface Timer {
  /** Runs the Timer down by one step. */
  tick: (stepSeconds: number) => void
  /** Takes `seconds` off the time left, e.g. for a Shot on a No-shoot Target. */
  applyTimePenalty: (seconds: number) => void
  getTimeLeft: () => number
  /** True once the time left reaches zero: the Round ends. */
  isUp: () => boolean
}

/** Extra seconds on every Level for touch players: dragging the view and holding Fire is slower than a mouse. */
export const TouchTimeBonusSeconds = 10

/** The Round's whole time: the Level's (Difficulty-resolved) time limit, plus the touch bonus on touch devices. */
export const getRoundTimeLimit = (levelTimeLimit: number, isTouchPrimary: boolean) =>
  levelTimeLimit + (isTouchPrimary ? TouchTimeBonusSeconds : 0)

export const createTimer = (timeLimit: number): Timer => {
  let timeLeft = timeLimit

  const takeSeconds = (seconds: number) => {
    timeLeft = Math.max(0, timeLeft - seconds)
  }

  return {
    tick: takeSeconds,
    applyTimePenalty: takeSeconds,
    getTimeLeft: () => timeLeft,
    isUp: () => timeLeft === 0,
  }
}
