import { Raycaster, Vector2 } from 'three'
import type { Camera, Object3D } from 'three'

export interface Shooter {
  /** Raycasts from the camera through an NDC point; returns the closest hit object. */
  castRay: (ndcX: number, ndcY: number, candidates: Object3D[]) => Object3D | null
}

export const createShooter = (camera: Camera): Shooter => {
  const raycaster = new Raycaster()
  const pointerNdc = new Vector2()

  const castRay = (ndcX: number, ndcY: number, candidates: Object3D[]) => {
    if (candidates.length === 0) return null
    pointerNdc.set(ndcX, ndcY)
    raycaster.setFromCamera(pointerNdc, camera)
    const [closestHit] = raycaster.intersectObjects(candidates, false)
    return closestHit?.object ?? null
  }

  return { castRay }
}
