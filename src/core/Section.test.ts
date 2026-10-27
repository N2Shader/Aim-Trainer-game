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
  damageStepCount: 1,
  isNoShoot: false,
})

/** 3× a Standard Target's Resistance of 3, so 3 damage steps. */
const createArmoredSpec = (): SectionTargetSpec => ({
  typeId: 'armored',
  resistance: 9,
  points: 300,
  damageStepCount: 3,
  isNoShoot: false,
})

const createNoShootSpec = (): SectionTargetSpec => ({
  typeId: 'noShoot',
  resistance: 0,
  points: 0,
  damageStepCount: 1,
  isNoShoot: true,
})

const createTestSection = (options: Pick<SectionOptions, 'targets'> & Partial<SectionOptions>) =>
  createSection({ spawnPointCount: 4, spawnInterval: 0, random: pickFirstFree, ...options })

describe('Section', () => {
  it('Clears a Target on the Hit that reaches its Resistance, and gives its points then', () => {
    const section = createTestSection({ targets: [createStandardSpec(3, 100)] })
    section.update(FixedStep)
    expect(section.registerShot(0)).toEqual({ kind: 'hit', damageStepFraction: 0 })
    expect(section.registerShot(0)).toEqual({ kind: 'hit', damageStepFraction: 0 })
    expect(section.registerShot(0)).toEqual({ kind: 'cleared', points: 100 })
  })

  it("moves an Armored Target to its next damage step every Standard Target's worth of Hits", () => {
    const section = createTestSection({ targets: [createArmoredSpec()] })
    section.update(FixedStep)
    const damageStepFractions = Array.from({ length: 8 }, () => {
      const outcome = section.registerShot(0)
      return outcome?.kind === 'hit' ? outcome.damageStepFraction : null
    })
    expect(damageStepFractions).toEqual([0, 0, 1 / 3, 1 / 3, 1 / 3, 2 / 3, 2 / 3, 2 / 3])
  })

  it('gives an Armored Target its points only on the clearing Hit', () => {
    const section = createTestSection({ targets: [createArmoredSpec()] })
    section.update(FixedStep)
    const outcomes = Array.from({ length: 9 }, () => section.registerShot(0))
    expect(outcomes.filter((outcome) => outcome?.kind === 'hit')).toHaveLength(8)
    expect(outcomes[8]).toEqual({ kind: 'cleared', points: 300 })
    expect(section.isCleared()).toBe(true)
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

  it('never holds back a stagger for a No-shoot Target: it gives way and the next Target emerges on time', () => {
    const emergedTargets: number[] = []
    const givenWayTargets: number[] = []
    const section = createTestSection({
      targets: [createNoShootSpec(), createStandardSpec(1)],
      spawnPointCount: 1,
      spawnInterval: 0.5,
      onTargetEmerge: (targetIndex) => emergedTargets.push(targetIndex),
      onNoShootTargetGiveWay: (targetIndex) => givenWayTargets.push(targetIndex),
    })
    section.update(FixedStep)
    for (let step = 0; step < 25; step++) section.update(FixedStep)
    expect(emergedTargets).toEqual([0])
    for (let step = 0; step < 10; step++) section.update(FixedStep)
    expect(emergedTargets).toEqual([0, 1])
    expect(givenWayTargets).toEqual([0])
    // Gone without a Shot: no Miss, no Time penalty, and Shots no longer land on it.
    expect(section.registerShot(0)).toBeNull()
    expect(section.registerShot(1)).toEqual({ kind: 'cleared', points: 100 })
    expect(section.isCleared()).toBe(true)
  })

  it('makes the oldest up No-shoot Target give way first', () => {
    const givenWayTargets: number[] = []
    const section = createTestSection({
      targets: [createNoShootSpec(), createStandardSpec(1), createNoShootSpec(), createStandardSpec(1)],
      spawnPointCount: 3,
      onNoShootTargetGiveWay: (targetIndex) => givenWayTargets.push(targetIndex),
    })
    section.update(FixedStep)
    expect(givenWayTargets).toEqual([0])
  })

  it('gives no Spawn point from a Target still to Clear: the next one waits', () => {
    const emergedTargets: number[] = []
    const givenWayTargets: number[] = []
    const section = createTestSection({
      targets: [createStandardSpec(1), createNoShootSpec()],
      spawnPointCount: 1,
      onTargetEmerge: (targetIndex) => emergedTargets.push(targetIndex),
      onNoShootTargetGiveWay: (targetIndex) => givenWayTargets.push(targetIndex),
    })
    section.update(FixedStep)
    section.update(FixedStep)
    expect(emergedTargets).toEqual([0])
    expect(givenWayTargets).toEqual([])
  })
})
