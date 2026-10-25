// Draws the Camera rail in the scene: the curve, its editable points (white)
// and a marker on the ground at each Section's stop (cyan).

import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
} from 'three'
import type { GameDebugAccess } from '../core/types'

const RailSampleCount = 300
const RailColor = 0xffd400
const PointColor = 0xffffff
const SectionColor = 0x00e5ff
const MarkerRadius = 0.25
const SectionMarkerScale = 2
/** Section markers sit on the ground, out of the camera's way. */
const SectionMarkerHeight = 0.3

export interface RailHelper {
  /** Redraws everything after an edit of the rail points or a Section's `at`. */
  refresh: () => void
  setVisible: (isVisible: boolean) => void
  dispose: () => void
}

export const createRailHelper = ({ scene, rail, level }: GameDebugAccess): RailHelper => {
  const group = new Group()
  const linePositions = new BufferAttribute(new Float32Array((RailSampleCount + 1) * 3), 3)
  const lineGeometry = new BufferGeometry().setAttribute('position', linePositions)
  const lineMaterial = new LineBasicMaterial({ color: RailColor })
  const markerGeometry = new SphereGeometry(MarkerRadius, 12, 8)
  const pointMaterial = new MeshBasicMaterial({ color: PointColor })
  const sectionMaterial = new MeshBasicMaterial({ color: SectionColor })
  const pointMarkers = level.rail.points.map(() => new Mesh(markerGeometry, pointMaterial))
  const sectionMarkers = level.sections.map(() => {
    const marker = new Mesh(markerGeometry, sectionMaterial)
    marker.scale.setScalar(SectionMarkerScale)
    return marker
  })
  const sample = new Vector3()
  group.add(new Line(lineGeometry, lineMaterial), ...pointMarkers, ...sectionMarkers)
  scene.add(group)

  const drawRailLine = () => {
    for (let index = 0; index <= RailSampleCount; index++) {
      rail.getPointAt(index / RailSampleCount, sample)
      linePositions.setXYZ(index, sample.x, sample.y, sample.z)
    }
    linePositions.needsUpdate = true
    lineGeometry.computeBoundingSphere()
  }

  const refresh = () => {
    drawRailLine()
    pointMarkers.forEach((marker, index) => {
      const point = level.rail.points[index]
      if (point) marker.position.set(...point)
    })
    sectionMarkers.forEach((marker, index) => {
      const section = level.sections[index]
      if (!section) return
      rail.getPointAt(section.at, marker.position)
      marker.position.y = SectionMarkerHeight
    })
  }

  const dispose = () => {
    scene.remove(group)
    lineGeometry.dispose()
    lineMaterial.dispose()
    markerGeometry.dispose()
    pointMaterial.dispose()
    sectionMaterial.dispose()
  }

  const setVisible = (isVisible: boolean) => {
    group.visible = isVisible
  }

  refresh()

  return { refresh, setVisible, dispose }
}
