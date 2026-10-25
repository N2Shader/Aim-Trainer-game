import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three'
import type { Object3D, Scene } from 'three'
import type { WallConfig } from '../levels/types'

const WallColor = 0x2a3542

export interface Walls {
  /** Wall meshes; Shots that land on a wall are Misses. */
  meshes: readonly Object3D[]
  dispose: () => void
}

/** Placeholder walls Targets emerge from: one shared unit box, scaled per wall. */
export const createWalls = (scene: Scene, wallConfigs: readonly WallConfig[]): Walls => {
  const geometry = new BoxGeometry(1, 1, 1)
  const material = new MeshBasicMaterial({ color: WallColor })

  const meshes = wallConfigs.map(({ center, size }) => {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(center.x, center.y, center.z)
    mesh.scale.set(size.x, size.y, size.z)
    scene.add(mesh)
    return mesh
  })

  const dispose = () => {
    meshes.forEach((mesh) => scene.remove(mesh))
    geometry.dispose()
    material.dispose()
  }

  return { meshes, dispose }
}
