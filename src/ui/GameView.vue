<script setup lang="ts">
import { computed, defineAsyncComponent, useTemplateRef } from 'vue'
import { useGame } from '../composables/useGame'
import type { GameResults } from '../core/types'
import type { DifficultyId, LevelConfig } from '../levels/types'
import Hud from './Hud.vue'

const props = defineProps<{ level: LevelConfig; difficultyId: DifficultyId }>()
const emit = defineEmits<{ finished: [results: GameResults] }>()

// SPIKE(01): touch aiming spike overlay, dev server only, with #spike-touch in the URL.
// Builds replace DEV with false, which drops src/spike/ from the bundle.
const TouchSpike =
  import.meta.env.DEV && window.location.hash === '#spike-touch'
    ? defineAsyncComponent(() => import('../spike/TouchSpike.vue'))
    : null

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')
const { gameState, aimPosition, spikeTouch } = useGame(canvasRef, props.level, props.difficultyId, (results) =>
  emit('finished', results),
)

const crosshairStyle = computed(() =>
  aimPosition.value ? { transform: `translate(${aimPosition.value.x}px, ${aimPosition.value.y}px)` } : undefined,
)
</script>

<template>
  <!-- Layout-only CSS: full-screen canvas with HUD/crosshair overlaid. No visual styling. -->
  <div class="game-view">
    <canvas ref="canvas" class="game-canvas" />
    <component :is="TouchSpike" v-if="TouchSpike" :spike-touch="spikeTouch" />
    <Hud v-if="gameState" class="game-hud" :state="gameState" />
    <div v-if="aimPosition" class="crosshair" :style="crosshairStyle"><span>+</span></div>
  </div>
</template>

<style scoped>
.game-view {
  position: fixed;
  inset: 0;
}
.game-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: none;
}
.game-hud {
  position: absolute;
  top: 0;
  left: 0;
  color: #fff;
  pointer-events: none;
}
.crosshair {
  position: absolute;
  top: 0;
  left: 0;
  color: #fff;
  pointer-events: none;
}
.crosshair span {
  display: block;
  transform: translate(-50%, -50%);
}
</style>
