<script setup lang="ts">
import { defineAsyncComponent, ref, shallowRef } from 'vue'
import { useStorage } from './composables/useStorage'
import type { GameResults } from './core/types'
import { getLevelById, getOpeningLevelId, Levels } from './levels'
import { getNextDifficultyId, resolveLevelConfig } from './levels/Difficulty'
import type { DifficultyId, LevelConfig } from './levels/types'
import { Poki } from './platform/poki'
import LevelSelect from './ui/LevelSelect.vue'
import Options from './ui/Options.vue'
import Results from './ui/Results.vue'

// Lazy: three.js + core are their own chunk, kept out of the menu code.
const GameView = defineAsyncComponent(() => import('./ui/GameView.vue'))

type Screen = 'levelSelect' | 'game' | 'results' | 'options'
/** The menus the Options screen opens from, and goes back to. */
type OptionsOpener = 'levelSelect' | 'results'

/** A Round to play: the Level resolved for its Difficulty. */
interface ActiveRound {
  levelId: string
  difficultyId: DifficultyId
  level: LevelConfig
}

const {
  saveData,
  setSelectedLevel,
  setSelectedDifficulty,
  updatePlayerOptions,
  getBestScoreByLevelAndDifficulty,
  recordResults,
} = useStorage()

const screen = ref<Screen>('game')
const optionsOpener = ref<OptionsOpener>('levelSelect')
const activeRound = shallowRef<ActiveRound | null>(null)
const lastRound = shallowRef<{ results: GameResults; isNewBest: boolean } | null>(null)
/** Bumped on every start so restarts always remount a fresh game. */
const roundId = ref(0)

const startRound = (levelId: string, difficultyId: DifficultyId) => {
  const level = getLevelById(levelId)
  if (!level) return
  setSelectedLevel(levelId)
  setSelectedDifficulty(difficultyId)
  activeRound.value = { levelId, difficultyId, level: resolveLevelConfig(level, difficultyId) }
  roundId.value += 1
  screen.value = 'game'
}

/** While true, the menu's buttons do nothing: the player waits for the ad, and only one Round starts after it. */
let isAdBreakRunning = false

/**
 * Every Round but the opening one: Poki's ad break first (gameplayStop → commercialBreak → gameplayStart).
 * The previous Game is already gone, so nothing plays under the ad; the session audio is muted meanwhile.
 */
const startRoundAfterAdBreak = async (levelId: string, difficultyId: DifficultyId) => {
  if (isAdBreakRunning) return
  isAdBreakRunning = true
  await Poki.commercialBreak()
  isAdBreakRunning = false
  startRound(levelId, difficultyId)
}

const startRoundOnSelectedDifficulty = (levelId: string) => {
  void startRoundAfterAdBreak(levelId, saveData.value.selectedDifficultyId)
}

const handleRoundFinished = (results: GameResults) => {
  lastRound.value = { results, isNewBest: recordResults(results) }
  screen.value = 'results'
}

const restartRound = () => {
  if (activeRound.value) void startRoundAfterAdBreak(activeRound.value.levelId, activeRound.value.difficultyId)
}

const startRoundOnNextDifficulty = () => {
  const nextDifficultyId = activeRound.value && getNextDifficultyId(activeRound.value.difficultyId)
  if (activeRound.value && nextDifficultyId) void startRoundAfterAdBreak(activeRound.value.levelId, nextDifficultyId)
}

const showLevelSelect = () => {
  if (!isAdBreakRunning) screen.value = 'levelSelect'
}

// Options are reachable from the menus only, never mid-Round.
const showOptionsFrom = (opener: OptionsOpener) => {
  if (isAdBreakRunning) return
  optionsOpener.value = opener
  screen.value = 'options'
}

const closeOptions = () => {
  screen.value = optionsOpener.value
}

const selectDifficulty = (difficultyId: DifficultyId) => {
  if (!isAdBreakRunning) setSelectedDifficulty(difficultyId)
}

// Poki: get into play fast, so the game opens straight into a Round, never on level select.
startRound(getOpeningLevelId(saveData.value.selectedLevelId), saveData.value.selectedDifficultyId)
</script>

<template>
  <LevelSelect
    v-if="screen === 'levelSelect'"
    :levels="Levels"
    :best-scores="saveData.bestScores"
    :selected-level-id="saveData.selectedLevelId"
    :selected-difficulty-id="saveData.selectedDifficultyId"
    :last-results="saveData.lastResults"
    @select="startRoundOnSelectedDifficulty"
    @select-difficulty="selectDifficulty"
    @show-options="showOptionsFrom('levelSelect')"
  />
  <GameView
    v-else-if="screen === 'game' && activeRound"
    :key="roundId"
    :level="activeRound.level"
    :difficulty-id="activeRound.difficultyId"
    @finished="handleRoundFinished"
  />
  <Results
    v-else-if="screen === 'results' && lastRound"
    :results="lastRound.results"
    :best-score="getBestScoreByLevelAndDifficulty(lastRound.results.levelId, lastRound.results.difficultyId)"
    :is-new-best="lastRound.isNewBest"
    @restart="restartRound"
    @try-harder="startRoundOnNextDifficulty"
    @back="showLevelSelect"
    @show-options="showOptionsFrom('results')"
  />
  <Options
    v-else-if="screen === 'options'"
    :options="saveData.options"
    @change="updatePlayerOptions"
    @back="closeOptions"
  />
</template>
