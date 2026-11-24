// The Hallway's placeholder (ADR 0002): when its model is missing, plain walls stand on the
// blockout's outer shell (HallwayPanels), so Shots still land on something and Spawn points,
// which Levels.test keeps inside that shell, stay in view. Works on the ground plane, as plain numbers.

import type { HallwayWallPanel } from './HallwayPanels'

/** Metres. */
const WallThickness = 0.2

/** One upright box on the ground: centred at (x, z), its length along the panel, turned by `yaw` about Y. */
export interface HallwayPlaceholderWall {
  x: number
  z: number
  /** Turns the box's +Z onto the panel's inward direction. */
  yaw: number
  length: number
  height: number
  thickness: number
}

/** One wall per panel, outside the panel line so its inner face is where the shell is. */
export const getHallwayPlaceholderWalls = (
  panels: readonly HallwayWallPanel[],
  height: number,
): HallwayPlaceholderWall[] =>
  panels.map(({ start, end, inward }) => ({
    x: (start.x + end.x) / 2 - (inward.x * WallThickness) / 2,
    z: (start.z + end.z) / 2 - (inward.z * WallThickness) / 2,
    yaw: Math.atan2(inward.x, inward.z),
    length: Math.hypot(end.x - start.x, end.z - start.z),
    height,
    thickness: WallThickness,
  }))
