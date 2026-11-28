<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import { IsTouchPrimary } from '../composables/inputDevice'
import { useGame } from '../composables/useGame'
import { useLandscapeRequired } from '../composables/useLandscapeRequired'
import type { GameResults } from '../core/types'
import type { DifficultyId, LevelConfig } from '../levels/types'
import FireButton from './FireButton.vue'
import Hud from './Hud.vue'
import PlayPrompt from './PlayPrompt.vue'
import ReloadButton from './ReloadButton.vue'
import RotatePrompt from './RotatePrompt.vue'

const props = defineProps<{ level: LevelConfig; difficultyId: DifficultyId }>()
const emit = defineEmits<{ finished: [results: GameResults] }>()

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')
const { gameState, requestReload, pullTrigger, releaseTrigger, pauseRound } = useGame(
  canvasRef,
  props.level,
  props.difficultyId,
  (results) => emit('finished', results),
)

// A phone turned to portrait pauses the Round under the rotate prompt; a tap resumes it once turned back.
const { isLandscapeRequired } = useLandscapeRequired()
watch(isLandscapeRequired, (isRequired) => {
  if (isRequired) pauseRound()
})

const isRunning = computed(() => gameState.value?.status === 'running')
/**
 * Loading shows the same prompt, with presses ignored until the Round's files are in.
 * A #debug camera holding the Round hides it: presses don't play there, and the dim layer would hide the view.
 */
const isPlayPromptShown = computed(() => {
  if (gameState.value?.isDebugPaused) return false
  const status = gameState.value?.status
  return status === 'loading' || status === 'ready' || status === 'paused'
})
const magazine = computed(() => gameState.value?.magazine ?? null)
// On touch, firing and a manual Reload need buttons. Mouse players use the mouse, R or right-click.
/** Only while running: the "ready" and "paused" prompts let presses through, and those must reach the canvas. */
const isFireButtonShown = computed(() => isRunning.value && IsTouchPrimary)
const isReloadButtonShown = computed(() => isRunning.value && IsTouchPrimary && magazine.value?.reload === 'manual')
/** Mouse players on a manual Magazine with something to refill: the HUD names the key. */
const isReloadKeyHintShown = computed(() => {
  const shownMagazine = magazine.value
  if (IsTouchPrimary || shownMagazine?.reload !== 'manual') return false
  return shownMagazine.status !== 'reloading' && shownMagazine.shotsLeft < shownMagazine.size
})
// No crosshair is drawn: Shots go to the screen centre under pointer lock and on touch (ADR 0008, 0009).
// Without the lock (refused, or a pen) they go under the pointer, so the system cursor stays to show where.
</script>

<template>
  <!-- Layout-only CSS: full-screen canvas with the HUD overlaid. No visual styling. -->
  <div class="game-view">
    <canvas ref="canvas" class="game-canvas" />
    <Hud v-if="gameState" class="game-hud" :state="gameState" :is-reload-key-hint-shown="isReloadKeyHintShown" />
    <ReloadButton v-if="isReloadButtonShown" :is-pulsing="magazine?.isDryFiring ?? false" @press="requestReload" />
    <FireButton v-if="isFireButtonShown" @press="pullTrigger" @release="releaseTrigger" />
    <PlayPrompt v-if="gameState && isPlayPromptShown" :status="gameState.status" />
    <RotatePrompt v-if="isLandscapeRequired" />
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
.game-hud {
  position: absolute;
  top: 0;
  left: 0;
  color: #fff;
  pointer-events: none;
}
</style>
