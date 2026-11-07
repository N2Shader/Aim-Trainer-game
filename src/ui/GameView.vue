<script setup lang="ts">
import { computed, defineAsyncComponent, useTemplateRef } from 'vue'
import { useGame } from '../composables/useGame'
import type { GameResults } from '../core/types'
import type { DifficultyId, LevelConfig } from '../levels/types'
import Hud from './Hud.vue'
import PlayPrompt from './PlayPrompt.vue'
import ReloadButton from './ReloadButton.vue'

const props = defineProps<{ level: LevelConfig; difficultyId: DifficultyId }>()
const emit = defineEmits<{ finished: [results: GameResults] }>()

// SPIKE(01): touch aiming spike overlay, dev server only, with #spike-touch in the URL.
// Builds replace DEV with false, which drops src/spike/ from the bundle.
const TouchSpike =
  import.meta.env.DEV && window.location.hash === '#spike-touch'
    ? defineAsyncComponent(() => import('../spike/TouchSpike.vue'))
    : null

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')
const { gameState, aimPosition, requestReload, spikeTouch } = useGame(
  canvasRef,
  props.level,
  props.difficultyId,
  (results) => emit('finished', results),
)

const isRunning = computed(() => gameState.value?.status === 'running')
const isAwaitingPress = computed(() => gameState.value?.status === 'ready' || gameState.value?.status === 'paused')
const isPointerLocked = computed(() => gameState.value?.isPointerLocked ?? false)
const magazine = computed(() => gameState.value?.magazine ?? null)
/** Phones and tablets of any size: their main input is touch, so a manual Reload needs a button. Mouse players use R or right-click. */
const IsTouchPrimary = window.matchMedia('(pointer: coarse)').matches
/** Only while running: the "ready" and "paused" prompts let presses through, and those must reach the canvas. */
const isReloadButtonShown = computed(() => isRunning.value && IsTouchPrimary && magazine.value?.reload === 'manual')
/** Mouse players on a manual Magazine with something to refill: the HUD names the key. */
const isReloadKeyHintShown = computed(() => {
  const shownMagazine = magazine.value
  if (IsTouchPrimary || shownMagazine?.reload !== 'manual') return false
  return shownMagazine.status !== 'reloading' && shownMagazine.shotsLeft < shownMagazine.size
})

/** Pointer-locked, the crosshair is the screen centre (ADR 0008); otherwise it follows the pointer. */
const crosshairStyle = computed(() => {
  if (isPointerLocked.value) return { left: '50%', top: '50%' }
  return aimPosition.value ? { transform: `translate(${aimPosition.value.x}px, ${aimPosition.value.y}px)` } : undefined
})
const isCrosshairShown = computed(() => isRunning.value && (isPointerLocked.value || aimPosition.value !== null))
</script>

<template>
  <!-- Layout-only CSS: full-screen canvas with HUD/crosshair overlaid. No visual styling. -->
  <div class="game-view">
    <canvas ref="canvas" class="game-canvas" :class="{ 'is-running': isRunning }" />
    <component :is="TouchSpike" v-if="TouchSpike" :spike-touch="spikeTouch" />
    <Hud v-if="gameState" class="game-hud" :state="gameState" :is-reload-key-hint-shown="isReloadKeyHintShown" />
    <ReloadButton v-if="isReloadButtonShown" :is-pulsing="magazine?.isDryFiring ?? false" @press="requestReload" />
    <div v-if="isCrosshairShown" class="crosshair" :style="crosshairStyle"><span>+</span></div>
    <PlayPrompt v-if="gameState && isAwaitingPress" :status="gameState.status" />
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
}
.game-canvas.is-running {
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
