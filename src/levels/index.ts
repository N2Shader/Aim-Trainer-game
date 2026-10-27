import { Level1 } from './level1'
import type { LevelConfig } from './types'

/** Level registry. Adding a level = adding a config file and listing it here. */
export const Levels: readonly LevelConfig[] = [Level1]

export const getLevelById = (levelId: string): LevelConfig | undefined =>
  Levels.find((level) => level.id === levelId)

/**
 * The Level the game opens straight into (Poki: get into play fast): the last
 * selected one, or the first Level for a first-time player or an unknown id.
 */
export const getOpeningLevelId = (selectedLevelId: string | null): string => {
  const selectedLevel = selectedLevelId === null ? undefined : getLevelById(selectedLevelId)
  const openingLevel = selectedLevel ?? Levels[0]
  if (!openingLevel) throw new Error('No Levels registered')
  return openingLevel.id
}
