<script setup lang="ts">
import { computed } from 'vue'
import { getAccuracy } from '../core/Scoring'
import type { GameState } from '../core/types'
import { formatAccuracy } from './format'

const props = defineProps<{ state: GameState }>()

const accuracyText = computed(() => formatAccuracy(getAccuracy(props.state.hits, props.state.shots)))
</script>

<template>
  <div>
    <div>Score: {{ state.score }}</div>
    <div>Time: {{ Math.ceil(state.timeLeft) }}s</div>
    <div>Accuracy: {{ accuracyText }} ({{ state.hits }}/{{ state.shots }})</div>
  </div>
</template>
