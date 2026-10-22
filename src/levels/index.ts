import { Level1 } from './level1'
import type { LevelConfig } from './types'

/** Level registry. Adding a level = adding a config file and listing it here. */
export const Levels: readonly LevelConfig[] = [Level1]

export const getLevelById = (levelId: string): LevelConfig | undefined =>
  Levels.find((level) => level.id === levelId)
