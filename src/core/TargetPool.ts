import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { Object3D, Scene } from 'three'

export const TargetColor = 0xff7a1a

export type TargetState = 'idle' | 'active' | 'hit'

export interface Target {
  mesh: Mesh<PlaneGeometry, MeshBasicMaterial>
  state: TargetState
  /** Seconds since spawn (active) or remaining flash time (hit). */
  timer: number
}

export interface TargetPool {
  targets: readonly Target[]
  acquire: () => Target | null
  release: (target: Target) => void
  getActiveMeshes: () => Object3D[]
  findTargetByMesh: (object: Object3D) => Target | undefined
  dispose: () => void
}

/**
 * Pre-allocates every target mesh up front and reuses them; no meshes are
 * created or destroyed during play. Geometry is shared; each target owns its
 * material so it can flash independently.
 */
export const createTargetPool = (scene: Scene, targetSize: number, capacity: number): TargetPool => {
  const geometry = new PlaneGeometry(targetSize, targetSize)

  const targets: Target[] = Array.from({ length: capacity }, () => {
    const mesh = new Mesh(geometry, new MeshBasicMaterial({ color: TargetColor }))
    mesh.visible = false
    scene.add(mesh)
    return { mesh, state: 'idle', timer: 0 }
  })

  const targetsByMesh = new Map<Object3D, Target>(targets.map((target) => [target.mesh, target]))

  const acquire = () => {
    const target = targets.find((candidate) => candidate.state === 'idle')
    if (!target) return null
    target.state = 'active'
    target.timer = 0
    target.mesh.material.color.setHex(TargetColor)
    target.mesh.visible = true
    return target
  }

  const release = (target: Target) => {
    target.state = 'idle'
    target.mesh.visible = false
  }

  const getActiveMeshes = () =>
    targets.filter((target) => target.state === 'active').map((target) => target.mesh)

  const findTargetByMesh = (object: Object3D) => targetsByMesh.get(object)

  const dispose = () => {
    targets.forEach((target) => {
      scene.remove(target.mesh)
      target.mesh.material.dispose()
    })
    geometry.dispose()
    targetsByMesh.clear()
  }

  return { targets, acquire, release, getActiveMeshes, findTargetByMesh, dispose }
}
