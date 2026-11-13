import { readonly, ref } from 'vue'
import type { GameResults } from '../core/types'
import type { DifficultyId } from '../levels/types'
import type { PlayerOptions } from '../storage/PlayerOptions'
import { SaveDataStore } from '../storage/SaveData'

// Module-level state: one shared copy of the save data for the whole app.
const saveData = ref(SaveDataStore.read())

const persistSaveData = () => {
  SaveDataStore.write(saveData.value)
}

const setSelectedLevel = (levelId: string) => {
  saveData.value.selectedLevelId = levelId
  persistSaveData()
}

const setSelectedDifficulty = (difficultyId: DifficultyId) => {
  saveData.value.selectedDifficultyId = difficultyId
  persistSaveData()
}

/** Saves a change made on the Options screen. */
const updatePlayerOptions = (changes: Partial<PlayerOptions>) => {
  saveData.value.options = { ...saveData.value.options, ...changes }
  persistSaveData()
}

const getBestScoreByLevelAndDifficulty = (levelId: string, difficultyId: DifficultyId): number =>
  saveData.value.bestScores[levelId]?.[difficultyId] ?? 0

/** Stores the round as last results and updates the best score. Returns true on a new best. */
const recordResults = (results: GameResults): boolean => {
  const { levelId, difficultyId, score } = results
  const isNewBest = score > getBestScoreByLevelAndDifficulty(levelId, difficultyId)
  if (isNewBest) saveData.value.bestScores[levelId] = { ...saveData.value.bestScores[levelId], [difficultyId]: score }
  saveData.value.lastResults = results
  persistSaveData()
  return isNewBest
}

export const useStorage = () => ({
  saveData: readonly(saveData),
  setSelectedLevel,
  setSelectedDifficulty,
  updatePlayerOptions,
  getBestScoreByLevelAndDifficulty,
  recordResults,
})
