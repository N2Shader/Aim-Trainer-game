// Impact marks: where a Shot landed, placed when its Tracer arrives. They stay for the
// whole Round, and a new Round's fresh Game starts clean. Walls and the floor share one
// InstancedMesh. Each Target has its own as a child, so its marks move and leave with it.

import { DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three'
import type { LoadingManager, Object3D } from 'three'
import { createImpactMarkTexture } from './ImpactMarkTexture'
import type { ShotRay } from './Shooter'
import type { Target } from './TargetPool'
import { TracerPoolSize } from './Tracers'

/** Metres across: ~11 px at a wall 10 m away on a 1080p screen. */
const MarkSize = 0.12
/** Metres off the surface, enough to never z-fight with it or the floor's grid. */
const MarkOffset = 0.01
/** A flat Target and the mark's quad both face +Z. */
const FaceNormal = new Vector3(0, 0, 1)
const MarkScale = new Vector3(MarkSize, MarkSize, 1)

/** The marks of one surface group; one draw call. */
export interface ImpactMarkLayer {
  /** Adds a mark; `matrix` is in the layer parent's frame and is copied. */
  addMark: (matrix: Matrix4) => void
  clearMarks: () => void
  dispose: () => void
}

/** A mark worked out when the Shot fires, waiting for its Tracer to land. Reused. */
export interface PreparedImpactMark {
  matrix: Matrix4
  /** The Target it lands on; null for a wall or the floor. */
  target: Target | null
  /** The Target's `emergeCount` at the Shot. */
  targetEmergeCount: number
}

export type CreateImpactMarkLayer = (parent: Object3D, capacity: number) => ImpactMarkLayer

export interface ImpactMarks {
  createLayer: CreateImpactMarkLayer
  /** Null when the Shot lands on nothing. `target` is the Target `shotRay` hit, if any. */
  prepareMark: (shotRay: Readonly<ShotRay>, target: Target | undefined) => PreparedImpactMark | null
  /** Called when the Tracer lands. */
  placePreparedMark: (preparedMark: PreparedImpactMark) => void
  dispose: () => void
}

/** Every Shot lands once at most, so walls and the floor never run out and no mark is ever replaced. */
const getMaxShotsInRound = (roundTimeLimit: number, fireRate: number) => Math.ceil(roundTimeLimit * fireRate) + 1

const createPreparedMark = (): PreparedImpactMark => ({ matrix: new Matrix4(), target: null, targetEmergeCount: 0 })

/** `roundTimeLimit` is the Round's whole time, touch bonus included. */
export const createImpactMarks = (
  scene: Object3D,
  roundTimeLimit: number,
  fireRate: number,
  loadingManager: LoadingManager,
): ImpactMarks => {
  const geometry = new PlaneGeometry(1, 1)
  const texture = createImpactMarkTexture(loadingManager)
  const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })

  const createLayer: CreateImpactMarkLayer = (parent, capacity) => {
    const mesh = new InstancedMesh(geometry, material, capacity)
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.count = 0
    // Three works out the bounds once; these marks keep being added.
    mesh.frustumCulled = false
    parent.add(mesh)
    let nextIndex = 0

    const addMark = (matrix: Matrix4) => {
      mesh.setMatrixAt(nextIndex, matrix)
      mesh.instanceMatrix.needsUpdate = true
      nextIndex = (nextIndex + 1) % capacity
      mesh.count = Math.min(capacity, mesh.count + 1)
    }

    const clearMarks = () => {
      mesh.count = 0
      nextIndex = 0
    }

    const dispose = () => {
      mesh.removeFromParent()
      mesh.dispose()
    }

    return { addMark, clearMarks, dispose }
  }

  const surfaceLayer = createLayer(scene, getMaxShotsInRound(roundTimeLimit, fireRate))
  // At most one mark per Tracer in flight.
  const preparedMarks = Array.from({ length: TracerPoolSize }, createPreparedMark)
  let nextPreparedIndex = 0
  const scratchAlignment = new Quaternion()
  const scratchRoll = new Quaternion()
  const scratchMarkPosition = new Vector3()
  const scratchLocalPoint = new Vector3()

  /** Lies on the surface at `point`, facing along `normal`, at a random roll so marks don't look stamped. */
  const writeMarkMatrix = (matrix: Matrix4, point: Vector3, normal: Vector3) => {
    scratchMarkPosition.copy(point).addScaledVector(normal, MarkOffset)
    scratchAlignment.setFromUnitVectors(FaceNormal, normal)
    scratchRoll.setFromAxisAngle(FaceNormal, Math.random() * Math.PI * 2)
    matrix.compose(scratchMarkPosition, scratchAlignment.multiply(scratchRoll), MarkScale)
  }

  const prepareMark = ({ hitObject, endPoint, normal }: Readonly<ShotRay>, target: Target | undefined) => {
    const preparedMark = preparedMarks[nextPreparedIndex]
    if (!hitObject || !preparedMark) return null
    nextPreparedIndex = (nextPreparedIndex + 1) % preparedMarks.length
    // In the Target's own frame, read now: a Moving Target has moved on by the time the Tracer lands.
    if (target) writeMarkMatrix(preparedMark.matrix, target.mesh.worldToLocal(scratchLocalPoint.copy(endPoint)), FaceNormal)
    else writeMarkMatrix(preparedMark.matrix, endPoint, normal)
    preparedMark.target = target ?? null
    preparedMark.targetEmergeCount = target?.emergeCount ?? 0
    return preparedMark
  }

  const placePreparedMark = ({ matrix, target, targetEmergeCount }: PreparedImpactMark) => {
    if (!target) surfaceLayer.addMark(matrix)
    // If it has emerged again since the Shot, the pool has reused its mesh for another Target.
    else if (target.emergeCount === targetEmergeCount) target.marks.addMark(matrix)
  }

  // The Targets' layers are disposed by the Target pool.
  const dispose = () => {
    surfaceLayer.dispose()
    geometry.dispose()
    material.dispose()
    texture.dispose()
  }

  return { createLayer, prepareMark, placePreparedMark, dispose }
}
