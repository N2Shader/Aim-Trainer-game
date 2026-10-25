import { describe, expect, it } from 'vitest'
import { createMachineGun } from './MachineGun'
import type { MachineGun } from './MachineGun'

const FixedStep = 1 / 60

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
})
