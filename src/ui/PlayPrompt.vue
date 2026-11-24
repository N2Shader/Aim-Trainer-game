<script setup lang="ts">
import { computed } from 'vue'
import type { GameStatus } from '../core/types'

const props = defineProps<{ status: GameStatus }>()

const MessagesByStatus: Partial<Record<GameStatus, string>> = {
  loading: 'Loading…',
  paused: 'Paused. Click or tap to resume',
}

const message = computed(() => MessagesByStatus[props.status] ?? 'Click or tap when ready to begin')
</script>

<template>
  <!-- Layout-only CSS: a dimmed full-screen layer with the message centred. Presses go through to the canvas. -->
  <div class="play-prompt">
    <p>{{ message }}</p>
  </div>
</template>

<style scoped>
.play-prompt {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  background: rgb(0 0 0 / 60%);
  color: #fff;
  pointer-events: none;
}
</style>
