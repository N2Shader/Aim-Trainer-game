import type { GameResults } from '../core/types'
import { DefaultDifficultyId, isDifficultyId } from '../levels/Difficulty'
import type { DifficultyId } from '../levels/types'
import { createLocalStore } from './LocalStore'
import { createDefaultPlayerOptions, parsePlayerOptions } from './PlayerOptions'
import type { PlayerOptions } from './PlayerOptions'

export const SaveDataKey = 'trainingday:v1'

/** Best score by Difficulty, for one Level. A Difficulty never played has none. */
export type BestScoresByDifficulty = Partial<Record<DifficultyId, number>>

export interface SaveData {
  selectedLevelId: string | null
  /** The level select's Difficulty picker. */
  selectedDifficultyId: DifficultyId
  /** Best score by level id, then by Difficulty. */
  bestScores: Record<string, BestScoresByDifficulty>
  lastResults: GameResults | null
  options: PlayerOptions
}

const createDefaultSaveData = (): SaveData => ({
  selectedLevelId: null,
  selectedDifficultyId: DefaultDifficultyId,
  bestScores: {},
  lastResults: null,
  options: createDefaultPlayerOptions(),
})

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const parseBestScoresByDifficulty = (raw: unknown): BestScoresByDifficulty | null => {
  // Saves from before Difficulties kept one Best per Level: it was played on what is now Easy.
  if (isFiniteNumber(raw)) return { easy: raw }
  if (!isRecord(raw)) return null
  return Object.fromEntries(
    Object.entries(raw).filter(([difficultyId, score]) => isDifficultyId(difficultyId) && isFiniteNumber(score)),
  )
}

const parseBestScores = (raw: unknown): Record<string, BestScoresByDifficulty> => {
  if (!isRecord(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw).flatMap(([levelId, scores]) => {
      const bestScoresByDifficulty = parseBestScoresByDifficulty(scores)
      return bestScoresByDifficulty ? [[levelId, bestScoresByDifficulty]] : []
    }),
  )
}

const parseGameResults = (raw: unknown): GameResults | null => {
  if (!isRecord(raw) || typeof raw.levelId !== 'string') return null
  const { score, hits, shots, accuracy, finishedAt } = raw
  if (![score, hits, shots, accuracy, finishedAt].every(isFiniteNumber)) return null
  return {
    levelId: raw.levelId,
    // Saves from before Difficulties were played on what is now Easy.
    difficultyId: isDifficultyId(raw.difficultyId) ? raw.difficultyId : DefaultDifficultyId,
    score: score as number,
    hits: hits as number,
    shots: shots as number,
    accuracy: accuracy as number,
    // Saves from before Results showed the time left have none.
    timeLeft: isFiniteNumber(raw.timeLeft) ? raw.timeLeft : 0,
    finishedAt: finishedAt as number,
  }
}

/** Validates (and migrates) parsed JSON from storage; anything unreadable falls back to defaults. */
export const parseSaveData = (raw: unknown): SaveData => {
  if (!isRecord(raw)) return createDefaultSaveData()
  return {
    selectedLevelId: typeof raw.selectedLevelId === 'string' ? raw.selectedLevelId : null,
    selectedDifficultyId: isDifficultyId(raw.selectedDifficultyId) ? raw.selectedDifficultyId : DefaultDifficultyId,
    bestScores: parseBestScores(raw.bestScores),
    lastResults: parseGameResults(raw.lastResults),
    options: parsePlayerOptions(raw.options),
  }
}

export const SaveDataStore = createLocalStore<SaveData>({
  key: SaveDataKey,
  createDefault: createDefaultSaveData,
  parse: parseSaveData,
})
