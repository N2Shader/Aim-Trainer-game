import { describe, expect, it } from 'vitest'
import { getOpeningLevelId, Levels } from './index'

describe('Opening Level', () => {
  it('opens a first-time player straight into the first Level', () => {
    expect(getOpeningLevelId(null)).toBe(Levels[0]?.id)
  })

  it('opens a returning player into the Level they last selected', () => {
    const lastLevel = Levels[Levels.length - 1]
    expect(getOpeningLevelId(lastLevel?.id ?? null)).toBe(lastLevel?.id)
  })

  it('falls back to the first Level when the saved one no longer exists', () => {
    expect(getOpeningLevelId('removed-level')).toBe(Levels[0]?.id)
  })
})
