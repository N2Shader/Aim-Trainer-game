import { CircleGeometry, PlaneGeometry } from 'three'
import type { BufferGeometry } from 'three'
import type { TargetShape } from '../levels/types'

const CircleSegments = 32
/** Starts the first vertex at the top, so triangles and diamonds point up. */
const PointUp = Math.PI / 2

/** Flat placeholder shapes, `size` wide, facing +Z: the camera's side of a Section's frame. */
const GeometryFactoryByShape: Readonly<Record<TargetShape, (size: number) => BufferGeometry>> = {
  square: (size) => new PlaneGeometry(size, size),
  circle: (size) => new CircleGeometry(size / 2, CircleSegments),
  triangle: (size) => new CircleGeometry(size / 2, 3, PointUp),
  diamond: (size) => new CircleGeometry(size / 2, 4, PointUp),
  hexagon: (size) => new CircleGeometry(size / 2, 6),
}

export const createTargetGeometry = (shape: TargetShape, size: number) => GeometryFactoryByShape[shape](size)
