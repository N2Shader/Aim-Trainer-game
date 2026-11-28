// Level-derived Target data, free of three.js: each Section's Targets with
// their Resistance and points, pool sizes, and the spacing of Spawn points.

import type { LevelConfig, SectionConfig, TargetTypeConfig } from '../levels/types'
import type { SectionTargetSpec } from './Section'

/** Free space between neighbouring Targets on a wall. */
const SpawnPointGap = 0.3

/** A Target type and how many meshes the pool keeps for it. */
export interface TargetPoolEntry {
  typeId: string
  type: TargetTypeConfig
  capacity: number
  /** The most Shots that can land on one of these Targets before it leaves. */
  maxShotsLanding: number
}

export const createTargetSpec = (typeId: string, type: TargetTypeConfig, baseResistance: number): SectionTargetSpec => {
  if (type.behavior === 'noShoot') return { typeId, resistance: 0, points: 0, damageStepCount: 1, isNoShoot: true }
  const resistance = Math.max(1, Math.round(baseResistance * type.resistanceMultiplier))
  return {
    typeId,
    resistance,
    points: type.points,
    // One step per Standard Target's worth of Resistance: Armored (3×) shows 3, Standard none.
    damageStepCount: Math.min(resistance, Math.max(1, Math.round(type.resistanceMultiplier))),
    isNoShoot: false,
  }
}

const shuffle = <Item>(items: readonly Item[], random: () => number): Item[] =>
  items
    .map((item) => ({ item, sortKey: random() }))
    .sort((first, second) => first.sortKey - second.sortKey)
    .map(({ item }) => item)

/** A Section's Targets from its count per type, in a random emergence order. `sectionNumber` is 1-based, for errors. */
export const createSectionTargetSpecs = (
  section: SectionConfig,
  sectionNumber: number,
  { targetTypes, baseResistance }: LevelConfig,
  random: () => number,
): SectionTargetSpec[] => {
  const specs = Object.entries(section.targets).flatMap(([typeId, count]) => {
    const type = targetTypes[typeId]
    if (!type) throw new Error(`Section ${sectionNumber}: unknown Target type "${typeId}"`)
    return Array.from({ length: count }, () => createTargetSpec(typeId, type, baseResistance))
  })
  return shuffle(specs, random)
}

/** One entry per type used, sized to the most Targets of that type in one Section. */
export const getTargetPoolEntries = ({ targetTypes, sections, baseResistance }: LevelConfig): TargetPoolEntry[] =>
  Object.entries(targetTypes)
    .map(([typeId, type]) => ({
      typeId,
      type,
      capacity: Math.max(0, ...sections.map(({ targets }) => targets[typeId] ?? 0)),
      // A No-shoot Target has no Resistance but leaves on the first Shot.
      maxShotsLanding: Math.max(1, createTargetSpec(typeId, type, baseResistance).resistance),
    }))
    .filter(({ capacity }) => capacity > 0)

/** Width one Target needs on a wall: the largest type plus a gap. */
export const getSpawnPointSpacing = (targetTypes: Readonly<Record<string, TargetTypeConfig>>) =>
  Math.max(...Object.values(targetTypes).map(({ size }) => size)) + SpawnPointGap
