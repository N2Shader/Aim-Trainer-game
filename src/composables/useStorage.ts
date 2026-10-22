import { readonly, ref } from 'vue'
import type { GameResults } from '../core/types'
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

const getBestScoreByLevelId = (levelId: string): number => saveData.value.bestScores[levelId] ?? 0

/** Stores the round as last results and updates the best score. Returns true on a new best. */
const recordResults = (results: GameResults): boolean => {
  const isNewBest = results.score > getBestScoreByLevelId(results.levelId)
  if (isNewBest) saveData.value.bestScores[results.levelId] = results.score
  saveData.value.lastResults = results
  persistSaveData()
  return isNewBest
}

export const useStorage = () => ({
  saveData: readonly(saveData),
  setSelectedLevel,
  getBestScoreByLevelId,
  recordResults,
})
