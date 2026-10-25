import { describe, expect, it } from 'vitest'
import { createSection } from './Section'
import type { SectionOptions, SectionTargetSpec } from './Section'

const FixedStep = 1 / 60
/** Always picks the first free Spawn point. */
const pickFirstFree = () => 0

const createStandardSpec = (resistance = 3, points = 100): SectionTargetSpec => ({
  typeId: 'standard',
  resistance,
  points,
  isNoShoot: false,
})

const createNoShootSpec = (): SectionTargetSpec => ({ typeId: 'noShoot', resistance: 0, points: 0, isNoShoot: true })

const createTestSection = (options: Pick<SectionOptions, 'targets'> & Partial<SectionOptions>) =>
  createSection({ spawnPointCount: 4, spawnInterval: 0, random: pickFirstFree, ...options })

describe('Section', () => {
  it('Clears a Target on the Hit that reaches its Resistance, and gives its points then', () => {
    const section = createTestSection({ targets: [createStandardSpec(3, 100)] })
    section.update(FixedStep)
    expect(section.registerShot(0)).toEqual({ kind: 'hit' })
    expect(section.registerShot(0)).toEqual({ kind: 'hit' })
    expect(section.registerShot(0)).toEqual({ kind: 'cleared', points: 100 })
  })

  it('is Cleared once every Target except No-shoot Targets is Cleared', () => {
    const section = createTestSection({ targets: [createStandardSpec(1), createNoShootSpec(), createStandardSpec(1)] })
    section.update(FixedStep)
    section.registerShot(0)
    expect(section.isCleared()).toBe(false)
    section.registerShot(2)
    expect(section.isCleared()).toBe(true)
  })

  it('keeps a Target up until it is Cleared: Targets never expire', () => {
    const section = createTestSection({ targets: [createStandardSpec(1)] })
    const tenMinutesOfSteps = 10 * 60 * 60
    for (let step = 0; step < tenMinutesOfSteps; step++) section.update(FixedStep)
    expect(section.isCleared()).toBe(false)
    expect(section.registerShot(0)).toEqual({ kind: 'cleared', points: 100 })
  })

  it('holds at most one Target per Spawn point: the next one emerges once the first is Cleared', () => {
    const emergedTargets: number[] = []
    const section = createTestSection({
      targets: [createStandardSpec(1), createStandardSpec(1)],
      spawnPointCount: 1,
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
    const section = createTestSection({
      targets: [createStandardSpec(), createStandardSpec(), createStandardSpec()],
      spawnInterval: 0.5,
      onTargetEmerge: (targetIndex) => emergedTargets.push(targetIndex),
    })
    section.update(FixedStep)
    expect(emergedTargets).toEqual([0])
    for (let step = 0; step < 25; step++) section.update(FixedStep)
    expect(emergedTargets).toEqual([0])
    for (let step = 0; step < 10; step++) section.update(FixedStep)
    expect(emergedTargets).toEqual([0, 1])
  })

  it('emerges every Target that fits at once when spawnInterval is 0', () => {
    const emergedTargets: number[] = []
    const section = createTestSection({
      targets: [createStandardSpec(1), createStandardSpec(1), createStandardSpec(1)],
      spawnPointCount: 2,
      onTargetEmerge: (targetIndex) => emergedTargets.push(targetIndex),
    })
    section.update(FixedStep)
    expect(emergedTargets).toEqual([0, 1])
    section.registerShot(0)
    section.update(FixedStep)
    expect(emergedTargets).toEqual([0, 1, 2])
  })

  it('emerges each Target at a random free Spawn point', () => {
    const spawnPoints: number[] = []
    const section = createTestSection({
      targets: [createStandardSpec(), createStandardSpec(), createStandardSpec()],
      spawnPointCount: 3,
      // Always the last free Spawn point.
      random: () => 0.99,
      onTargetEmerge: (_targetIndex, _spec, spawnPoint) => spawnPoints.push(spawnPoint),
    })
    section.update(FixedStep)
    expect(spawnPoints).toEqual([2, 1, 0])
  })

  it('takes a No-shoot Target down on the first Shot, without Clearing it', () => {
    const section = createTestSection({ targets: [createNoShootSpec(), createStandardSpec(1)] })
    section.update(FixedStep)
    expect(section.registerShot(0)).toEqual({ kind: 'noShoot' })
    // Gone: later Shots of the burst don't land on it.
    expect(section.registerShot(0)).toBeNull()
    expect(section.isCleared()).toBe(false)
  })

  it('frees the Spawn point of a No-shoot Target that took a Shot', () => {
    const emergedTargets: number[] = []
    const section = createTestSection({
      targets: [createNoShootSpec(), createStandardSpec(1)],
      spawnPointCount: 1,
      onTargetEmerge: (targetIndex) => emergedTargets.push(targetIndex),
    })
    section.update(FixedStep)
    section.registerShot(0)
    section.update(FixedStep)
    expect(emergedTargets).toEqual([0, 1])
  })
})
