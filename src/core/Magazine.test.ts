import { describe, expect, it, vi } from 'vitest'
import { createMagazine } from './Magazine'
import type { Magazine } from './Magazine'
import type { MagazineConfig } from '../levels/types'

const AutomaticConfig: MagazineConfig = { size: 3, reload: 'automatic', reloadDelay: 0.5, reloadSeconds: 2 }
const ManualConfig: MagazineConfig = { size: 3, reload: 'manual', reloadSeconds: 2 }

const spendShots = (magazine: Magazine, shotCount: number) => {
  for (let shot = 0; shot < shotCount; shot++) magazine.spendShot()
}

describe('Magazine', () => {
  describe('with no config (unlimited Shots)', () => {
    it('can always fire and has nothing to show', () => {
      const magazine = createMagazine(undefined)
      spendShots(magazine, 1000)
      expect(magazine.canFire()).toBe(true)
      expect(magazine.getSnapshot()).toBeNull()
    })

    it('has nothing to reload', () => {
      const onReloadStart = vi.fn()
      const magazine = createMagazine(undefined, { onReloadStart })
      magazine.spendShot()
      magazine.requestReload()
      magazine.update(10)
      expect(onReloadStart).not.toHaveBeenCalled()
      expect(magazine.canFire()).toBe(true)
    })
  })

  it('starts full and counts down with each Shot', () => {
    const magazine = createMagazine(ManualConfig)
    expect(magazine.getSnapshot()).toEqual({ shotsLeft: 3, size: 3, status: 'ready', reload: 'manual' })
    magazine.spendShot()
    expect(magazine.getSnapshot()).toMatchObject({ shotsLeft: 2, status: 'ready' })
    expect(magazine.canFire()).toBe(true)
  })

  it('cannot fire once its last Shot is spent', () => {
    const magazine = createMagazine(ManualConfig)
    spendShots(magazine, 3)
    expect(magazine.canFire()).toBe(false)
    expect(magazine.getSnapshot()).toMatchObject({ shotsLeft: 0, status: 'empty' })
  })

  describe('automatic Reload', () => {
    it('waits the reload delay once empty, then reloads', () => {
      const magazine = createMagazine(AutomaticConfig)
      spendShots(magazine, 3)
      magazine.update(0.4)
      expect(magazine.getSnapshot()?.status).toBe('empty')
      magazine.update(0.2)
      expect(magazine.getSnapshot()?.status).toBe('reloading')
      expect(magazine.canFire()).toBe(false)
    })

    it('refills when the Reload ends', () => {
      const magazine = createMagazine(AutomaticConfig)
      spendShots(magazine, 3)
      magazine.update(0.5)
      magazine.update(1.9)
      expect(magazine.canFire()).toBe(false)
      magazine.update(0.2)
      expect(magazine.canFire()).toBe(true)
      expect(magazine.getSnapshot()).toMatchObject({ shotsLeft: 3, status: 'ready' })
    })

    it('does not reload while Shots are left', () => {
      const magazine = createMagazine(AutomaticConfig)
      spendShots(magazine, 2)
      magazine.update(10)
      expect(magazine.getSnapshot()).toMatchObject({ shotsLeft: 1, status: 'ready' })
    })

    it('lets the player skip the reload delay', () => {
      const magazine = createMagazine(AutomaticConfig)
      spendShots(magazine, 3)
      magazine.requestReload()
      expect(magazine.getSnapshot()?.status).toBe('reloading')
    })

    it('lets the player reload early', () => {
      const magazine = createMagazine(AutomaticConfig)
      magazine.spendShot()
      magazine.requestReload()
      expect(magazine.getSnapshot()?.status).toBe('reloading')
    })
  })

  describe('manual Reload', () => {
    it('stays empty until the player reloads', () => {
      const magazine = createMagazine(ManualConfig)
      spendShots(magazine, 3)
      magazine.update(60)
      expect(magazine.getSnapshot()).toMatchObject({ shotsLeft: 0, status: 'empty' })
      magazine.requestReload()
      expect(magazine.getSnapshot()?.status).toBe('reloading')
      magazine.update(2)
      expect(magazine.getSnapshot()).toMatchObject({ shotsLeft: 3, status: 'ready' })
    })

    it('cannot fire during a Reload of a partly used Magazine, which keeps its count until the refill', () => {
      const magazine = createMagazine(ManualConfig)
      magazine.spendShot()
      magazine.requestReload()
      expect(magazine.canFire()).toBe(false)
      expect(magazine.getSnapshot()).toMatchObject({ shotsLeft: 2, status: 'reloading' })
    })

    it('has nothing to refill when full', () => {
      const onReloadStart = vi.fn()
      const magazine = createMagazine(ManualConfig, { onReloadStart })
      magazine.requestReload()
      expect(onReloadStart).not.toHaveBeenCalled()
      expect(magazine.getSnapshot()?.status).toBe('ready')
    })

    it('does not restart a Reload already under way', () => {
      const onReloadStart = vi.fn()
      const magazine = createMagazine(ManualConfig, { onReloadStart })
      magazine.spendShot()
      magazine.requestReload()
      magazine.update(1.5)
      magazine.requestReload()
      magazine.update(0.6)
      expect(onReloadStart).toHaveBeenCalledTimes(1)
      expect(magazine.getSnapshot()?.status).toBe('ready')
    })
  })

  it('reports when a Reload starts, with its length, and when it ends', () => {
    const onReloadStart = vi.fn()
    const onReloadEnd = vi.fn()
    const magazine = createMagazine(AutomaticConfig, { onReloadStart, onReloadEnd })
    spendShots(magazine, 3)
    magazine.update(0.5)
    expect(onReloadStart).toHaveBeenCalledExactlyOnceWith(2)
    expect(onReloadEnd).not.toHaveBeenCalled()
    magazine.update(2)
    expect(onReloadEnd).toHaveBeenCalledOnce()
  })

  it('reloads again after being emptied a second time', () => {
    const onReloadStart = vi.fn()
    const magazine = createMagazine(AutomaticConfig, { onReloadStart })
    spendShots(magazine, 3)
    magazine.update(0.5)
    magazine.update(2)
    spendShots(magazine, 3)
    magazine.update(0.5)
    expect(onReloadStart).toHaveBeenCalledTimes(2)
  })
})
