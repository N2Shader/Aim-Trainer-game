<script setup lang="ts">
// SPIKE(01): throwaway touch aiming prototype (ticket 01). Dev server only, with
// #spike-touch in the URL. Delete src/spike/ and every SPIKE(01) once its ADR is written.
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watchPostEffect } from 'vue'
import type { SpikeTouchAccess } from '../core/types'
import { createCapturedPointer } from './CapturedPointer'
import {
  DragSensitivities,
  getSelectedSensitivity,
  SelectedAimScheme,
  SelectedSensitivityIndex,
} from './TouchSpikeSettings'

const props = defineProps<{ spikeTouch: SpikeTouchAccess | null }>()

const ReloadFlashMs = 600

const rootRef = useTemplateRef<HTMLDivElement>('root')
const reloadPressCount = ref(0)
const isReloadFlashVisible = ref(false)
let reloadFlashTimer = 0
/** Crosshair in CSS pixels relative to the canvas (the overlay covers it exactly). */
const crosshair = { x: 0, y: 0 }
const lastDragPoint = { x: 0, y: 0 }

const isDragPadScheme = computed(() => SelectedAimScheme.value === 'dragPad')
const aimSchemeLabel = computed(() => (isDragPadScheme.value ? 'drag + Fire button' : 'under finger'))

const clampToRange = (value: number, max: number) => Math.min(Math.max(value, 0), max)

const moveCrosshairTo = (x: number, y: number) => {
  const root = rootRef.value
  if (!root) return
  crosshair.x = clampToRange(x, root.clientWidth)
  crosshair.y = clampToRange(y, root.clientHeight)
  props.spikeTouch?.setAim(crosshair.x, crosshair.y)
}

const centerCrosshair = () => {
  const root = rootRef.value
  if (root) moveCrosshairTo(root.clientWidth / 2, root.clientHeight / 2)
}

/** Relative, like a trackpad: the crosshair moves by the drag delta, never jumps to the finger. */
const dragPad = createCapturedPointer({
  onPress: (event) => {
    lastDragPoint.x = event.clientX
    lastDragPoint.y = event.clientY
  },
  onDrag: (event) => {
    const sensitivity = getSelectedSensitivity()
    const deltaX = (event.clientX - lastDragPoint.x) * sensitivity
    const deltaY = (event.clientY - lastDragPoint.y) * sensitivity
    lastDragPoint.x = event.clientX
    lastDragPoint.y = event.clientY
    moveCrosshairTo(crosshair.x + deltaX, crosshair.y + deltaY)
  },
  onRelease: () => {},
})

const fireButton = createCapturedPointer({
  onPress: () => props.spikeTouch?.pullTrigger(),
  onRelease: () => props.spikeTouch?.releaseTrigger(),
})

const releaseHeldPointers = () => {
  fireButton.releaseHeldPointer()
  dragPad.releaseHeldPointer()
}

const toggleAimScheme = () => {
  releaseHeldPointers()
  SelectedAimScheme.value = isDragPadScheme.value ? 'underFinger' : 'dragPad'
}

const cycleSensitivity = () => {
  SelectedSensitivityIndex.value = (SelectedSensitivityIndex.value + 1) % DragSensitivities.length
}

/** Mock Reload: only shows it was reached. It is never a Shot (it doesn't reach the canvas). */
const handleReloadPress = () => {
  reloadPressCount.value += 1
  isReloadFlashVisible.value = true
  window.clearTimeout(reloadFlashTimer)
  reloadFlashTimer = window.setTimeout(() => {
    isReloadFlashVisible.value = false
  }, ReloadFlashMs)
}

// The drag pad starts with the crosshair centred, once the game and the overlay exist.
watchPostEffect(() => {
  if (isDragPadScheme.value && props.spikeTouch && rootRef.value) centerCrosshair()
})

onMounted(() => window.addEventListener('blur', releaseHeldPointers))

onBeforeUnmount(() => {
  window.removeEventListener('blur', releaseHeldPointers)
  window.clearTimeout(reloadFlashTimer)
  releaseHeldPointers()
})
</script>

<template>
  <!-- Layout-only CSS, plus outlines so the spike's touch areas are visible on the phone. -->
  <div ref="root" class="touch-spike">
    <div
      v-if="isDragPadScheme"
      class="drag-pad"
      @pointerdown="dragPad.handlePointerDown"
      @pointermove="dragPad.handlePointerMove"
      @pointerup="dragPad.handlePointerEnd"
      @pointercancel="dragPad.handlePointerEnd"
      @lostpointercapture="dragPad.handlePointerEnd"
    />
    <button
      v-if="isDragPadScheme"
      type="button"
      class="spike-button fire-button"
      @pointerdown="fireButton.handlePointerDown"
      @pointerup="fireButton.handlePointerEnd"
      @pointercancel="fireButton.handlePointerEnd"
      @lostpointercapture="fireButton.handlePointerEnd"
    >
      Fire
    </button>
    <button type="button" class="spike-button reload-button" @pointerdown.prevent="handleReloadPress">
      Reload ({{ reloadPressCount }})
    </button>
    <div v-if="isReloadFlashVisible" class="reload-flash">Reload reached</div>
    <div class="spike-controls">
      <button type="button" @click="toggleAimScheme">Aim: {{ aimSchemeLabel }}</button>
      <button v-if="isDragPadScheme" type="button" @click="cycleSensitivity">
        Drag ×{{ getSelectedSensitivity() }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.touch-spike {
  position: absolute;
  inset: 0;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.drag-pad {
  position: absolute;
  inset: 0;
  pointer-events: auto;
  touch-action: none;
}
.spike-button {
  position: absolute;
  bottom: calc(24px + env(safe-area-inset-bottom));
  width: 96px;
  height: 96px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: rgb(255 255 255 / 0.15);
  color: #fff;
  pointer-events: auto;
  touch-action: none;
}
.fire-button {
  right: calc(24px + env(safe-area-inset-right));
}
.reload-button {
  left: calc(24px + env(safe-area-inset-left));
}
.reload-flash {
  position: absolute;
  bottom: calc(132px + env(safe-area-inset-bottom));
  left: calc(24px + env(safe-area-inset-left));
  color: #fff;
}
.spike-controls {
  position: absolute;
  top: calc(8px + env(safe-area-inset-top));
  right: calc(8px + env(safe-area-inset-right));
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  pointer-events: auto;
  touch-action: none;
}
</style>
