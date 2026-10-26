// Blockout volumes for modelling the world in Blender: boxes that wrap the
// Camera rail, standing on the ground (layout in BlockoutBoxes). Only their
// back faces render, so from inside you see the walls of the volume the
// camera travels through. Debug only, never in the Level JSON.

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
import type { GameDebugAccess } from '../core/types'
import { DefaultBlockoutParams, getBlockoutBoxes } from './BlockoutBoxes'
import type { BlockoutBox, BlockoutParams } from './BlockoutBoxes'

const FillColor = 0x7c4dff
const FillOpacity = 0.18
const EdgeColor = 0xb39dff

export interface RailBlockout {
  params: BlockoutParams
  /** Rebuilds the boxes after a param or rail edit. */
  refresh: () => void
  getBoxes: () => readonly BlockoutBox[]
  setVisible: (isVisible: boolean) => void
  dispose: () => void
}

export const createRailBlockout = (access: GameDebugAccess): RailBlockout => {
  const params: BlockoutParams = { ...DefaultBlockoutParams }
  const group = new Group()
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
  let boxes: BlockoutBox[] = []
  access.scene.add(group)

  const refresh = () => {
    group.clear()
    boxes = getBlockoutBoxes(access, params)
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

  return { params, refresh, getBoxes: () => boxes, setVisible, dispose }
}
