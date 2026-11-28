// A Section wall's box, sized in metres, with UVs in panel tiles: the wall panel art is a
// square panel, so the front shows whole panels as tall as the wall (stretched a little
// sideways to fit a whole count across), and the sides and top show the same panel scale.

import { BoxGeometry } from 'three'
import { WallDepth } from './SpawnPoints'

/** BoxGeometry builds its faces in this order, four vertices each (one segment per side). */
const VerticesPerFace = 4

interface PanelTile {
  width: number
  height: number
}

/** One panel tile as tall as the wall, and a whole number of them across its width. */
const getPanelTileForWall = (width: number, height: number): PanelTile => {
  const panelsAcross = Math.max(1, Math.round(width / height))
  return { width: width / panelsAcross, height }
}

/** Each face's size along its u and v, in BoxGeometry's face order: +x, -x, +y, -y, +z, -z. */
const getFaceSizes = (width: number, height: number) => {
  const side = [WallDepth, height] as const
  const top = [width, WallDepth] as const
  const front = [width, height] as const
  return [side, side, top, top, front, front]
}

export const createWallGeometry = (width: number, height: number) => {
  const geometry = new BoxGeometry(width, height, WallDepth)
  const tile = getPanelTileForWall(width, height)
  const uvs = geometry.getAttribute('uv')
  getFaceSizes(width, height).forEach(([faceU, faceV], faceIndex) => {
    const firstVertex = faceIndex * VerticesPerFace
    for (let vertex = firstVertex; vertex < firstVertex + VerticesPerFace; vertex++) {
      uvs.setXY(vertex, (uvs.getX(vertex) * faceU) / tile.width, (uvs.getY(vertex) * faceV) / tile.height)
    }
  })
  uvs.needsUpdate = true
  return geometry
}
