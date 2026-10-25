// The Camera rail's path: a centripetal Catmull-Rom curve through the Level's
// rail points. Positions along it are by progress, 0 (start) to 1 (end), by
// distance, so a Section's `at` keeps its meaning when the points change.

import { CatmullRomCurve3, Vector3 } from 'three'
import type { Vec3Tuple } from '../levels/types'

/** Progress step either side of a point, used to measure the direction of travel. */
const ForwardSampleStep = 0.001

export interface Rail {
  /** Length in metres. */
  getLength: () => number
  /** World point at `progress`, written into `out`. */
  getPointAt: (progress: number, out: Vector3) => Vector3
  /** Horizontal unit direction of travel at `progress`, written into `out`. */
  getForwardAt: (progress: number, out: Vector3) => Vector3
  /** Replaces the points (debug edits). */
  setPoints: (points: readonly Vec3Tuple[]) => void
}

const clampProgress = (progress: number) => Math.min(1, Math.max(0, progress))

export const createRail = (points: readonly Vec3Tuple[]): Rail => {
  const curve = new CatmullRomCurve3([], false, 'centripetal')
  const pointBehind = new Vector3()

  const setPoints = (nextPoints: readonly Vec3Tuple[]) => {
    if (nextPoints.length < 2) throw new Error('A Camera rail needs at least 2 points')
    curve.points = nextPoints.map(([x, y, z]) => new Vector3(x, y, z))
    curve.updateArcLengths()
  }

  const getPointAt = (progress: number, out: Vector3) => curve.getPointAt(clampProgress(progress), out)

  const getForwardAt = (progress: number, out: Vector3) => {
    curve.getPointAt(clampProgress(progress - ForwardSampleStep), pointBehind)
    curve.getPointAt(clampProgress(progress + ForwardSampleStep), out)
    out.sub(pointBehind).setY(0)
    return out.lengthSq() > 0 ? out.normalize() : out.set(0, 0, -1)
  }

  setPoints(points)

  return { getLength: () => curve.getLength(), getPointAt, getForwardAt, setPoints }
}
