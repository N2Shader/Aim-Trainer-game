import { describe, expect, it } from 'vitest'
import { createTimer } from './Timer'

describe('Timer', () => {
  it('counts down from the time limit and is up at zero', () => {
    const timer = createTimer(2)
    timer.tick(1.5)
    expect(timer.getTimeLeft()).toBe(0.5)
    expect(timer.isUp()).toBe(false)
    timer.tick(1)
    expect(timer.getTimeLeft()).toBe(0)
    expect(timer.isUp()).toBe(true)
  })

  it('takes a Time penalty off the time left', () => {
    const timer = createTimer(60)
    timer.applyTimePenalty(5)
    expect(timer.getTimeLeft()).toBe(55)
  })

  it('never goes below zero after a Time penalty', () => {
    const timer = createTimer(3)
    timer.applyTimePenalty(10)
    expect(timer.getTimeLeft()).toBe(0)
    expect(timer.isUp()).toBe(true)
  })
})
