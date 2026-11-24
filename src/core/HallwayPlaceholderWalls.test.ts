import { describe, expect, it } from 'vitest'
import { getHallwayPlaceholderWalls } from './HallwayPlaceholderWalls'

describe('getHallwayPlaceholderWalls', () => {
  it('stands a wall of the Hallway height on a panel, its inner face on the panel line', () => {
    const [wall] = getHallwayPlaceholderWalls(
      [{ start: { x: 0, z: 0 }, end: { x: 10, z: 0 }, inward: { x: 0, z: 1 } }],
      11,
    )
    expect(wall).toEqual({ x: 5, z: -0.1, yaw: 0, length: 10, height: 11, thickness: 0.2 })
  })

  it('turns the wall along a panel that runs across the ground, pushing it out behind the panel', () => {
    const [wall] = getHallwayPlaceholderWalls(
      [{ start: { x: 0, z: 0 }, end: { x: 0, z: 4 }, inward: { x: -1, z: 0 } }],
      8,
    )
    expect(wall?.x).toBeCloseTo(0.1)
    expect(wall?.z).toBeCloseTo(2)
    expect(wall?.yaw).toBeCloseTo(-Math.PI / 2)
    expect(wall?.length).toBeCloseTo(4)
  })
})
