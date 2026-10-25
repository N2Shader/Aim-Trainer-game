import type { GameResults } from '../core/types'
import { createLocalStore } from './LocalStore'

export const SaveDataKey = 'trainingday:v1'

export interface SaveData {
  selectedLevelId: string | null
  /** Best score keyed by level id. */
  bestScores: Record<string, number>
  lastResults: GameResults | null
}

const createDefaultSaveData = (): SaveData => ({
  selectedLevelId: null,
  bestScores: {},
  lastResults: null,
})

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const parseBestScores = (raw: unknown): Record<string, number> => {
  if (!isRecord(raw)) return {}
  return Object.fromEntries(Object.entries(raw).filter(([, score]) => isFiniteNumber(score))) as Record<
    string,
    number
  >
}

const parseGameResults = (raw: unknown): GameResults | null => {
  if (!isRecord(raw) || typeof raw.levelId !== 'string') return null
  const { score, hits, shots, accuracy, finishedAt } = raw
  if (![score, hits, shots, accuracy, finishedAt].every(isFiniteNumber)) return null
  return {
    levelId: raw.levelId,
    score: score as number,
    hits: hits as number,
    shots: shots as number,
    accuracy: accuracy as number,
    // Saves from before Results showed the time left have none.
    timeLeft: isFiniteNumber(raw.timeLeft) ? raw.timeLeft : 0,
    finishedAt: finishedAt as number,
  }
}

const parseSaveData = (raw: unknown): SaveData => {
  if (!isRecord(raw)) return createDefaultSaveData()
  return {
    selectedLevelId: typeof raw.selectedLevelId === 'string' ? raw.selectedLevelId : null,
    bestScores: parseBestScores(raw.bestScores),
    lastResults: parseGameResults(raw.lastResults),
  }
}

export const SaveDataStore = createLocalStore<SaveData>({
  key: SaveDataKey,
  createDefault: createDefaultSaveData,
  parse: parseSaveData,
})
