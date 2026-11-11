// The Hallway's art: one sci-fi hallway glTF, already shaped like the Camera rail's inverted U and
// modelled on the #debug blockout. It encloses the world, stops Shots and takes Impact marks; Targets
// never emerge from it (those are a Section's walls). Its own (lit, PBR) materials are kept as
// loaded, lit by its ceiling lights (HallwayLights), the bounce light and a small ambient light.
// The .glb has meshopt-compressed geometry, which
// MeshoptDecoder unpacks on load (its WebAssembly is inlined, so no extra files to serve).
// Its ~119k triangles are too many to raycast one by one at the Machine gun's fire rate, so each
// mesh gets a three-mesh-bvh bounds tree once, at load, and raycasts through it.

import type { LoadingManager, Mesh, Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { acceleratedRaycast, computeBoundsTree } from 'three-mesh-bvh'
import HallwayModelUrl from '../assets/models/sci-fi-hallway.glb?url'
import { disposeModelMeshes } from './ModelDisposal'

/**
 * The model's floor is ~0.485 m above its origin. Lowered by this, it sits at y 0, so the camera's
 * eye height and the Section walls' feet match the rail as authored. The Engine's ground lies
 * below its panel seams.
 */
const FloorDrop = 0.485

export interface HallwayModel {
  /** Everything a Shot can land on; empty until the model has loaded. */
  meshes: readonly Object3D[]
  dispose: () => void
}

const collectShootableMeshes = (root: Object3D): Mesh[] => {
  const meshes: Mesh[] = []
  root.traverse((object) => {
    const mesh = object as Mesh
    if (!mesh.isMesh) return
    computeBoundsTree.call(mesh.geometry)
    // Only these meshes use the bounds tree; every other mesh keeps three's own raycast.
    mesh.raycast = acceleratedRaycast
    meshes.push(mesh)
  })
  return meshes
}

/** `onLoaded` gets the model's root, in the scene, once the meshes are in `meshes`. `loadingManager` counts the model among the Round's files. */
export const createHallwayModel = (
  parent: Object3D,
  loadingManager: LoadingManager,
  onLoaded: (root: Object3D) => void,
): HallwayModel => {
  const meshes: Mesh[] = []
  let root: Object3D | null = null
  let isDisposed = false

  const showLoadedModel = (scene: Object3D) => {
    root = scene
    root.position.y = -FloorDrop
    parent.add(root)
    // The raycast reads world matrices, and a Shot may come before the next render updates them.
    root.updateMatrixWorld(true)
    meshes.push(...collectShootableMeshes(root))
    onLoaded(root)
  }

  new GLTFLoader(loadingManager).setMeshoptDecoder(MeshoptDecoder).load(
    HallwayModelUrl,
    (gltf) => {
      if (isDisposed) disposeModelMeshes(gltf.scene)
      else showLoadedModel(gltf.scene)
    },
    undefined,
    (error) => console.error('Hallway model failed to load', error),
  )

  const dispose = () => {
    isDisposed = true
    meshes.length = 0
    if (!root) return
    parent.remove(root)
    // The bounds trees are plain data on the geometries, freed with them.
    disposeModelMeshes(root)
    root = null
  }

  return { meshes, dispose }
}
