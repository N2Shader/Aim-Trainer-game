// The Level's world along the Camera rail: one group per Section, on the
// ground below the Section's rail point and turned to face the Section's view
// (along the rail, turned by its look's yaw), so its walls, Spawn points and
// Targets are authored in the Section's own frame (x right, y up, -z ahead of
// the camera).

import { Group, Vector3 } from 'three'
import type { Object3D, Scene } from 'three'
import type { SectionConfig } from '../levels/types'
import type { Rail } from './Rail'
import { getSectionLook, turnByYaw } from './SectionLook'
import { getSpawnPointsForWalls } from './SpawnPoints'
import type { SpawnPoint } from './SpawnPoints'
import { createWalls } from './Walls'

export interface WorldSection {
  config: SectionConfig
  /** Parent of the Section's walls and Targets. */
  group: Group
  spawnPoints: readonly SpawnPoint[]
}

export interface World {
  sections: readonly WorldSection[]
  /** Every wall of every Section; Shots that land on a wall are Misses. */
  wallMeshes: readonly Object3D[]
  /** Re-places every Section on the rail, e.g. after a debug edit of the rail, a Section's `at` or its look. */
  placeSectionsOnRail: () => void
  dispose: () => void
}

export const createWorld = (
  scene: Scene,
  sectionConfigs: readonly SectionConfig[],
  rail: Rail,
  spawnPointSpacing: number,
): World => {
  const sections: WorldSection[] = sectionConfigs.map((config) => ({
    config,
    group: new Group(),
    spawnPoints: getSpawnPointsForWalls(config.walls, spawnPointSpacing),
  }))
  sections.forEach(({ group }) => scene.add(group))
  const walls = createWalls(sections.map(({ group, config }) => ({ parent: group, walls: config.walls })))
  const railPoint = new Vector3()
  const forward = new Vector3()

  const placeSectionsOnRail = () =>
    sections.forEach(({ config, group }) => {
      rail.getPointAt(config.at, railPoint)
      turnByYaw(rail.getForwardAt(config.at, forward), getSectionLook(config).yaw)
      group.position.set(railPoint.x, 0, railPoint.z)
      // Turns the group's -Z (ahead) onto the Section's view: the direction of travel turned by its yaw.
      group.rotation.set(0, Math.atan2(-forward.x, -forward.z), 0)
    })

  const dispose = () => {
    walls.dispose()
    sections.forEach(({ group }) => scene.remove(group))
  }

  placeSectionsOnRail()

  return { sections, wallMeshes: walls.meshes, placeSectionsOnRail, dispose }
}
