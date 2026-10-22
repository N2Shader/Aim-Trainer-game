<script setup lang="ts">
import { defineAsyncComponent, ref, shallowRef } from 'vue'
import { useStorage } from './composables/useStorage'
import type { GameResults } from './core/types'
import { getLevelById, Levels } from './levels'
import type { LevelConfig } from './levels/types'
import LevelSelect from './ui/LevelSelect.vue'
import Results from './ui/Results.vue'

// Lazy: three.js + core load only when a level starts, so the menu loads first.
const GameView = defineAsyncComponent(() => import('./ui/GameView.vue'))

type Screen = 'levelSelect' | 'game' | 'results'

const { saveData, setSelectedLevel, getBestScoreByLevelId, recordResults } = useStorage()

const screen = ref<Screen>('levelSelect')
const activeLevel = shallowRef<LevelConfig | null>(null)
const lastRound = shallowRef<{ results: GameResults; isNewBest: boolean } | null>(null)
/** Bumped on every start so restarts always remount a fresh game. */
const roundId = ref(0)

const startLevel = (levelId: string) => {
  const level = getLevelById(levelId)
  if (!level) return
  setSelectedLevel(levelId)
  activeLevel.value = level
  roundId.value += 1
  screen.value = 'game'
}

const handleRoundFinished = (results: GameResults) => {
  lastRound.value = { results, isNewBest: recordResults(results) }
  screen.value = 'results'
}

const restartLevel = () => {
  if (activeLevel.value) startLevel(activeLevel.value.id)
}
</script>

<template>
  <LevelSelect
    v-if="screen === 'levelSelect'"
    :levels="Levels"
    :best-scores="saveData.bestScores"
    :selected-level-id="saveData.selectedLevelId"
    :last-results="saveData.lastResults"
    @select="startLevel"
  />
  <GameView
    v-else-if="screen === 'game' && activeLevel"
    :key="roundId"
    :level="activeLevel"
    @finished="handleRoundFinished"
  />
  <Results
    v-else-if="screen === 'results' && lastRound"
    :results="lastRound.results"
    :best-score="getBestScoreByLevelId(lastRound.results.levelId)"
    :is-new-best="lastRound.isNewBest"
    @restart="restartLevel"
    @back="screen = 'levelSelect'"
  />
</template>
