import { Color, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import type { BufferGeometry, Object3D } from 'three'
import type { CreateImpactMarkLayer, ImpactMarkLayer } from './ImpactMarks'
import { createTargetGeometry } from './TargetShapes'
import type { TargetPoolEntry } from './TargetTypes'

/** `up`: emerging or emerged, shootable. `leaving`: Cleared, or a No-shoot Target that took a Shot; flashing before release. */
export type TargetState = 'idle' | 'up' | 'leaving'

export interface Target {
  mesh: Mesh<BufferGeometry, MeshBasicMaterial>
  /** Target type id from the Level's `targetTypes`; fixed for each pooled mesh. */
  typeId: string
  /** The type's colour. */
  color: number
  /** The colour shown between flashes: the type's colour, darker at each damage step. */
  restColor: Color
  state: TargetState
  /** Index of the Section Target this mesh shows. */
  sectionTargetIndex: number
  /** Seconds since the emerge motion started. */
  emergeElapsed: number
  /** Hidden start and emerged end of the emerge motion, in the Section's frame. */
  emergeFrom: Vector3
  emergeTo: Vector3
  /** Remaining flash time after a Hit or the Clear. */
  flashTimer: number
  /** Moving Targets: whether the flight has started, the end of the current leg and its speed. */
  isFlying: boolean
  flightDestination: Vector3
  flightSpeed: number
  /** The Impact marks on this Target; children of its mesh, cleared when it emerges again. */
  marks: ImpactMarkLayer
  /** Times this mesh has emerged, to tell its Targets apart. */
  emergeCount: number
}

export interface TargetPool {
  targets: readonly Target[]
  acquire: (typeId: string) => Target | null
  release: (target: Target) => void
  getActiveMeshes: () => Object3D[]
  findTargetByMesh: (object: Object3D) => Target | undefined
  dispose: () => void
}

const createTarget = (
  typeId: string,
  geometry: BufferGeometry,
  color: number,
  createMarks: (parent: Object3D) => ImpactMarkLayer,
): Target => {
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ color }))
  mesh.visible = false
  return {
    mesh,
    typeId,
    color,
    restColor: new Color(color),
    state: 'idle',
    sectionTargetIndex: -1,
    emergeElapsed: 0,
    emergeFrom: new Vector3(),
    emergeTo: new Vector3(),
    flashTimer: 0,
    isFlying: false,
    flightDestination: new Vector3(),
    flightSpeed: 0,
    marks: createMarks(mesh),
    emergeCount: 0,
  }
}

/**
 * Pre-allocates every Target mesh up front, per Target type, and reuses them;
 * no meshes are created or destroyed during play. Each type shares one
 * geometry; each Target owns its material so it can flash on its own. The
 * spawner parents a mesh to its Section's group when it emerges.
 */
export const createTargetPool = (
  entries: readonly TargetPoolEntry[],
  createMarkLayer: CreateImpactMarkLayer,
): TargetPool => {
  const geometries = entries.map(({ type }) => createTargetGeometry(type.shape, type.size))
  const targets = entries.flatMap(({ typeId, type, capacity, maxShotsLanding }, entryIndex) => {
    const geometry = geometries[entryIndex]
    if (!geometry) return []
    const color = new Color(type.color).getHex()
    const createMarks = (parent: Object3D) => createMarkLayer(parent, maxShotsLanding)
    return Array.from({ length: capacity }, () => createTarget(typeId, geometry, color, createMarks))
  })

  const targetsByMesh = new Map<Object3D, Target>(targets.map((target) => [target.mesh, target]))

  const acquire = (typeId: string) => {
    const target = targets.find((candidate) => candidate.state === 'idle' && candidate.typeId === typeId)
    if (!target) return null
    target.state = 'up'
    target.emergeCount += 1
    target.marks.clearMarks()
    target.emergeElapsed = 0
    target.flashTimer = 0
    target.isFlying = false
    target.restColor.setHex(target.color)
    target.mesh.material.color.copy(target.restColor)
    target.mesh.visible = true
    return target
  }

  const release = (target: Target) => {
    target.state = 'idle'
    target.mesh.visible = false
  }

  const getActiveMeshes = () => targets.filter((target) => target.state === 'up').map((target) => target.mesh)

  const findTargetByMesh = (object: Object3D) => targetsByMesh.get(object)

  const dispose = () => {
    targets.forEach((target) => {
      target.marks.dispose()
      target.mesh.removeFromParent()
      target.mesh.material.dispose()
    })
    geometries.forEach((geometry) => geometry.dispose())
    targetsByMesh.clear()
  }

  return { targets, acquire, release, getActiveMeshes, findTargetByMesh, dispose }
}
