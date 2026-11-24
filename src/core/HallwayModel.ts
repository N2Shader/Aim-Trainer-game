// The Hallway's art: the glTF the Level JSON names (`hallway.model`; Level 1's is a sci-fi hallway
// already shaped like the Camera rail's inverted U), modelled on the #debug blockout. A missing or
// failed model calls `onMissing`. It encloses the world, stops Shots and takes Impact marks; Targets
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

export interface HallwayModelOptions {
  /** The Level's model (ModelFiles); null when its file name matches no model. */
  modelUrl: string | null
  /** Counts the model among the Round's files. */
  loadingManager: LoadingManager
  /** Gets the model's root, in the scene, once the meshes are in `meshes`. */
  onLoaded: (root: Object3D) => void
  /** No model: its file is missing or failed to load. Called before the manager counts it as done. */
  onMissing: () => void
}

export const createHallwayModel = (
  parent: Object3D,
  { modelUrl, loadingManager, onLoaded, onMissing }: HallwayModelOptions,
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

  const loadHallwayModelFromUrl = (url: string) =>
    new GLTFLoader(loadingManager).setMeshoptDecoder(MeshoptDecoder).load(
      url,
      (gltf) => {
        if (isDisposed) disposeModelMeshes(gltf.scene)
        else showLoadedModel(gltf.scene)
      },
      undefined,
      (error) => {
        console.error('Hallway model failed to load', error)
        if (!isDisposed) onMissing()
      },
    )

  if (modelUrl) loadHallwayModelFromUrl(modelUrl)
  else {
    console.error('The Level names a Hallway model that is not in src/assets/models')
    onMissing()
  }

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
