// Turns the Hallway's overlapping boxes into walls. Boxes overlap at each bend, so a
// box's side can run through the middle of its neighbour. Those stretches must go, or
// they would stand in the camera's way, hide Targets and stop Shots. Each side is cut
// wherever it is inside another box, which leaves only the outer shell.
// Works on the ground plane, as plain numbers.

import type { HallwayBox } from './HallwayBoxes'

/** A wall exactly on a neighbour's edge counts as outside it, or two coinciding walls would remove each other. */
const EdgeTolerance = 0.001
/** Metres; shorter leftovers of the cutting aren't worth a wall. */
const MinPanelLength = 0.01

export interface GroundPoint {
  x: number
  z: number
}

/** One flat stretch of Hallway wall, facing the inside of the Hallway. */
export interface HallwayWallPanel {
  start: GroundPoint
  end: GroundPoint
  /** Unit direction the wall faces, towards the camera's side. */
  inward: GroundPoint
}

/** Share of a side, from 0 (its start) to 1 (its end). */
type SideRange = readonly [from: number, to: number]

/** A point in the box's own frame (x across, z along) to world, and back. */
const boxToWorld = ({ center, yaw }: HallwayBox, localX: number, localZ: number): GroundPoint => ({
  x: center.x + localX * Math.cos(yaw) + localZ * Math.sin(yaw),
  z: center.z - localX * Math.sin(yaw) + localZ * Math.cos(yaw),
})

const worldToBox = ({ center, yaw }: HallwayBox, { x, z }: GroundPoint): GroundPoint => ({
  x: (x - center.x) * Math.cos(yaw) - (z - center.z) * Math.sin(yaw),
  z: (x - center.x) * Math.sin(yaw) + (z - center.z) * Math.cos(yaw),
})

/** True when a world point is inside the box, by at least `margin` metres. */
export const isPointInHallwayBox = (box: HallwayBox, point: GroundPoint, margin: number) => {
  const local = worldToBox(box, point)
  return Math.abs(local.x) <= box.width / 2 - margin && Math.abs(local.z) <= box.length / 2 - margin
}

/** The four sides of a box, each facing into it. */
const getBoxSides = (box: HallwayBox): HallwayWallPanel[] => {
  const halfWidth = box.width / 2
  const halfLength = box.length / 2
  const createSide = (startX: number, startZ: number, endX: number, endZ: number, inwardX: number, inwardZ: number) => {
    const origin = boxToWorld(box, 0, 0)
    const inwardPoint = boxToWorld(box, inwardX, inwardZ)
    return {
      start: boxToWorld(box, startX, startZ),
      end: boxToWorld(box, endX, endZ),
      inward: { x: inwardPoint.x - origin.x, z: inwardPoint.z - origin.z },
    }
  }
  return [
    createSide(-halfWidth, -halfLength, -halfWidth, halfLength, 1, 0),
    createSide(halfWidth, -halfLength, halfWidth, halfLength, -1, 0),
    createSide(-halfWidth, -halfLength, halfWidth, -halfLength, 0, 1),
    createSide(-halfWidth, halfLength, halfWidth, halfLength, 0, -1),
  ]
}

/** Narrows `range` to where a value moving from `start` by `delta` stays within ±`halfSize`; null if never. */
const clipToAxis = (range: SideRange, start: number, delta: number, halfSize: number): SideRange | null => {
  const limit = halfSize - EdgeTolerance
  // Runs parallel to this axis: either always within it or never.
  if (Math.abs(delta) < 1e-9) return Math.abs(start) < limit ? range : null
  const first = (-limit - start) / delta
  const second = (limit - start) / delta
  const from = Math.max(range[0], Math.min(first, second))
  const to = Math.min(range[1], Math.max(first, second))
  return from < to ? [from, to] : null
}

/** The part of a side that runs inside `box`; null if none. */
const getRangeInsideBox = ({ start, end }: HallwayWallPanel, box: HallwayBox): SideRange | null => {
  const localStart = worldToBox(box, start)
  const localEnd = worldToBox(box, end)
  const acrossRange = clipToAxis([0, 1], localStart.x, localEnd.x - localStart.x, box.width / 2)
  return acrossRange && clipToAxis(acrossRange, localStart.z, localEnd.z - localStart.z, box.length / 2)
}

/** `ranges` without the part inside `removed`, which can split a range in two. */
const subtractRange = (ranges: readonly SideRange[], removed: SideRange): SideRange[] =>
  ranges.flatMap(([from, to]): SideRange[] => {
    const before: SideRange = [from, Math.min(to, removed[0])]
    const after: SideRange = [Math.max(from, removed[1]), to]
    return [before, after].filter((range) => range[0] < range[1])
  })

const getPointOnSide = ({ start, end }: HallwayWallPanel, share: number): GroundPoint => ({
  x: start.x + (end.x - start.x) * share,
  z: start.z + (end.z - start.z) * share,
})

/** What is left of one side after cutting away every other box. */
const cutSide = (side: HallwayWallPanel, otherBoxes: readonly HallwayBox[]): HallwayWallPanel[] => {
  const sideLength = Math.hypot(side.end.x - side.start.x, side.end.z - side.start.z)
  const keptRanges = otherBoxes.reduce<SideRange[]>((ranges, box) => {
    const inside = getRangeInsideBox(side, box)
    return inside ? subtractRange(ranges, inside) : ranges
  }, [[0, 1]])
  return keptRanges
    .filter(([from, to]) => (to - from) * sideLength >= MinPanelLength)
    .map(([from, to]) => ({ start: getPointOnSide(side, from), end: getPointOnSide(side, to), inward: side.inward }))
}

/** The Hallway's outer walls: every box side, minus the parts inside another box. */
export const getHallwayWallPanels = (boxes: readonly HallwayBox[]): HallwayWallPanel[] =>
  boxes.flatMap((box) => {
    const otherBoxes = boxes.filter((other) => other !== box)
    return getBoxSides(box).flatMap((side) => cutSide(side, otherBoxes))
  })
