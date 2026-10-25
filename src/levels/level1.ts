import Level1Json from './level1.json'
import type { LevelConfig } from './types'

/**
 * Authored in `level1.json`, which `level.schema.json` validates in the editor.
 * JSON imports type strings as `string`, not their literal unions, hence the cast.
 */
export const Level1 = Level1Json as unknown as LevelConfig
