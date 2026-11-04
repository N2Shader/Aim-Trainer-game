// The walls and ceiling around the Camera rail, so a Round happens inside a place.
// Unlike a Section's walls, Targets never emerge from these: they only enclose the
// world, stop Shots and take Impact marks. They are placeholders for the Level's art
// (ticket 15), and their layout is the same one #debug exports for modelling that art.

import { EdgesGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { Object3D } from 'three'
import type { LevelConfig } from '../levels/types'
import { getHallwayBoxes } from './HallwayBoxes'
import type { HallwayBox } from './HallwayBoxes'
import { getHallwayWallPanels } from './HallwayPanels'
import type { HallwayWallPanel } from './HallwayPanels'
import type { Rail } from './Rail'

// Lighter than a Section's walls, so those stand out in front of these and dark Impact marks show.
const WallColor = 0x3a4758
// Darker than the walls: everything is unlit, so one colour would flatten walls and ceiling into one shape.
const CeilingColor = 0x1a2029
// For the same reason, a line along every wall's edges shows where the corners are.
const EdgeColor = 0x6b7d94
/** Tips a plane that faces +Z to face straight down. */
const FaceDown = Math.PI / 2

export interface Hallway {
  /** Everything a Shot can land on; refilled by `rebuild`. */
  meshes: readonly Object3D[]
  /** Builds the walls again from the Level's current rail and Hallway settings, e.g. after a #debug edit. */
  rebuild: () => void
  dispose: () => void
}

export const createHallway = (parent: Object3D, rail: Rail, level: LevelConfig): Hallway => {
  // One unit plane, scaled per panel, as the Section walls do with their box. Its +Z is its only
  // visible and shootable side, which always faces into the Hallway because the camera stays inside.
  const geometry = new PlaneGeometry(1, 1)
  const edgesGeometry = new EdgesGeometry(geometry)
  const wallMaterial = new MeshBasicMaterial({ color: WallColor })
  const ceilingMaterial = new MeshBasicMaterial({ color: CeilingColor })
  const edgeMaterial = new LineBasicMaterial({ color: EdgeColor })
  const group = new Group()
  const meshes: Mesh[] = []
  parent.add(group)

  const addWall = ({ start, end, inward }: HallwayWallPanel) => {
    const { height } = level.hallway
    const mesh = new Mesh(geometry, wallMaterial)
    mesh.position.set((start.x + end.x) / 2, height / 2, (start.z + end.z) / 2)
    mesh.scale.set(Math.hypot(end.x - start.x, end.z - start.z), height, 1)
    // Turns the plane's +Z onto the direction the wall faces.
    mesh.rotation.y = Math.atan2(inward.x, inward.z)
    // A child, so it is scaled with the wall; Shots ignore it because the raycast doesn't look at children.
    mesh.add(new LineSegments(edgesGeometry, edgeMaterial))
    group.add(mesh)
    meshes.push(mesh)
  }

  // Ceilings aren't cut like the walls: where two overlap they are the same colour at the same height, so nothing shows.
  const addCeiling = ({ center, yaw, width, height, length }: HallwayBox) => {
    const mesh = new Mesh(geometry, ceilingMaterial)
    mesh.position.set(center.x, height, center.z)
    mesh.scale.set(width, length, 1)
    // YXZ: tip it to face down first, then turn it with its box.
    mesh.rotation.set(FaceDown, yaw, 0, 'YXZ')
    group.add(mesh)
    meshes.push(mesh)
  }

  const rebuild = () => {
    // The meshes only share the geometries and materials above, so there is nothing else to free.
    group.clear()
    meshes.length = 0
    const boxes = getHallwayBoxes(rail, level.rail.points, level.hallway)
    getHallwayWallPanels(boxes).forEach(addWall)
    boxes.forEach(addCeiling)
  }

  const dispose = () => {
    parent.remove(group)
    geometry.dispose()
    edgesGeometry.dispose()
    wallMaterial.dispose()
    ceilingMaterial.dispose()
    edgeMaterial.dispose()
  }

  rebuild()

  return { meshes, rebuild, dispose }
}
