// Authoring checks for every Level JSON: the camera never passes through a
// wall, every Section has room for its Targets, and the Hallway hides none of them.

import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { getHallwayBoxes } from '../core/HallwayBoxes'
import { isPointInHallwayBox } from '../core/HallwayPanels'
import { getModelUrlByFileName } from '../core/ModelFiles'
import { createRail } from '../core/Rail'
import { getSectionLook, turnByYaw } from '../core/SectionLook'
import { getSpawnPointsForWalls, WallDepth } from '../core/SpawnPoints'
import { getSpawnPointSpacing } from '../core/TargetTypes'
import { Difficulties, resolveLevelConfig } from './Difficulty'
import { Levels } from './index'
import type { LevelConfig, SectionConfig, WallConfig } from './types'

/** The closest the Camera rail may pass to a wall, in metres. */
const MinWallClearance = 1
/** How far inside the Hallway a Spawn point must be, in metres: a Target behind its walls can't be seen or shot. */
const MinHallwayClearance = 0.5
const RailSampleCount = 1000

/** Smallest horizontal distance from the rail to a wall of `section`. */
const getRailClearance = (level: LevelConfig, section: SectionConfig, wall: WallConfig) => {
  const rail = createRail(level.rail.points)
  const stop = rail.getPointAt(section.at, new Vector3())
  // Walls are in the Section's frame, which its look's yaw turns.
  const ahead = turnByYaw(rail.getForwardAt(section.at, new Vector3()), getSectionLook(section).yaw)
  const right = new Vector3(-ahead.z, 0, ahead.x)
  const offset = new Vector3()
  let clearance = Infinity
  for (let index = 0; index <= RailSampleCount; index++) {
    rail.getPointAt(index / RailSampleCount, offset).sub(stop)
    const across = Math.max(0, Math.abs(offset.dot(right) - wall.x) - wall.width / 2)
    const along = Math.max(0, Math.abs(offset.dot(ahead) - wall.distance) - WallDepth / 2)
    clearance = Math.min(clearance, Math.hypot(across, along))
  }
  return clearance
}

const countTargets = ({ targets }: SectionConfig) => Object.values(targets).reduce((sum, count) => sum + count, 0)

/** Every Spawn point of `section` in world space, on the ground. */
const getSpawnPointsOnGround = (level: LevelConfig, section: SectionConfig) => {
  const rail = createRail(level.rail.points)
  const stop = rail.getPointAt(section.at, new Vector3())
  const ahead = turnByYaw(rail.getForwardAt(section.at, new Vector3()), getSectionLook(section).yaw)
  const right = new Vector3(-ahead.z, 0, ahead.x)
  return getSpawnPointsForWalls(section.walls, getSpawnPointSpacing(level.targetTypes)).map(({ x, z }) => ({
    x: stop.x + right.x * x - ahead.x * z,
    z: stop.z + right.z * x - ahead.z * z,
  }))
}

describe.each(Levels)('$name', (level) => {
  it(`keeps every wall at least ${MinWallClearance} m from the Camera rail`, () => {
    level.sections.forEach((section) =>
      section.walls.forEach((wall) => expect(getRailClearance(level, section, wall)).toBeGreaterThanOrEqual(MinWallClearance)),
    )
  })

  it(`keeps every Spawn point at least ${MinHallwayClearance} m inside the Hallway`, () => {
    const boxes = getHallwayBoxes(createRail(level.rail.points), level.rail.points, level.hallway)
    level.sections.forEach((section) =>
      getSpawnPointsOnGround(level, section).forEach((point) =>
        expect(boxes.some((box) => isPointInHallwayBox(box, point, MinHallwayClearance))).toBe(true),
      ),
    )
  })

  it('names a Hallway model that is in src/assets/models', () => {
    expect(getModelUrlByFileName(level.hallway.model), `no model "${level.hallway.model}"`).not.toBeNull()
  })

  it("has a Spawn point for every Target of an 'all' Section, and at least one in every Section", () => {
    const spacing = getSpawnPointSpacing(level.targetTypes)
    level.sections.forEach((section) => {
      const spawnPointCount = getSpawnPointsForWalls(section.walls, spacing).length
      const neededCount = section.appear === 'all' ? countTargets(section) : Math.min(1, countTargets(section))
      expect(spawnPointCount).toBeGreaterThanOrEqual(neededCount)
    })
  })

  it('fits its largest Target within the Spawn point spacing, so neighbours never overlap or show past a wall', () => {
    const largestSize = Math.max(...Object.values(level.targetTypes).map(({ size }) => size)) * (1 + level.targetSizeVariation)
    expect(largestSize).toBeLessThanOrEqual(getSpawnPointSpacing(level.targetTypes))
  })

  it.each(Difficulties)('declares $name, tuning only fields its Target types have', ({ id }) => {
    const overrides = level.difficulties[id]
    expect(overrides).toBeDefined()
    Object.entries(overrides.targetTypes ?? {}).forEach(([typeId, tuning]) => {
      const type = level.targetTypes[typeId]
      expect(type, `unknown Target type "${typeId}"`).toBeDefined()
      Object.keys(tuning).forEach((field) => expect(type, `"${typeId}" has no "${field}"`).toHaveProperty(field))
    })
  })

  it('has unlimited Shots on Easy', () => {
    expect(resolveLevelConfig(level, 'easy').weapon.magazine).toBeUndefined()
  })

  it('has a Magazine with automatic Reload on Medium', () => {
    expect(resolveLevelConfig(level, 'medium').weapon.magazine?.reload).toBe('automatic')
  })

  it('has a Magazine with manual Reload on Hard', () => {
    expect(resolveLevelConfig(level, 'hard').weapon.magazine?.reload).toBe('manual')
  })
})
