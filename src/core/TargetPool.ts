import { Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three'
import type { Object3D, Scene } from 'three'

export const TargetColor = 0xff7a1a

/** `up`: emerging or emerged, shootable. `clearing`: Cleared, flashing before release. */
export type TargetState = 'idle' | 'up' | 'clearing'

export interface Target {
  mesh: Mesh<PlaneGeometry, MeshBasicMaterial>
  state: TargetState
  /** Index of the Section Target this mesh shows. */
  sectionTargetIndex: number
  /** Seconds since the emerge motion started. */
  emergeElapsed: number
  /** Hidden start and emerged end of the emerge motion. */
  emergeFrom: Vector3
  emergeTo: Vector3
  /** Remaining flash time after a Hit or the Clear. */
  flashTimer: number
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
    const target: Target = {
      mesh,
      state: 'idle',
      sectionTargetIndex: -1,
      emergeElapsed: 0,
      emergeFrom: new Vector3(),
      emergeTo: new Vector3(),
      flashTimer: 0,
    }
    return target
  })

  const targetsByMesh = new Map<Object3D, Target>(targets.map((target) => [target.mesh, target]))

  const acquire = () => {
    const target = targets.find((candidate) => candidate.state === 'idle')
    if (!target) return null
    target.state = 'up'
    target.emergeElapsed = 0
    target.flashTimer = 0
    target.mesh.material.color.setHex(TargetColor)
    target.mesh.visible = true
    return target
  }

  const release = (target: Target) => {
    target.state = 'idle'
    target.mesh.visible = false
  }

  const getActiveMeshes = () =>
    targets.filter((target) => target.state === 'up').map((target) => target.mesh)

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
