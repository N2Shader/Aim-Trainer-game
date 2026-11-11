import { Raycaster, Vector2, Vector3 } from 'three'
import type { Camera, Object3D } from 'three'

/** Metres a Shot that lands on nothing is drawn for, along its ray. */
const MissDistance = 50

export interface ShotRay {
  /** The closest candidate on the ray; null when the Shot lands on nothing. */
  hitObject: Object3D | null
  /** World point where the Shot ends: on `hitObject`, or MissDistance along the ray. */
  endPoint: Vector3
  /** World direction `hitObject`'s surface faces at `endPoint`; only meaningful with a `hitObject`. */
  normal: Vector3
}

export interface Shooter {
  /** Raycasts from the camera through an NDC point. Returns one reused object, overwritten by the next call. */
  castShotRay: (ndcX: number, ndcY: number, candidates: Object3D[]) => Readonly<ShotRay>
}

export const createShooter = (camera: Camera): Shooter => {
  const raycaster = new Raycaster()
  const pointerNdc = new Vector2()
  const shotRay: ShotRay = { hitObject: null, endPoint: new Vector3(), normal: new Vector3(0, 0, 1) }

  const castShotRay = (ndcX: number, ndcY: number, candidates: Object3D[]) => {
    pointerNdc.set(ndcX, ndcY)
    raycaster.setFromCamera(pointerNdc, camera)
    const [closestHit] = raycaster.intersectObjects(candidates, false)
    shotRay.hitObject = closestHit?.object ?? null
    if (closestHit) shotRay.endPoint.copy(closestHit.point)
    else raycaster.ray.at(MissDistance, shotRay.endPoint)
    if (closestHit?.face) shotRay.normal.copy(closestHit.face.normal).transformDirection(closestHit.object.matrixWorld)
    // Double-sided art (the Hallway model) can be hit from its back face; the normal must face the Shot.
    if (shotRay.normal.dot(raycaster.ray.direction) > 0) shotRay.normal.negate()
    return shotRay
  }

  return { castShotRay }
}
