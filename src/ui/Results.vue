<script setup lang="ts">
import { computed } from 'vue'
import type { GameResults } from '../core/types'
import { getDifficultyNameById, getNextDifficultyId } from '../levels/Difficulty'
import { formatAccuracy, formatTimeLeft } from './format'

const props = defineProps<{
  results: GameResults
  bestScore: number
  isNewBest: boolean
}>()

const emit = defineEmits<{ restart: []; tryHarder: []; back: []; showOptions: [] }>()

const nextDifficultyId = computed(() => getNextDifficultyId(props.results.difficultyId))
</script>

<template>
  <div>
    <h2>{{ results.timeLeft > 0 ? 'All Sections Cleared' : "Time's up" }}</h2>
    <p>Difficulty: {{ getDifficultyNameById(results.difficultyId) }}</p>
    <p>Score: {{ results.score }}{{ isNewBest ? ' (new best!)' : '' }}</p>
    <p>Time left: {{ formatTimeLeft(results.timeLeft) }}</p>
    <p>Accuracy: {{ formatAccuracy(results.accuracy) }} ({{ results.hits }}/{{ results.shots }})</p>
    <p>Best: {{ bestScore }}</p>
    <button type="button" @click="emit('restart')">Retry</button>
    <button v-if="nextDifficultyId" type="button" @click="emit('tryHarder')">
      Try Harder ({{ getDifficultyNameById(nextDifficultyId) }})
    </button>
    <button type="button" @click="emit('back')">Levels</button>
    <button type="button" @click="emit('showOptions')">Options</button>
  </div>
</template>
