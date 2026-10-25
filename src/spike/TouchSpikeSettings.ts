// SPIKE(01): touch aiming spike settings. Module-level, so they survive Retry; a page reload resets them.

import { ref } from 'vue'

/** underFinger: hold the canvas to aim and fire (the current game). dragPad: drag to move the crosshair, hold Fire to shoot. */
export type AimScheme = 'underFinger' | 'dragPad'

/** Crosshair pixels moved per pixel of finger drag. */
export const DragSensitivities = [1, 1.5, 2] as const

export const SelectedAimScheme = ref<AimScheme>('underFinger')
export const SelectedSensitivityIndex = ref(0)

export const getSelectedSensitivity = () => DragSensitivities[SelectedSensitivityIndex.value] ?? 1
