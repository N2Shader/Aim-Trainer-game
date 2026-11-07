import { describe, expect, it } from 'vitest'
import { getNextDifficultyId, resolveLevelConfig } from './Difficulty'
import { Level1 } from './level1'
import type { DifficultyOverrides, LevelConfig, MagazineConfig } from './types'

const createLevelWithHard = (hard: DifficultyOverrides): LevelConfig => ({
  ...Level1,
  timeLimit: 60,
  staggerInterval: 0.7,
  weapon: { fireRate: 10 },
  difficulties: { easy: {}, medium: {}, hard },
})

describe('Difficulty', () => {
  it('plays an empty Difficulty with the Level settings', () => {
    const level = createLevelWithHard({})
    const easy = resolveLevelConfig(level, 'easy')
    expect(easy.timeLimit).toBe(60)
    expect(easy.staggerInterval).toBe(0.7)
    expect(easy.weapon).toEqual({ fireRate: 10 })
  })

  it("changes only the Target type fields a Difficulty tunes, keeping the type's look", () => {
    const hard = resolveLevelConfig(createLevelWithHard({ targetTypes: { noShoot: { timePenalty: 10 } } }), 'hard')
    expect(hard.targetTypes.noShoot).toEqual({
      behavior: 'noShoot',
      shape: 'circle',
      size: 1,
      color: '#2ecc71',
      timePenalty: 10,
    })
    expect(hard.targetTypes.standard).toEqual(Level1.targetTypes.standard)
  })

  it('never changes the layout, even when the JSON slips a Section into a Difficulty', () => {
    // Level JSON is cast, not type-checked, so only the schema stands in the way.
    const slippedLayout = { sections: [], rail: { points: [] } } as DifficultyOverrides
    const hard = resolveLevelConfig(createLevelWithHard(slippedLayout), 'hard')
    expect(hard.sections).toBe(Level1.sections)
    expect(hard.rail).toBe(Level1.rail)
  })

  it('keeps the same rail, Sections and travel objects, so #debug edits survive Retry', () => {
    const level = createLevelWithHard({ staggerInterval: 0.4 })
    const hard = resolveLevelConfig(level, 'hard')
    expect(hard.rail).toBe(level.rail)
    expect(hard.sections).toBe(level.sections)
    expect(hard.travel).toBe(level.travel)
  })

  it("replaces the Level's Magazine with a Difficulty's, keeping the fire rate", () => {
    const magazine: MagazineConfig = { size: 20, reload: 'manual', reloadSeconds: 2.8 }
    const hard = resolveLevelConfig(createLevelWithHard({ weapon: { magazine } }), 'hard')
    expect(hard.weapon).toEqual({ fireRate: 10, magazine })
  })

  it('leaves the Level itself on its own settings', () => {
    const level = createLevelWithHard({
      staggerInterval: 0.4,
      weapon: { fireRate: 12 },
      targetTypes: { noShoot: { timePenalty: 10 } },
    })
    const hard = resolveLevelConfig(level, 'hard')
    expect(hard.staggerInterval).toBe(0.4)
    expect(hard.weapon.fireRate).toBe(12)
    expect(level.staggerInterval).toBe(0.7)
    expect(level.weapon.fireRate).toBe(10)
    expect(level.targetTypes.noShoot).toEqual(Level1.targetTypes.noShoot)
    expect(resolveLevelConfig(level, 'easy').staggerInterval).toBe(0.7)
  })
})

describe('Try Harder', () => {
  it('goes from Easy to Medium and from Medium to Hard', () => {
    expect(getNextDifficultyId('easy')).toBe('medium')
    expect(getNextDifficultyId('medium')).toBe('hard')
  })

  it('has nothing harder than Hard', () => {
    expect(getNextDifficultyId('hard')).toBeNull()
  })
})
