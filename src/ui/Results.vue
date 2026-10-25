<script setup lang="ts">
import type { GameResults } from '../core/types'
import { getDifficultyNameById } from '../levels/Difficulty'
import { formatAccuracy, formatTimeLeft } from './format'

defineProps<{
  results: GameResults
  bestScore: number
  isNewBest: boolean
}>()

const emit = defineEmits<{ restart: []; back: [] }>()
</script>

<template>
  <div>
    <h2>{{ results.timeLeft > 0 ? 'All Sections Cleared' : "Time's up" }}</h2>
    <p>Difficulty: {{ getDifficultyNameById(results.difficultyId) }}</p>
    <p>Score: {{ results.score }}{{ isNewBest ? ' (new best!)' : '' }}</p>
    <p>Time left: {{ formatTimeLeft(results.timeLeft) }}</p>
    <p>Accuracy: {{ formatAccuracy(results.accuracy) }} ({{ results.hits }}/{{ results.shots }})</p>
    <p>Best: {{ bestScore }}</p>
    <button type="button" @click="emit('restart')">Restart</button>
    <button type="button" @click="emit('back')">Level select</button>
  </div>
</template>
