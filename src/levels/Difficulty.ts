// Difficulties are config: each Level declares a partial override per Difficulty
// (`difficulties` in its JSON), applied on top of its settings. No Difficulty-
// specific code paths. Plain data (no three.js), so the menu chunk can use it.

import type { DifficultyId, LevelConfig, TargetTypeConfig, TargetTypeTuning } from './types'

export interface Difficulty {
  id: DifficultyId
  name: string
}

/** Easiest first, so the next one is "Try Harder". */
export const Difficulties: readonly Difficulty[] = [
  { id: 'easy', name: 'Easy' },
  { id: 'medium', name: 'Medium' },
  { id: 'hard', name: 'Hard' },
]

export const DefaultDifficultyId: DifficultyId = 'easy'

export const isDifficultyId = (value: unknown): value is DifficultyId =>
  Difficulties.some(({ id }) => id === value)

export const getDifficultyNameById = (difficultyId: DifficultyId): string =>
  Difficulties.find(({ id }) => id === difficultyId)?.name ?? difficultyId

/** The Difficulty "Try Harder" plays after `difficultyId`; null on the hardest one. */
export const getNextDifficultyId = (difficultyId: DifficultyId): DifficultyId | null => {
  const index = Difficulties.findIndex(({ id }) => id === difficultyId)
  return Difficulties[index + 1]?.id ?? null
}

const tuneTargetTypes = (
  targetTypes: LevelConfig['targetTypes'],
  tuningByTypeId: Record<string, TargetTypeTuning> = {},
): LevelConfig['targetTypes'] =>
  Object.fromEntries(
    Object.entries(targetTypes).map(([typeId, type]) => {
      // Levels.test checks that a Difficulty only tunes fields the type's behavior has.
      const tunedType = { ...type, ...tuningByTypeId[typeId] } as TargetTypeConfig
      return [typeId, tunedType]
    }),
  )

/**
 * The Level's settings with the Difficulty's overrides applied. Untouched parts
 * (rail, Sections, travel…) stay the same objects, so #debug edits survive Retry.
 */
export const resolveLevelConfig = (level: LevelConfig, difficultyId: DifficultyId): LevelConfig => {
  // Picked one by one: Level JSON is cast, not type-checked, and a Difficulty must never change the layout.
  const { timeLimit, weapon, baseResistance, staggerInterval, targetTypes } = level.difficulties[difficultyId]
  return {
    ...level,
    timeLimit: timeLimit ?? level.timeLimit,
    weapon: { ...level.weapon, ...weapon },
    baseResistance: baseResistance ?? level.baseResistance,
    staggerInterval: staggerInterval ?? level.staggerInterval,
    targetTypes: tuneTargetTypes(level.targetTypes, targetTypes),
  }
}
