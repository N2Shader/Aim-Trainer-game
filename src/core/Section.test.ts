import { describe, expect, it } from 'vitest'
import { createSection } from './Section'
import type { SectionTargetSpec } from './Section'

const FixedStep = 1 / 60

const createStandardSpec = (spawnPoint: number, resistance = 3, points = 100): SectionTargetSpec => ({
  spawnPoint,
  resistance,
  points,
  isNoShoot: false,
})

const createNoShootSpec = (spawnPoint: number): SectionTargetSpec => ({
  spawnPoint,
  resistance: 1,
  points: 0,
  isNoShoot: true,
})

describe('Section', () => {
  it('Clears a Target on the Hit that reaches its Resistance, and gives its points then', () => {
    const section = createSection({ targets: [createStandardSpec(0, 3, 100)], spawnInterval: 0, maxActiveTargets: 4 })
    section.update(FixedStep)
    expect(section.registerShot(0)).toEqual({ kind: 'hit' })
    expect(section.registerShot(0)).toEqual({ kind: 'hit' })
    expect(section.registerShot(0)).toEqual({ kind: 'cleared', points: 100 })
  })

  it('is Cleared once every Target except No-shoot Targets is Cleared', () => {
    const section = createSection({
      targets: [createStandardSpec(0, 1), createNoShootSpec(1), createStandardSpec(2, 1)],
      spawnInterval: 0,
      maxActiveTargets: 4,
    })
    section.update(FixedStep)
    section.registerShot(0)
    expect(section.isCleared()).toBe(false)
    section.registerShot(2)
    expect(section.isCleared()).toBe(true)
  })

  it('keeps a Target up until it is Cleared: Targets never expire', () => {
    const section = createSection({ targets: [createStandardSpec(0, 1)], spawnInterval: 0, maxActiveTargets: 4 })
    const tenMinutesOfSteps = 10 * 60 * 60
    for (let step = 0; step < tenMinutesOfSteps; step++) section.update(FixedStep)
    expect(section.isCleared()).toBe(false)
    expect(section.registerShot(0)).toEqual({ kind: 'cleared', points: 100 })
  })

  it('holds at most one Target per Spawn point: the next one emerges once the first is Cleared', () => {
    const emergedTargets: number[] = []
    const section = createSection({
      targets: [createStandardSpec(0, 1), createStandardSpec(0, 1)],
      spawnInterval: 0,
      maxActiveTargets: 4,
      onTargetEmerge: (targetIndex) => emergedTargets.push(targetIndex),
    })
    section.update(FixedStep)
    section.update(FixedStep)
    expect(emergedTargets).toEqual([0])
    section.registerShot(0)
    section.update(FixedStep)
    expect(emergedTargets).toEqual([0, 1])
  })

  it('emerges its Targets in order, one every spawnInterval', () => {
    const emergedTargets: number[] = []
    const section = createSection({
      targets: [createStandardSpec(0), createStandardSpec(1), createStandardSpec(2)],
      spawnInterval: 0.5,
      maxActiveTargets: 4,
      onTargetEmerge: (targetIndex) => emergedTargets.push(targetIndex),
    })
    section.update(FixedStep)
    expect(emergedTargets).toEqual([0])
    for (let step = 0; step < 25; step++) section.update(FixedStep)
    expect(emergedTargets).toEqual([0])
    for (let step = 0; step < 10; step++) section.update(FixedStep)
    expect(emergedTargets).toEqual([0, 1])
  })

  it('keeps at most maxActiveTargets Targets up at once', () => {
    const emergedTargets: number[] = []
    const section = createSection({
      targets: [createStandardSpec(0, 1), createStandardSpec(1, 1), createStandardSpec(2, 1)],
      spawnInterval: 0,
      maxActiveTargets: 2,
      onTargetEmerge: (targetIndex) => emergedTargets.push(targetIndex),
    })
    section.update(FixedStep)
    expect(emergedTargets).toEqual([0, 1])
    section.registerShot(0)
    section.update(FixedStep)
    expect(emergedTargets).toEqual([0, 1, 2])
  })

  it('never Clears a No-shoot Target, however many Shots land on it', () => {
    const section = createSection({ targets: [createNoShootSpec(0)], spawnInterval: 0, maxActiveTargets: 4 })
    section.update(FixedStep)
    for (let shot = 0; shot < 10; shot++) expect(section.registerShot(0)).toEqual({ kind: 'noShoot' })
  })
})
