<script setup lang="ts">
import type { GameResults } from '../core/types'
import { Difficulties, getDifficultyNameById } from '../levels/Difficulty'
import type { DifficultyId, LevelConfig } from '../levels/types'
import type { BestScoresByDifficulty } from '../storage/SaveData'
import { formatAccuracy } from './format'

defineProps<{
  levels: readonly LevelConfig[]
  bestScores: Readonly<Record<string, Readonly<BestScoresByDifficulty>>>
  selectedLevelId: string | null
  selectedDifficultyId: DifficultyId
  lastResults: Readonly<GameResults> | null
}>()

const emit = defineEmits<{
  select: [levelId: string]
  selectDifficulty: [difficultyId: DifficultyId]
  showOptions: []
}>()
</script>

<template>
  <div>
    <h1>Training Day</h1>
    <fieldset>
      <legend>Difficulty</legend>
      <label v-for="difficulty in Difficulties" :key="difficulty.id">
        <input
          type="radio"
          name="difficulty"
          :value="difficulty.id"
          :checked="difficulty.id === selectedDifficultyId"
          @change="emit('selectDifficulty', difficulty.id)"
        />
        {{ difficulty.name }}
      </label>
    </fieldset>
    <h2>Select level</h2>
    <ul>
      <li v-for="level in levels" :key="level.id">
        <button type="button" @click="emit('select', level.id)">
          {{ level.name }}{{ level.id === selectedLevelId ? ' (last played)' : '' }}
        </button>
        Best: {{ bestScores[level.id]?.[selectedDifficultyId] ?? 0 }}
      </li>
    </ul>
    <p v-if="lastResults">
      Last Round: {{ lastResults.score }} points on {{ getDifficultyNameById(lastResults.difficultyId) }},
      {{ formatAccuracy(lastResults.accuracy) }} accuracy
    </p>
    <button type="button" @click="emit('showOptions')">Options</button>
  </div>
</template>
