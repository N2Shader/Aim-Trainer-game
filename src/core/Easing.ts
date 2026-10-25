// Easing curves by name, so Level JSON can pick one. Each maps progress 0..1 to 0..1.

import type { EasingName } from '../levels/types'

export const Easings: Readonly<Record<EasingName, (progress: number) => number>> = {
  linear: (progress) => progress,
  easeInQuad: (progress) => progress ** 2,
  easeOutQuad: (progress) => 1 - (1 - progress) ** 2,
  easeInOutQuad: (progress) => (progress < 0.5 ? 2 * progress ** 2 : 1 - (-2 * progress + 2) ** 2 / 2),
  easeInCubic: (progress) => progress ** 3,
  easeOutCubic: (progress) => 1 - (1 - progress) ** 3,
  easeInOutCubic: (progress) => (progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2),
  easeInOutSine: (progress) => -(Math.cos(Math.PI * progress) - 1) / 2,
}

export const EasingNames = Object.keys(Easings) as EasingName[]
