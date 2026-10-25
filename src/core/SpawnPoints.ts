// Where Targets can emerge in a Section: Spawn points spaced evenly behind the
// top edge of each wall. Each emergence takes a random free one (ADR 0006).
// Pure data in the Section's frame: x right, y up from the ground, -z ahead.

import type { WallConfig } from '../levels/types'

/** Thickness of the placeholder walls. */
export const WallDepth = 0.4
/** How far behind a wall's back face Targets wait to emerge. */
const HideGap = 0.15

export interface SpawnPoint {
  x: number
  /** Height of the wall's top edge: Targets rise from below it to above it. */
  topY: number
  z: number
}

/** `spacing` is the width one Target needs, so neighbours never overlap. */
export const getSpawnPointsForWalls = (walls: readonly WallConfig[], spacing: number): SpawnPoint[] =>
  walls.flatMap(({ x, distance, width, height }) => {
    const count = Math.floor(width / spacing)
    const z = -(distance + WallDepth / 2 + HideGap)
    return Array.from({ length: count }, (_, slot) => ({ x: x + (slot - (count - 1) / 2) * spacing, topY: height, z }))
  })
