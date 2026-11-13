<script setup lang="ts">
import type { PlayerOptions } from '../storage/PlayerOptions'
import { formatVolume } from './format'

defineProps<{ options: Readonly<PlayerOptions> }>()

const emit = defineEmits<{ change: [changes: Partial<PlayerOptions>]; back: [] }>()

/** The sliders run 0..100; the save keeps volumes as 0..1. */
const SliderMax = 100

const toSliderValue = (volume: number) => Math.round(volume * SliderMax)

const readVolume = (event: Event) => Number((event.target as HTMLInputElement).value) / SliderMax

const readChecked = (event: Event) => (event.target as HTMLInputElement).checked
</script>

<template>
  <div>
    <h2>Options</h2>
    <p>
      <label>
        Music volume
        <input
          type="range"
          min="0"
          :max="SliderMax"
          step="1"
          :value="toSliderValue(options.musicVolume)"
          @input="emit('change', { musicVolume: readVolume($event) })"
        />
        {{ formatVolume(options.musicVolume) }}
      </label>
    </p>
    <p>
      <label>
        Effects volume
        <input
          type="range"
          min="0"
          :max="SliderMax"
          step="1"
          :value="toSliderValue(options.effectsVolume)"
          @input="emit('change', { effectsVolume: readVolume($event) })"
        />
        {{ formatVolume(options.effectsVolume) }}
      </label>
    </p>
    <p>
      <label>
        <input type="checkbox" :checked="options.isMuted" @change="emit('change', { isMuted: readChecked($event) })" />
        Mute
      </label>
    </p>
    <button type="button" @click="emit('back')">Back</button>
  </div>
</template>
