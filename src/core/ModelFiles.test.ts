import { describe, expect, it } from 'vitest'
import { getModelUrlByFileName } from './ModelFiles'

describe('getModelUrlByFileName', () => {
  it('gives the URL of a model in src/assets/models', () => {
    expect(getModelUrlByFileName('sci-fi-hallway.glb')).toMatch(/sci-fi-hallway.*\.glb$/)
  })

  it('gives null for a file that is not there, so the Level shows its placeholder', () => {
    expect(getModelUrlByFileName('missing-hallway.glb')).toBeNull()
    expect(getModelUrlByFileName('../models/sci-fi-hallway.glb')).toBeNull()
  })
})
