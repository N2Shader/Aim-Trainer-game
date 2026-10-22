import type { ScoreSnapshot } from './types'

export interface Scoring {
  registerHit: (points: number) => void
  registerMiss: () => void
  getSnapshot: () => ScoreSnapshot
}

export const getAccuracy = (hits: number, shots: number): number =>
  shots === 0 ? 0 : hits / shots

export const createScoring = (): Scoring => {
  let score = 0
  let hits = 0
  let shots = 0

  const registerHit = (points: number) => {
    shots += 1
    hits += 1
    score += points
  }

  const registerMiss = () => {
    shots += 1
  }

  const getSnapshot = (): ScoreSnapshot => ({ score, hits, shots })

  return { registerHit, registerMiss, getSnapshot }
}
