// Blockout volumes for modelling the world in Blender: the Hallway's whole boxes,
// before the game cuts them down to its outer walls (layout in HallwayBoxes). Only
// their back faces render, so from inside you see the walls of the volume the
// camera travels through. Debug only; hidden until the panel shows them, because
// the game's own Hallway walls already stand in the same place.

import {
  BackSide,
  BoxGeometry,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
} from 'three'
import { getHallwayBoxes } from '../core/HallwayBoxes'
import type { HallwayBox } from '../core/HallwayBoxes'
import type { GameDebugAccess } from '../core/types'

const FillColor = 0x7c4dff
const FillOpacity = 0.18
const EdgeColor = 0xb39dff

export interface RailBlockout {
  /** Rebuilds the boxes after a Hallway or rail edit. */
  refresh: () => void
  getBoxes: () => readonly HallwayBox[]
  setVisible: (isVisible: boolean) => void
  dispose: () => void
}

export const createRailBlockout = (access: GameDebugAccess): RailBlockout => {
  const group = new Group()
  group.visible = false
  // Box sizes change with every edit, so one unit box is scaled per box.
  const boxGeometry = new BoxGeometry(1, 1, 1)
  const edgesGeometry = new EdgesGeometry(boxGeometry)
  // The polygon offset keeps the floor faces from z-fighting with the ground at y = 0.
  const fillMaterial = new MeshBasicMaterial({
    color: FillColor,
    side: BackSide,
    transparent: true,
    opacity: FillOpacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const edgeMaterial = new LineBasicMaterial({ color: EdgeColor })
  let boxes: HallwayBox[] = []
  access.scene.add(group)

  const refresh = () => {
    group.clear()
    boxes = getHallwayBoxes(access.rail, access.level.rail.points, access.level.hallway)
    boxes.forEach(({ center, yaw, width, height, length }) => {
      const box = new Group()
      box.position.copy(center)
      box.rotation.set(0, yaw, 0)
      box.scale.set(width, height, length)
      box.add(new Mesh(boxGeometry, fillMaterial), new LineSegments(edgesGeometry, edgeMaterial))
      group.add(box)
    })
  }

  const dispose = () => {
    access.scene.remove(group)
    boxGeometry.dispose()
    edgesGeometry.dispose()
    fillMaterial.dispose()
    edgeMaterial.dispose()
  }

  const setVisible = (isVisible: boolean) => {
    group.visible = isVisible
  }

  refresh()

  return { refresh, getBoxes: () => boxes, setVisible, dispose }
}
