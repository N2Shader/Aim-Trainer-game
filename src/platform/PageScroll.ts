// Poki embeds the game in an iframe on a scrolling page: Space, the arrow keys and the
// mouse wheel must not scroll that page while the player plays (Poki's own snippet
// blocks them on `window`). Buttons and fields keep their keys: Space presses a focused
// button and the arrows move in a field, and neither scrolls the page.

const PageScrollKeys: ReadonlySet<string> = new Set([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
const KeyUsingTags: ReadonlySet<string> = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'])

/** The parts of a key event's target this check reads; an HTMLElement fits. */
export interface KeyTarget {
  tagName: string
  isContentEditable: boolean
}

const isKeyUsingTarget = (target: KeyTarget | null) =>
  target !== null && (KeyUsingTags.has(target.tagName) || target.isContentEditable)

/** True when the key would scroll the parent page and no focused control needs it. */
export const isPageScrollKey = (key: string, target: KeyTarget | null) =>
  PageScrollKeys.has(key) && !isKeyUsingTarget(target)

const blockPageScrollKey = (event: KeyboardEvent) => {
  const target = event.target instanceof HTMLElement ? event.target : null
  if (isPageScrollKey(event.key, target)) event.preventDefault()
}

const blockWheelScroll = (event: WheelEvent) => event.preventDefault()

/** For the whole session: the page never scrolls, so there is nothing to undo. */
export const preventParentPageScroll = () => {
  window.addEventListener('keydown', blockPageScrollKey)
  // Not passive, or preventDefault is ignored.
  window.addEventListener('wheel', blockWheelScroll, { passive: false })
}
