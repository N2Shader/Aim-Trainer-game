import { onBeforeUnmount, readonly, ref } from 'vue'

/**
 * A phone held in portrait (ADR 0009): a touch screen narrower than a small
 * tablet. Tablets stay playable in both orientations, and a narrow desktop
 * window (a fine pointer) is never blocked.
 */
const PortraitPhoneQuery = '(orientation: portrait) and (max-width: 599px) and (pointer: coarse)'

/** True while the device must be turned to landscape to play; follows rotation. */
export const useLandscapeRequired = () => {
  const portraitPhoneMedia = window.matchMedia(PortraitPhoneQuery)
  const isLandscapeRequired = ref(portraitPhoneMedia.matches)

  const handleOrientationChange = (event: MediaQueryListEvent) => {
    isLandscapeRequired.value = event.matches
  }

  portraitPhoneMedia.addEventListener('change', handleOrientationChange)
  onBeforeUnmount(() => portraitPhoneMedia.removeEventListener('change', handleOrientationChange))

  return { isLandscapeRequired: readonly(isLandscapeRequired) }
}
