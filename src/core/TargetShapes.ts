import { CircleGeometry, PlaneGeometry, Shape, ShapeGeometry } from 'three'
import type { BufferGeometry } from 'three'
import type { TargetShape } from '../levels/types'

const CircleSegments = 32
/** Starts the first vertex at the top, so triangles and diamonds point up. */
const PointUp = Math.PI / 2
/** A rounded square's corner radius, as a fraction of its width. */
const CornerRadiusFraction = 0.05
const CornerSegments = 8

/** ShapeGeometry's UVs are its raw x and y; this maps them to 0..1 across the shape, so art fills it. */
const fitUvsToSize = (geometry: ShapeGeometry, size: number) => {
  const positions = geometry.getAttribute('position')
  const uvs = geometry.getAttribute('uv')
  for (let index = 0; index < positions.count; index += 1) {
    uvs.setXY(index, positions.getX(index) / size + 0.5, positions.getY(index) / size + 0.5)
  }
}

const createRoundedSquareGeometry = (size: number) => {
  const radius = size * CornerRadiusFraction
  const cornerCentre = size / 2 - radius
  const outline = new Shape()
  outline.absarc(cornerCentre, cornerCentre, radius, 0, Math.PI / 2)
  outline.absarc(-cornerCentre, cornerCentre, radius, Math.PI / 2, Math.PI)
  outline.absarc(-cornerCentre, -cornerCentre, radius, Math.PI, Math.PI * 1.5)
  outline.absarc(cornerCentre, -cornerCentre, radius, Math.PI * 1.5, Math.PI * 2)
  outline.closePath()
  const geometry = new ShapeGeometry(outline, CornerSegments)
  fitUvsToSize(geometry, size)
  return geometry
}

/** Flat placeholder shapes, `size` wide, facing +Z: the camera's side of a Section's frame. */
const GeometryFactoryByShape: Readonly<Record<TargetShape, (size: number) => BufferGeometry>> = {
  square: (size) => new PlaneGeometry(size, size),
  roundedSquare: createRoundedSquareGeometry,
  circle: (size) => new CircleGeometry(size / 2, CircleSegments),
  triangle: (size) => new CircleGeometry(size / 2, 3, PointUp),
  diamond: (size) => new CircleGeometry(size / 2, 4, PointUp),
  hexagon: (size) => new CircleGeometry(size / 2, 6),
}

export const createTargetGeometry = (shape: TargetShape, size: number) => GeometryFactoryByShape[shape](size)
