<script setup lang="ts">
// Phones play in landscape only (ADR 0009): in portrait this covers the game,
// so no press reaches the canvas, and GameView pauses a running Round.
</script>

<template>
  <!-- Layout-only CSS: an opaque full-screen layer with the message centred. It takes every press. -->
  <div class="rotate-prompt" role="alert">
    <p>Please turn your phone sideways to play</p>
  </div>
</template>

<style scoped>
.rotate-prompt {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  text-align: center;
  background: #000;
  color: #fff;
  touch-action: none;
}
</style>
