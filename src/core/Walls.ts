import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three'
import type { Object3D } from 'three'
import type { WallConfig } from '../levels/types'
import { WallDepth } from './SpawnPoints'

const WallColor = 0x2a3542

/** A Section's walls and the group they stand in. */
export interface WallPlacement {
  parent: Object3D
  walls: readonly WallConfig[]
}

export interface Walls {
  /** Wall meshes; Shots that land on a wall are Misses. */
  meshes: readonly Object3D[]
  dispose: () => void
}

/** Placeholder walls Targets emerge from: one shared unit box, scaled per wall, in its Section's frame. */
export const createWalls = (placements: readonly WallPlacement[]): Walls => {
  const geometry = new BoxGeometry(1, 1, 1)
  const material = new MeshBasicMaterial({ color: WallColor })

  const meshes = placements.flatMap(({ parent, walls }) =>
    walls.map(({ x, distance, width, height }) => {
      const mesh = new Mesh(geometry, material)
      mesh.position.set(x, height / 2, -distance)
      mesh.scale.set(width, height, WallDepth)
      parent.add(mesh)
      return mesh
    }),
  )

  const dispose = () => {
    meshes.forEach((mesh) => mesh.removeFromParent())
    geometry.dispose()
    material.dispose()
  }

  return { meshes, dispose }
}
