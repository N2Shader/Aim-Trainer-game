// Finds the Machine gun's barrel tip. The gun glTF has no muzzle node, so the tip
// is the front-most face of its rigid (non-skinned) meshes along the rig's forward
// (+Z), worked out once when the model loads.

import { Matrix4, Vector3 } from 'three'
import type { Mesh, Object3D, SkinnedMesh } from 'three'

/** Vertices within this depth (rig units) of the front-most one form the muzzle face. */
const MuzzleFaceDepth = 0.005

interface MeshInRig {
  mesh: Mesh
  meshToRig: Matrix4
}

interface BarrelMesh {
  meshInRig: MeshInRig
  frontZ: number
}

const scratchVertex = new Vector3()

const getRigidMeshesInRig = (rig: Object3D): MeshInRig[] => {
  rig.updateMatrixWorld(true)
  const rigInverse = rig.matrixWorld.clone().invert()
  const meshes: MeshInRig[] = []
  rig.traverse((object) => {
    const mesh = object as Mesh
    // Skinned meshes (the arms) keep their bind pose in the geometry; only the gun parts are rigid.
    if (!mesh.isMesh || (object as SkinnedMesh).isSkinnedMesh) return
    meshes.push({ mesh, meshToRig: rigInverse.clone().multiply(mesh.matrixWorld) })
  })
  return meshes
}

const forEachVertexInRig = ({ mesh, meshToRig }: MeshInRig, visit: (vertex: Vector3) => void) => {
  const positions = mesh.geometry.getAttribute('position')
  for (let index = 0; index < positions.count; index++) {
    visit(scratchVertex.fromBufferAttribute(positions, index).applyMatrix4(meshToRig))
  }
}

const getFrontZ = (meshInRig: MeshInRig) => {
  let frontZ = -Infinity
  forEachVertexInRig(meshInRig, (vertex) => {
    frontZ = Math.max(frontZ, vertex.z)
  })
  return frontZ
}

const findBarrelMesh = (meshes: readonly MeshInRig[]) =>
  meshes.reduce<BarrelMesh | null>((best, meshInRig) => {
    const frontZ = getFrontZ(meshInRig)
    return !best || frontZ > best.frontZ ? { meshInRig, frontZ } : best
  }, null)

/** The centre of the muzzle face: the average of the vertices at the front. */
const getMuzzleCentreInRig = ({ meshInRig, frontZ }: BarrelMesh) => {
  const centre = new Vector3()
  let vertexCount = 0
  forEachVertexInRig(meshInRig, (vertex) => {
    if (vertex.z < frontZ - MuzzleFaceDepth) return
    centre.add(vertex)
    vertexCount++
  })
  return centre.divideScalar(vertexCount)
}

/**
 * Puts `anchor` at the barrel tip, as a child of the barrel's mesh so it follows
 * the fire animation's recoil, with the rig's own orientation and scale.
 */
export const attachAtMuzzle = (rig: Object3D, anchor: Object3D) => {
  const barrel = findBarrelMesh(getRigidMeshesInRig(rig))
  if (!barrel) {
    console.warn('Machine gun model has no rigid mesh to find the muzzle on')
    return
  }
  const muzzleInRig = new Matrix4().makeTranslation(getMuzzleCentreInRig(barrel))
  // anchor-in-mesh = (mesh-in-rig)⁻¹ · muzzle-in-rig
  barrel.meshInRig.meshToRig
    .clone()
    .invert()
    .multiply(muzzleInRig)
    .decompose(anchor.position, anchor.quaternion, anchor.scale)
  barrel.meshInRig.mesh.add(anchor)
}
