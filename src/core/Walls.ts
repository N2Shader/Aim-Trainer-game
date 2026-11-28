import { Mesh } from 'three'
import type { BufferGeometry, LoadingManager, Object3D } from 'three'
import type { WallConfig } from '../levels/types'
import { createWallArt } from './WallArt'
import { createWallGeometry } from './WallGeometry'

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

/** The walls Targets emerge from: one box per wall, in its Section's frame, sharing the panel art. */
export const createWalls = (placements: readonly WallPlacement[], loadingManager: LoadingManager): Walls => {
  const wallArt = createWallArt(loadingManager)
  const geometries: BufferGeometry[] = []

  const meshes = placements.flatMap(({ parent, walls }) =>
    walls.map(({ x, distance, width, height }) => {
      const geometry = createWallGeometry(width, height)
      geometries.push(geometry)
      const mesh = new Mesh(geometry, wallArt.material)
      mesh.position.set(x, height / 2, -distance)
      parent.add(mesh)
      return mesh
    }),
  )

  const dispose = () => {
    meshes.forEach((mesh) => mesh.removeFromParent())
    geometries.forEach((geometry) => geometry.dispose())
    wallArt.dispose()
  }

  return { meshes, dispose }
}
