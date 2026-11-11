<script setup lang="ts">
// The touch Fire button (ADR 0009): holding it holds the Machine gun's trigger,
// while the other thumb drags the canvas to turn the view. It sits above the
// canvas, so its touch never turns the view. Bottom right, across from Reload.
const emit = defineEmits<{ press: []; release: [] }>()

/** The finger holding the button; a second finger on it changes nothing. */
let heldPointerId: number | null = null

const handlePointerDown = (event: PointerEvent) => {
  if (heldPointerId !== null) return
  heldPointerId = event.pointerId
  // Keeps the hold when the thumb slides off the button.
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  emit('press')
}

const handlePointerEnd = (event: PointerEvent) => {
  if (event.pointerId !== heldPointerId) return
  heldPointerId = null
  emit('release')
}
</script>

<template>
  <button
    type="button"
    class="fire-button"
    @pointerdown.prevent="handlePointerDown"
    @pointerup="handlePointerEnd"
    @pointercancel="handlePointerEnd"
    @lostpointercapture="handlePointerEnd"
    @contextmenu.prevent
  >
    Fire
  </button>
</template>

<style scoped>
/* Layout and behaviour only, until the styling ticket (16): big and reachable by the right thumb. */
.fire-button {
  position: absolute;
  bottom: calc(24px + env(safe-area-inset-bottom));
  right: calc(24px + env(safe-area-inset-right));
  width: 112px;
  height: 112px;
  border-radius: 50%;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
</style>
