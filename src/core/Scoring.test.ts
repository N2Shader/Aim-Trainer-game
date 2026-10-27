import { describe, expect, it } from 'vitest'
import { createScoring, getAccuracy } from './Scoring'

describe('Scoring', () => {
  it('counts every Shot, Hit or Miss, and scores only Hits', () => {
    const scoring = createScoring()
    scoring.registerHit(100)
    scoring.registerMiss()
    scoring.registerHit(100)
    scoring.registerMiss()
    scoring.registerMiss()
    expect(scoring.getSnapshot()).toEqual({ score: 200, hits: 2, shots: 5 })
  })

  it('never takes points for a Miss: the Score never goes down', () => {
    const scoring = createScoring()
    scoring.registerHit(100)
    scoring.registerMiss()
    scoring.registerMiss()
    expect(scoring.getSnapshot().score).toBe(100)
  })

  it('gives Accuracy as Hits over Shots', () => {
    expect(getAccuracy(3, 4)).toBe(0.75)
  })

  it('gives zero Accuracy when no Shot was fired', () => {
    expect(getAccuracy(0, 0)).toBe(0)
  })
})
