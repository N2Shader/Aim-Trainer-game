// Blockout volumes for modelling the world in Blender: a series of boxes that
// wrap the Camera rail, standing on the ground, each one turned along the
// rail. Only their back faces render, so from inside you see the walls of the
// volume the camera travels through. Debug only, never in the Level JSON.

import {
  BackSide,
  BoxGeometry,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three'
import type { GameDebugAccess } from '../core/types'

const FillColor = 0x7c4dff
const FillOpacity = 0.18
const EdgeColor = 0xb39dff

/** Bound to the panel. Sizes in metres. */
export interface BlockoutParams {
  boxCount: number
  width: number
  height: number
  /** Extra length on each box so neighbours overlap on the bends. */
  overlap: number
  /** Extends the first box behind the rail start. */
  startPadding: number
  /** Extends the last box past the rail end, e.g. to hold the last Section's walls. */
  endPadding: number
}

/** One box in world space, as exported. */
export interface BlockoutBox {
  center: Vector3
  /** Rotation about Y that turns the box's -Z onto the rail direction. */
  yaw: number
  width: number
  height: number
  length: number
  /** Rail progress range the box covers. */
  fromProgress: number
  toProgress: number
}

export interface RailBlockout {
  params: BlockoutParams
  /** Rebuilds the boxes after a param or rail edit. */
  refresh: () => void
  getBoxes: () => readonly BlockoutBox[]
  setVisible: (isVisible: boolean) => void
  dispose: () => void
}

const DefaultParams: BlockoutParams = {
  boxCount: 10,
  width: 22,
  height: 6,
  overlap: 2,
  startPadding: 2,
  endPadding: 14,
}

const getBoxEnds = (access: GameDebugAccess, params: BlockoutParams, index: number) => {
  const { rail } = access
  const fromProgress = index / params.boxCount
  const toProgress = (index + 1) / params.boxCount
  const start = rail.getPointAt(fromProgress, new Vector3()).setY(0)
  const end = rail.getPointAt(toProgress, new Vector3()).setY(0)
  if (index === 0) start.addScaledVector(rail.getForwardAt(0, new Vector3()), -params.startPadding)
  if (index === params.boxCount - 1) end.addScaledVector(rail.getForwardAt(1, new Vector3()), params.endPadding)
  return { start, end, fromProgress, toProgress }
}

/** Boxes in world space for the current rail and params. */
export const getBlockoutBoxes = (access: GameDebugAccess, params: BlockoutParams): BlockoutBox[] =>
  Array.from({ length: params.boxCount }, (_unused, index) => {
    const { start, end, fromProgress, toProgress } = getBoxEnds(access, params, index)
    const direction = end.clone().sub(start)
    const center = start.clone().add(end).multiplyScalar(0.5).setY(params.height / 2)
    return {
      center,
      yaw: Math.atan2(-direction.x, -direction.z),
      width: params.width,
      height: params.height,
      length: direction.length() + params.overlap,
      fromProgress,
      toProgress,
    }
  })

export const createRailBlockout = (access: GameDebugAccess): RailBlockout => {
  const params: BlockoutParams = { ...DefaultParams }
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
