<script setup lang="ts">
import type { GameResults } from '../core/types'
import { formatAccuracy } from './format'

defineProps<{
  results: GameResults
  bestScore: number
  isNewBest: boolean
}>()

const emit = defineEmits<{ restart: []; back: [] }>()
</script>

<template>
  <div>
    <h2>Time's up</h2>
    <p>Score: {{ results.score }}{{ isNewBest ? ' (new best!)' : '' }}</p>
    <p>Accuracy: {{ formatAccuracy(results.accuracy) }} ({{ results.hits }}/{{ results.shots }})</p>
    <p>Best: {{ bestScore }}</p>
    <button type="button" @click="emit('restart')">Restart</button>
    <button type="button" @click="emit('back')">Level select</button>
  </div>
</template>
