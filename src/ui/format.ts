export const formatAccuracy = (accuracy: number): string => `${Math.round(accuracy * 100)}%`

/** Timer seconds with one decimal, e.g. `12.4s`. */
export const formatTimeLeft = (seconds: number): string => `${seconds.toFixed(1)}s`
