import { describe, expect, it } from 'vitest'
import { parseSaveData } from './SaveData'

describe('Save data', () => {
  it('keeps an old per-Level Best as the Easy Best', () => {
    const saveData = parseSaveData({ selectedLevelId: 'level1', bestScores: { level1: 1200 }, lastResults: null })
    expect(saveData.bestScores).toEqual({ level1: { easy: 1200 } })
  })

  it('keeps a Best per Level × Difficulty, dropping unknown Difficulties and bad scores', () => {
    const saveData = parseSaveData({
      bestScores: {
        level1: { easy: 900, medium: 700, hard: 'lots', nightmare: 50 },
        level2: { hard: 400 },
      },
    })
    expect(saveData.bestScores).toEqual({ level1: { easy: 900, medium: 700 }, level2: { hard: 400 } })
  })

  it('reads old last results, which have no Difficulty, as Easy', () => {
    const results = { levelId: 'level1', score: 500, hits: 10, shots: 20, accuracy: 0.5, timeLeft: 3, finishedAt: 1 }
    expect(parseSaveData({ lastResults: results }).lastResults?.difficultyId).toBe('easy')
    expect(parseSaveData({ lastResults: { ...results, difficultyId: 'hard' } }).lastResults?.difficultyId).toBe('hard')
  })

  it('remembers the selected Difficulty, starting old saves on Easy', () => {
    expect(parseSaveData({ selectedDifficultyId: 'medium' }).selectedDifficultyId).toBe('medium')
    expect(parseSaveData({ selectedLevelId: 'level1', bestScores: {} }).selectedDifficultyId).toBe('easy')
    expect(parseSaveData({ selectedDifficultyId: 'nightmare' }).selectedDifficultyId).toBe('easy')
  })

  it.each([null, 'corrupt', 42, [1, 2], { bestScores: 'lots', lastResults: { score: 'x' } }])(
    'falls back to defaults for corrupt data: %j',
    (raw) => {
      expect(parseSaveData(raw)).toEqual({
        selectedLevelId: null,
        selectedDifficultyId: 'easy',
        bestScores: {},
        lastResults: null,
      })
    },
  )
})
