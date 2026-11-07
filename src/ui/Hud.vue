<script setup lang="ts">
import { computed } from 'vue'
import { getAccuracy } from '../core/Scoring'
import type { GameState } from '../core/types'
import { formatAccuracy, formatMagazine } from './format'

const props = defineProps<{
  state: GameState
  /** Ends the Magazine line with the reload key, for mouse players on a manual Magazine. */
  isReloadKeyHintShown: boolean
}>()

const accuracyText = computed(() => formatAccuracy(getAccuracy(props.state.hits, props.state.shots)))
</script>

<template>
  <div>
    <div>Score: {{ state.score }}</div>
    <div>Time: {{ Math.ceil(state.timeLeft) }}s</div>
    <div>Accuracy: {{ accuracyText }} ({{ state.hits }}/{{ state.shots }})</div>
    <div v-if="state.magazine">
      Magazine: {{ formatMagazine(state.magazine) }}<template v-if="isReloadKeyHintShown"> · R to reload</template>
    </div>
  </div>
</template>
