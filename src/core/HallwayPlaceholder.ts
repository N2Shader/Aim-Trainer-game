// Stands in for the Hallway model when it is missing (ADR 0002): plain unlit walls on the
// blockout's outer shell (HallwayPlaceholderWalls). They stop Shots and take Impact marks.
// No ceiling, no lights, no bounce bake: just something to shoot at around the rail.

import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three'
import type { Object3D } from 'three'
import type { LevelConfig } from '../levels/types'
import { GroundDepth } from './Engine'
import { getHallwayBoxes } from './HallwayBoxes'
import { getHallwayWallPanels } from './HallwayPanels'
import { getHallwayPlaceholderWalls } from './HallwayPlaceholderWalls'
import type { Rail } from './Rail'

const PlaceholderWallColor = 0x4a5563

export interface HallwayPlaceholder {
  /** Everything a Shot can land on. */
  meshes: readonly Mesh[]
  dispose: () => void
}

/** One shared unit box, scaled per wall, on the ground. */
export const createHallwayPlaceholder = (parent: Object3D, level: LevelConfig, rail: Rail): HallwayPlaceholder => {
  const geometry = new BoxGeometry(1, 1, 1)
  const material = new MeshBasicMaterial({ color: PlaceholderWallColor })
  const panels = getHallwayWallPanels(getHallwayBoxes(rail, level.rail.points, level.hallway))

  const meshes = getHallwayPlaceholderWalls(panels, level.hallway.height).map(
    ({ x, z, yaw, length, height, thickness }) => {
      const mesh = new Mesh(geometry, material)
      // Down to the ground, which lies below y 0, so no slit shows under the walls.
      mesh.position.set(x, (height - GroundDepth) / 2, z)
      mesh.rotation.y = yaw
      mesh.scale.set(length, height + GroundDepth, thickness)
      parent.add(mesh)
      // The raycast reads world matrices, and a Shot may come before the next render updates them.
      mesh.updateMatrixWorld()
      return mesh
    },
  )

  const dispose = () => {
    meshes.forEach((mesh) => mesh.removeFromParent())
    geometry.dispose()
    material.dispose()
  }

  return { meshes, dispose }
}
