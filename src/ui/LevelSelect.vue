<script setup lang="ts">
import type { GameResults } from '../core/types'
import type { LevelConfig } from '../levels/types'
import { formatAccuracy } from './format'

defineProps<{
  levels: readonly LevelConfig[]
  bestScores: Readonly<Record<string, number>>
  selectedLevelId: string | null
  lastResults: Readonly<GameResults> | null
}>()

const emit = defineEmits<{ select: [levelId: string] }>()
</script>

<template>
  <div>
    <h1>Training Day</h1>
    <h2>Select level</h2>
    <ul>
      <li v-for="level in levels" :key="level.id">
        <button type="button" @click="emit('select', level.id)">
          {{ level.name }}{{ level.id === selectedLevelId ? ' (last played)' : '' }}
        </button>
        Best: {{ bestScores[level.id] ?? 0 }}
      </li>
    </ul>
    <p v-if="lastResults">
      Last run: {{ lastResults.score }} points, {{ formatAccuracy(lastResults.accuracy) }} accuracy
    </p>
  </div>
</template>
