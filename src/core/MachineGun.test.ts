import { describe, expect, it, vi } from 'vitest'
import type { WeaponConfig } from '../levels/types'
import { createMachineGun } from './MachineGun'
import type { MachineGun } from './MachineGun'

const FixedStep = 1 / 60
const ManualWeapon: WeaponConfig = { fireRate: 10, magazine: { size: 3, reload: 'manual', reloadSeconds: 1 } }
const AutomaticWeapon: WeaponConfig = {
  fireRate: 10,
  magazine: { size: 3, reload: 'automatic', reloadDelay: 0.25, reloadSeconds: 1 },
}

/** Advances the gun `stepCount` fixed steps and returns how many Shots it fired. */
const countShotsOverSteps = (gun: MachineGun, stepCount: number, stepSeconds = FixedStep) => {
  let shotCount = 0
  for (let step = 0; step < stepCount; step++) {
    if (gun.update(stepSeconds)) shotCount += 1
  }
  return shotCount
}

describe('MachineGun', () => {
  it('fires fireRate Shots per second while the trigger is held', () => {
    const gun = createMachineGun({ fireRate: 10 })
    gun.pullTrigger()
    expect(countShotsOverSteps(gun, 60)).toBe(10)
  })

  it('stops firing when the trigger is released', () => {
    const gun = createMachineGun({ fireRate: 10 })
    gun.pullTrigger()
    countShotsOverSteps(gun, 30)
    gun.releaseTrigger()
    expect(countShotsOverSteps(gun, 60)).toBe(0)
  })

  it('does not burst when the trigger is pulled after resting', () => {
    const gun = createMachineGun({ fireRate: 10 })
    countShotsOverSteps(gun, 120)
    gun.pullTrigger()
    expect(countShotsOverSteps(gun, 60)).toBe(10)
  })

  it('fires one Shot on a long step and does not catch up afterwards', () => {
    const gun = createMachineGun({ fireRate: 10 })
    gun.pullTrigger()
    expect(gun.update(0.5)).toBe(true)
    // 5 steps is under one 0.1 s shot interval: no catch-up Shots.
    expect(countShotsOverSteps(gun, 5)).toBe(0)
  })

  it('keeps the fire rate through a long frame run as clamped fixed steps', () => {
    const gun = createMachineGun({ fireRate: 10 })
    gun.pullTrigger()
    // GameLoop clamps a long frame to 0.25 s and runs it as 15 fixed steps.
    expect(countShotsOverSteps(gun, 15)).toBe(3)
  })

  it('fires one Shot for a tap shorter than a step', () => {
    const gun = createMachineGun({ fireRate: 10 })
    gun.pullTrigger()
    gun.releaseTrigger()
    expect(countShotsOverSteps(gun, 60)).toBe(1)
  })

  it('never fires faster than fireRate, even when tapped every step', () => {
    const gun = createMachineGun({ fireRate: 10 })
    let shotCount = 0
    for (let step = 0; step < 60; step++) {
      gun.pullTrigger()
      gun.releaseTrigger()
      if (gun.update(FixedStep)) shotCount += 1
    }
    expect(shotCount).toBe(10)
  })

  describe('with unlimited Shots', () => {
    it('never Dry fires and has no Magazine to show', () => {
      const onDryFire = vi.fn()
      const gun = createMachineGun({ fireRate: 10 }, { onDryFire })
      gun.pullTrigger()
      expect(countShotsOverSteps(gun, 600)).toBe(100)
      gun.requestReload()
      expect(countShotsOverSteps(gun, 60)).toBe(10)
      expect(onDryFire).not.toHaveBeenCalled()
      expect(gun.getMagazineSnapshot()).toBeNull()
    })
  })

  describe('with a Magazine', () => {
    it('stops at the Magazine size: an empty Magazine fires no more Shots', () => {
      const gun = createMachineGun(ManualWeapon)
      gun.pullTrigger()
      expect(countShotsOverSteps(gun, 600)).toBe(3)
      expect(gun.getMagazineSnapshot()).toMatchObject({ shotsLeft: 0, status: 'empty' })
    })

    it('Dry fires once while the trigger stays held, not at the fire rate', () => {
      const onDryFire = vi.fn()
      const gun = createMachineGun(ManualWeapon, { onDryFire })
      gun.pullTrigger()
      countShotsOverSteps(gun, 600)
      expect(onDryFire).toHaveBeenCalledOnce()
    })

    it('does not Dry fire when the trigger is released on the last Shot', () => {
      const onDryFire = vi.fn()
      const gun = createMachineGun(ManualWeapon, { onDryFire })
      gun.pullTrigger()
      // The third Shot is at 0.2 s (step 13 or 14); the next try would be at 0.3 s (step 19 or 20).
      countShotsOverSteps(gun, 16)
      gun.releaseTrigger()
      countShotsOverSteps(gun, 60)
      expect(gun.getMagazineSnapshot()?.shotsLeft).toBe(0)
      expect(onDryFire).not.toHaveBeenCalled()
    })

    it('Dry fires once for each new pull on an empty Magazine', () => {
      const onDryFire = vi.fn()
      const gun = createMachineGun(ManualWeapon, { onDryFire })
      gun.pullTrigger()
      countShotsOverSteps(gun, 60)
      gun.releaseTrigger()
      gun.pullTrigger()
      gun.releaseTrigger()
      countShotsOverSteps(gun, 60)
      gun.pullTrigger()
      gun.releaseTrigger()
      countShotsOverSteps(gun, 60)
      expect(onDryFire).toHaveBeenCalledTimes(3)
    })

    it('Dry fires when the trigger is held during a Reload, which fires no Shot', () => {
      const onDryFire = vi.fn()
      const gun = createMachineGun(ManualWeapon, { onDryFire })
      gun.pullTrigger()
      gun.update(FixedStep)
      gun.requestReload()
      // Most of the 1 s Reload.
      expect(countShotsOverSteps(gun, 50)).toBe(0)
      expect(onDryFire).toHaveBeenCalledOnce()
    })

    it('fires again when the Reload ends with the trigger still held', () => {
      const gun = createMachineGun(ManualWeapon)
      gun.pullTrigger()
      countShotsOverSteps(gun, 60)
      gun.requestReload()
      // Most of the 1 s Reload, then its end and the 3 Shots of the refill.
      expect(countShotsOverSteps(gun, 55)).toBe(0)
      expect(countShotsOverSteps(gun, 600)).toBe(3)
    })

    it('can Dry fire again after a Reload, when it is emptied again', () => {
      const onDryFire = vi.fn()
      const gun = createMachineGun(ManualWeapon, { onDryFire })
      gun.pullTrigger()
      countShotsOverSteps(gun, 60)
      gun.requestReload()
      countShotsOverSteps(gun, 600)
      expect(onDryFire).toHaveBeenCalledTimes(2)
    })

    it('reloads by itself on an automatic Magazine, then fires again', () => {
      const gun = createMachineGun(AutomaticWeapon)
      gun.pullTrigger()
      expect(countShotsOverSteps(gun, 60)).toBe(3)
      expect(gun.getMagazineSnapshot()?.status).toBe('reloading')
      // The Reload ends about 1.5 s in; the next one would end about 3 s in.
      expect(countShotsOverSteps(gun, 90)).toBe(3)
    })

    it('shows the Dry fire from the first one until the Reload ends', () => {
      const gun = createMachineGun(ManualWeapon)
      gun.pullTrigger()
      // The first try on the empty Magazine is at 0.3 s (step 19 or 20).
      countShotsOverSteps(gun, 16)
      expect(gun.getMagazineSnapshot()?.isDryFiring).toBe(false)
      countShotsOverSteps(gun, 6)
      expect(gun.getMagazineSnapshot()?.isDryFiring).toBe(true)
      gun.releaseTrigger()
      gun.requestReload()
      countShotsOverSteps(gun, 30)
      expect(gun.getMagazineSnapshot()?.isDryFiring).toBe(true)
      countShotsOverSteps(gun, 31)
      expect(gun.getMagazineSnapshot()?.isDryFiring).toBe(false)
    })

    it('reports each Magazine change that is not a Shot', () => {
      const onMagazineChange = vi.fn()
      const gun = createMachineGun(ManualWeapon, { onMagazineChange })
      gun.pullTrigger()
      countShotsOverSteps(gun, 60)
      expect(onMagazineChange).toHaveBeenCalledTimes(1)
      gun.releaseTrigger()
      gun.requestReload()
      expect(onMagazineChange).toHaveBeenCalledTimes(2)
      countShotsOverSteps(gun, 61)
      expect(onMagazineChange).toHaveBeenCalledTimes(3)
    })

    it('passes the length of a starting Reload on', () => {
      const onReloadStart = vi.fn()
      const gun = createMachineGun(ManualWeapon, { onReloadStart })
      gun.pullTrigger()
      gun.update(FixedStep)
      gun.requestReload()
      expect(onReloadStart).toHaveBeenCalledExactlyOnceWith(1)
    })

    describe('while firing is not allowed (Travel)', () => {
      it('spends no Shots and does not Dry fire', () => {
        const onDryFire = vi.fn()
        const gun = createMachineGun(ManualWeapon, { onDryFire })
        gun.pullTrigger()
        for (let step = 0; step < 120; step++) expect(gun.update(FixedStep, false)).toBe(false)
        expect(gun.getMagazineSnapshot()?.shotsLeft).toBe(3)
        expect(onDryFire).not.toHaveBeenCalled()
      })

      it('Dry fires on arrival when the trigger is still held on an empty Magazine', () => {
        const onDryFire = vi.fn()
        const gun = createMachineGun(ManualWeapon, { onDryFire })
        gun.pullTrigger()
        countShotsOverSteps(gun, 60)
        gun.pullTrigger()
        gun.update(FixedStep, false)
        expect(onDryFire).toHaveBeenCalledOnce()
        gun.update(FixedStep)
        expect(onDryFire).toHaveBeenCalledTimes(2)
      })

      it('does not carry a tap over to the arrival', () => {
        const gun = createMachineGun(ManualWeapon)
        gun.pullTrigger()
        gun.releaseTrigger()
        gun.update(FixedStep, false)
        expect(gun.update(FixedStep)).toBe(false)
        expect(gun.getMagazineSnapshot()?.shotsLeft).toBe(3)
      })

      it('keeps a Reload going', () => {
        const gun = createMachineGun(AutomaticWeapon)
        gun.pullTrigger()
        countShotsOverSteps(gun, 60)
        gun.releaseTrigger()
        for (let step = 0; step < 90; step++) gun.update(FixedStep, false)
        expect(gun.getMagazineSnapshot()).toMatchObject({ shotsLeft: 3, status: 'ready' })
      })
    })
  })
})
