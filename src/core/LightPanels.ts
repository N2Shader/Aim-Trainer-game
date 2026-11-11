// Finds the Hallway model's light panels: flat polygons in meshes named `MESH LIGHT…` (three's
// loader names them `MESH_LIGHT…`) that mark where its ceiling lights go. One mesh can hold many
// separate rectangles; each is one panel.

import { Box3, Vector3 } from 'three'
import type { BufferGeometry, Mesh, Object3D } from 'three'

const LightPanelName = /^MESH_?LIGHT/i

/** Groups the triangles' vertices by what they're joined to: one group per separate polygon. */
const getConnectedVertexGroups = (geometry: BufferGeometry): number[][] => {
  const vertexCount = geometry.attributes.position?.count ?? 0
  const parents = Array.from({ length: vertexCount }, (_, vertex) => vertex)
  const findRoot = (vertex: number): number => {
    while (parents[vertex] !== vertex) vertex = parents[vertex] ?? vertex
    return vertex
  }
  const index = geometry.index
  for (let corner = 0; index && corner < index.count; corner += 3) {
    const root = findRoot(index.getX(corner))
    parents[findRoot(index.getX(corner + 1))] = root
    parents[findRoot(index.getX(corner + 2))] = root
  }
  const groups = new Map<number, number[]>()
  parents.forEach((_, vertex) => {
    const root = findRoot(vertex)
    const group = groups.get(root)
    if (group) group.push(vertex)
    else groups.set(root, [vertex])
  })
  return [...groups.values()]
}

/** World-space bounds of each separate polygon in a light panel mesh (flat and level in this model). */
export const getPanelBounds = (mesh: Mesh): Box3[] => {
  const position = mesh.geometry.attributes.position
  if (!position) return []
  const point = new Vector3()
  return getConnectedVertexGroups(mesh.geometry).map((vertices) => {
    const bounds = new Box3()
    vertices.forEach((vertex) => bounds.expandByPoint(point.fromBufferAttribute(position, vertex).applyMatrix4(mesh.matrixWorld)))
    return bounds
  })
}

export const findLightPanelMeshes = (root: Object3D): Mesh[] => {
  root.updateMatrixWorld(true)
  const meshes: Mesh[] = []
  root.traverse((object) => {
    const mesh = object as Mesh
    if (mesh.isMesh && LightPanelName.test(mesh.name)) meshes.push(mesh)
  })
  return meshes
}
