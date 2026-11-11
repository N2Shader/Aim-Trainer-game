// The Machine gun's first-person model (arms + gun, glTF). It is a child of the
// gameplay camera, so it follows every camera turn (pointer lock, rail glides)
// with no per-frame code. It sits on the gun layer, so the Engine draws it in
// its own pass over the world and the near plane never cuts it. Its animations
// (fire, reload, lower/raise on the rail) are in MachineGunAnimations.
// The .glb (~1.9 MB) has KTX2 (Basis) textures, which KTX2Loader transcodes to a format this GPU
// supports, and meshopt-compressed geometry, which MeshoptDecoder unpacks on load.

import { MathUtils, Vector3 } from 'three'
import type { AnimationClip, LoadingManager, Mesh, Object3D, PerspectiveCamera, WebGLRenderer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
// Decodes EXT_meshopt_compression geometry; its WebAssembly is inlined, so no extra files to serve.
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import MachineGunModelUrl from '../assets/models/machine-gun_compressed_meshopt.glb?url'
import { GunLayer } from './Engine'
import { createMachineGunAnimations } from './MachineGunAnimations'
import type { MachineGunAnimations } from './MachineGunAnimations'
import { disposeModelMeshes } from './ModelDisposal'
import { createMuzzleFlashModel } from './MuzzleFlashModel'
import { attachAtMuzzle } from './MuzzlePoint'

// KTX2Loader fetches `basis_transcoder.js` / `.wasm` by fixed name from this folder, so they
// live in `public/basis/` (copied from three/examples/jsm/libs/basis; re-copy after a three upgrade).
const BasisTranscoderPath = `${import.meta.env.BASE_URL}basis/`

const createKtx2LoaderForRenderer = (renderer: WebGLRenderer, loadingManager: LoadingManager) =>
  new KTX2Loader(loadingManager).setTranscoderPath(BasisTranscoderPath).detectSupport(renderer)

/** Where Shots leave from, in camera space, until the gun has loaded: roughly where its barrel will be. */
const FallbackMuzzleInCamera = new Vector3(0.1, -0.15, -0.6)

/** Camera-local placement. Rotation is in degrees, for the #debug sliders. */
export interface MachineGunModelTransform {
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number }
  scale: number
}

/**
 * The rig looks along +Z with its eye (its `camera` node) at (0, 0.207, -0.305);
 * turned 180° and moved by the inverse, that eye sits on the gameplay camera.
 */
export const DefaultMachineGunModelTransform: Readonly<MachineGunModelTransform> = {
  position: { x: 0, y: -0.207, z: -0.305 },
  rotation: { x: 0, y: 180, z: 0 },
  scale: 0.85,
}

export interface MachineGunModel
  extends Pick<MachineGunAnimations, 'playReload' | 'followTravel' | 'update'> {
  /** Live placement; call `applyTransform` after changing it. */
  transform: MachineGunModelTransform
  applyTransform: () => void
  /** Restarts the fire animation and the muzzle flash for one Shot. */
  playShot: () => void
  /** Writes the barrel tip's current world position into `target` and returns it. */
  getMuzzleWorldPosition: (target: Vector3) => Vector3
  dispose: () => void
}

const cloneTransform = (transform: Readonly<MachineGunModelTransform>): MachineGunModelTransform => ({
  position: { ...transform.position },
  rotation: { ...transform.rotation },
  scale: transform.scale,
})

// The glTF's own (lit, PBR) materials are kept as loaded; the Engine's ambient light lights them.
const prepareModelMeshes = (root: Object3D) => {
  root.traverse((object) => {
    // Only the gun camera sees this layer; the gameplay camera and the Shot raycast don't.
    object.layers.set(GunLayer)
    const mesh = object as Mesh
    if (!mesh.isMesh) return
    // Skinned bounds don't follow the animation; it is always in view anyway.
    mesh.frustumCulled = false
  })
}

/** `loadingManager` counts the gun, its KTX2 transcoder and the muzzle flash among the Round's files. */
export const createMachineGunModel = (
  camera: PerspectiveCamera,
  renderer: WebGLRenderer,
  loadingManager: LoadingManager,
): MachineGunModel => {
  const transform = cloneTransform(DefaultMachineGunModelTransform)
  let root: Object3D | null = null
  let animations: MachineGunAnimations | null = null
  let isDisposed = false
  const muzzleFlash = createMuzzleFlashModel(loadingManager)

  const applyTransform = () => {
    if (!root) return
    const { position, rotation, scale } = transform
    root.position.set(position.x, position.y, position.z)
    root.rotation.set(MathUtils.degToRad(rotation.x), MathUtils.degToRad(rotation.y), MathUtils.degToRad(rotation.z))
    root.scale.setScalar(scale)
  }

  const showLoadedModel = (scene: Object3D, clips: readonly AnimationClip[]) => {
    root = scene
    prepareModelMeshes(root)
    // Poses the arms first, so the muzzle is found where the gun rests.
    animations = createMachineGunAnimations(root, clips)
    attachAtMuzzle(root, muzzleFlash.anchor)
    applyTransform()
    camera.add(root)
  }

  // Its transcoder workers are only needed for this one load.
  const ktx2Loader = createKtx2LoaderForRenderer(renderer, loadingManager)
  new GLTFLoader(loadingManager).setKTX2Loader(ktx2Loader).setMeshoptDecoder(MeshoptDecoder).load(
    MachineGunModelUrl,
    (gltf) => {
      ktx2Loader.dispose()
      if (isDisposed) disposeModelMeshes(gltf.scene)
      else showLoadedModel(gltf.scene, gltf.animations)
    },
    undefined,
    (error) => {
      ktx2Loader.dispose()
      console.error('Machine gun model failed to load', error)
    },
  )

  const playShot = () => {
    animations?.playShot()
    muzzleFlash.showForShot()
  }

  // The anchor has a parent only once the gun has loaded and its barrel was found.
  const getMuzzleWorldPosition = (target: Vector3) =>
    muzzleFlash.anchor.parent
      ? muzzleFlash.anchor.getWorldPosition(target)
      : camera.localToWorld(target.copy(FallbackMuzzleInCamera))

  const update =(stepSeconds: number) => {
    animations?.update(stepSeconds)
    muzzleFlash.update(stepSeconds)
  }

  const dispose = () => {
    isDisposed = true
    // First, so the gun's disposal below doesn't reach the flash through the anchor.
    muzzleFlash.dispose()
    if (!root) return
    animations?.dispose()
    animations = null
    camera.remove(root)
    disposeModelMeshes(root)
    root = null
  }

  return {
    transform,
    applyTransform,
    playShot,
    getMuzzleWorldPosition,
    playReload: (reloadSeconds) => animations?.playReload(reloadSeconds),
    followTravel: (travelSecondsLeft) => animations?.followTravel(travelSecondsLeft),
    update,
    dispose,
  }
}
