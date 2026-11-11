<script setup lang="ts">
// The manual Reload button. It sits above the canvas, so a press never reaches the
// Machine gun's trigger and is never a Shot. Bottom left, across from the Fire button (ADR 0009).
defineProps<{ isPulsing: boolean }>()
const emit = defineEmits<{ press: [] }>()
</script>

<template>
  <!-- Reacts on press, not on release: a thumb mid-fight has no time for a click. -->
  <button type="button" class="reload-button" :class="{ 'is-pulsing': isPulsing }" @pointerdown.prevent="emit('press')">
    Reload
  </button>
</template>

<style scoped>
/* Layout and behaviour only, until the styling ticket (16): big, reachable, and pulsing on a Dry fire. */
.reload-button {
  position: absolute;
  bottom: calc(24px + env(safe-area-inset-bottom));
  left: calc(24px + env(safe-area-inset-left));
  width: 96px;
  height: 96px;
  border-radius: 50%;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.reload-button.is-pulsing {
  animation: reload-pulse 0.5s ease-in-out infinite alternate;
}
@keyframes reload-pulse {
  to {
    transform: scale(1.15);
  }
}
/* Reduced motion: the same cue without the movement. */
@media (prefers-reduced-motion: reduce) {
  .reload-button.is-pulsing {
    animation: none;
    outline: 4px solid currentColor;
  }
}
</style>
