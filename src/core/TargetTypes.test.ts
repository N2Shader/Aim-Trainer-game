import { describe, expect, it } from 'vitest'
import { Level1 } from '../levels/level1'
import type { SectionConfig } from '../levels/types'
import { createSectionTargetSpecs } from './TargetTypes'

const createSectionConfig = (targets: Record<string, number>): SectionConfig => ({
  at: 0,
  appear: 'all',
  targets,
  lookAt: null,
  walls: [],
})

describe('Target types', () => {
  it('gives an Armored Target 3× the Resistance of a Standard Target', () => {
    const specs = createSectionTargetSpecs(createSectionConfig({ standard: 1, armored: 1 }), 1, Level1, Math.random)
    const getResistanceByTypeId = (typeId: string) => specs.find((spec) => spec.typeId === typeId)?.resistance ?? 0
    expect(getResistanceByTypeId('standard')).toBeGreaterThan(0)
    expect(getResistanceByTypeId('armored')).toBe(3 * getResistanceByTypeId('standard'))
  })

  it("gives an Armored Target one damage step per Standard Target's worth of Resistance", () => {
    const specs = createSectionTargetSpecs(createSectionConfig({ standard: 1, armored: 1 }), 1, Level1, Math.random)
    const getDamageStepCountByTypeId = (typeId: string) => specs.find((spec) => spec.typeId === typeId)?.damageStepCount
    expect(getDamageStepCountByTypeId('standard')).toBe(1)
    expect(getDamageStepCountByTypeId('armored')).toBe(3)
  })

  it("makes a Bonus Target from config only: smaller than a Standard Target, worth more, with the same Resistance", () => {
    const { bonus, standard } = Level1.targetTypes
    expect(bonus?.behavior).toBe('static')
    expect(bonus?.size).toBeLessThan(standard?.size ?? 0)
    const specs = createSectionTargetSpecs(createSectionConfig({ standard: 1, bonus: 1 }), 1, Level1, Math.random)
    const bonusSpec = specs.find((spec) => spec.typeId === 'bonus')
    const standardSpec = specs.find((spec) => spec.typeId === 'standard')
    expect(bonusSpec?.points).toBeGreaterThan(standardSpec?.points ?? Infinity)
    expect(bonusSpec?.resistance).toBe(standardSpec?.resistance)
  })

  it('makes one Target per count of each type, No-shoot Targets included', () => {
    const specs = createSectionTargetSpecs(createSectionConfig({ standard: 3, noShoot: 2 }), 1, Level1, Math.random)
    expect(specs.filter((spec) => spec.typeId === 'standard' && !spec.isNoShoot)).toHaveLength(3)
    expect(specs.filter((spec) => spec.typeId === 'noShoot' && spec.isNoShoot)).toHaveLength(2)
  })

  it('rejects a Section that names an unknown Target type', () => {
    expect(() => createSectionTargetSpecs(createSectionConfig({ ghost: 1 }), 2, Level1, Math.random)).toThrow(
      'Section 2: unknown Target type "ghost"',
    )
  })
})
