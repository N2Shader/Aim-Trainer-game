import { describe, expect, it } from 'vitest'
import { isPageScrollKey } from './PageScroll'

describe('Page scroll keys', () => {
  it('blocks Space and the arrow keys on the game', () => {
    const canvas = { tagName: 'CANVAS', isContentEditable: false }
    expect([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].map((key) => isPageScrollKey(key, canvas))).toEqual([
      true,
      true,
      true,
      true,
      true,
    ])
    expect(isPageScrollKey(' ', null)).toBe(true)
  })

  it('leaves other keys alone', () => {
    expect(isPageScrollKey('r', null)).toBe(false)
    expect(isPageScrollKey('Escape', null)).toBe(false)
  })

  it('leaves Space and the arrows to buttons and fields, which use them and never scroll the page', () => {
    expect(isPageScrollKey(' ', { tagName: 'BUTTON', isContentEditable: false })).toBe(false)
    expect(isPageScrollKey('ArrowUp', { tagName: 'INPUT', isContentEditable: false })).toBe(false)
    expect(isPageScrollKey('ArrowDown', { tagName: 'SELECT', isContentEditable: false })).toBe(false)
    expect(isPageScrollKey(' ', { tagName: 'TEXTAREA', isContentEditable: false })).toBe(false)
    expect(isPageScrollKey(' ', { tagName: 'DIV', isContentEditable: true })).toBe(false)
  })
})
