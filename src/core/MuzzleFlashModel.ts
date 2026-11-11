// The Machine gun's muzzle flash: a glTF flipbook (one quad per frame, all sharing
// one sprite-sheet material). Its own animation only reveals the frames one after
// another and never hides them, so the frames are played here instead: each Shot
// shows them in order, one at a time, over `FlashSeconds`, then hides the flash.
// It lives in `anchor`, which MachineGunModel puts at the barrel tip, so it
// follows the gun, its recoil and every camera turn.

import { Box3, Group, PropertyBinding, Vector3 } from 'three'
import type { AnimationClip, LoadingManager, Mesh, Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import MuzzleFlashModelUrl from '../assets/models/machine_gun_muzzle_flash_test_effect.glb?url'
import { GunLayer } from './Engine'
import { disposeModelMeshes } from './ModelDisposal'

/** Seconds one Shot's flash plays; shorter than a Shot interval (0.1 s at fire rate 10) so bursts flicker. */
const FlashSeconds = 0.03
/** The flash's width in the gun rig's units, so it scales with the gun model. */
const FlashWidth = 0.15

interface FlipbookFrame {
  object: Object3D
  startSeconds: number
}

export interface MuzzleFlashModel {
  /** Placed at the barrel tip by MachineGunModel; holds the flash once it loads. */
  anchor: Group
  /** Plays the flash once for one Shot. */
  showForShot: () => void
  update: (stepSeconds: number) => void
  dispose: () => void
}

/** A frame is shown from the first key where its scale (x of each xyz key) reaches 1. */
const getFrameStartSeconds = (times: ArrayLike<number>, values: ArrayLike<number>) => {
  for (let key = 0; key < times.length; key++) {
    if ((values[key * 3] ?? 0) >= 0.5) return times[key] ?? 0
  }
  return Infinity
}

/** The flipbook frames in play order, read from the glTF's reveal animation. */
const getFlipbookFrames = (scene: Object3D, clip: AnimationClip): FlipbookFrame[] =>
  clip.tracks
    .map((track) => ({
      object: scene.getObjectByName(PropertyBinding.parseTrackName(track.name).nodeName),
      startSeconds: getFrameStartSeconds(track.times, track.values),
    }))
    .filter((frame): frame is FlipbookFrame => frame.object !== undefined)
    .sort((first, second) => first.startSeconds - second.startSeconds)

const getFrameWidth = (frame: Object3D) => {
  const size = new Box3().setFromObject(frame).getSize(new Vector3())
  return Math.max(size.x, size.y, size.z)
}

const prepareFlashScene = (scene: Object3D, frames: readonly FlipbookFrame[]) => {
  scene.traverse((object) => {
    // Drawn in the gun pass, like the gun itself.
    object.layers.set(GunLayer)
    const mesh = object as Mesh
    if (mesh.isMesh) mesh.frustumCulled = false
  })
  // The frames are scaled to ~0 when hidden; show them at full size and switch visibility instead.
  frames.forEach(({ object }) => {
    object.scale.setScalar(1)
    object.visible = false
  })
  const firstFrame = frames[0]
  if (firstFrame) scene.scale.setScalar(FlashWidth / getFrameWidth(firstFrame.object))
}

export const createMuzzleFlashModel = (loadingManager: LoadingManager): MuzzleFlashModel => {
  const anchor = new Group()
  let flashScene: Object3D | null = null
  let frames: FlipbookFrame[] = []
  let shownFrame: Object3D | null = null
  /** Seconds since the current flash started; null while hidden. */
  let flashSeconds: number | null = null
  let isDisposed = false

  const showFrame = (frame: Object3D | null) => {
    if (shownFrame) shownFrame.visible = false
    shownFrame = frame
    if (frame) frame.visible = true
  }

  const showLoadedFlash = (scene: Object3D, clips: readonly AnimationClip[]) => {
    const clip = clips[0]
    if (!clip) {
      console.warn('Muzzle flash model has no frame animation')
      disposeModelMeshes(scene)
      return
    }
    frames = getFlipbookFrames(scene, clip)
    prepareFlashScene(scene, frames)
    flashScene = scene
    anchor.add(scene)
  }

  new GLTFLoader(loadingManager).load(
    MuzzleFlashModelUrl,
    (gltf) => {
      if (isDisposed) disposeModelMeshes(gltf.scene)
      else showLoadedFlash(gltf.scene, gltf.animations)
    },
    undefined,
    (error) => console.error('Muzzle flash model failed to load', error),
  )

  const showForShot = () => {
    if (!flashScene || frames.length === 0) return
    flashSeconds = 0
    // A random roll around the barrel so consecutive flashes don't look identical.
    flashScene.rotation.z = Math.random() * Math.PI * 2
    showFrame(frames[0]?.object ?? null)
  }

  const update = (stepSeconds: number) => {
    if (flashSeconds === null) return
    flashSeconds += stepSeconds
    const frameIndex = Math.floor((flashSeconds / FlashSeconds) * frames.length)
    const frame = frames[frameIndex]
    if (frame) {
      showFrame(frame.object)
      return
    }
    showFrame(null)
    flashSeconds = null
  }

  const dispose = () => {
    isDisposed = true
    anchor.removeFromParent()
    if (flashScene) disposeModelMeshes(flashScene)
    flashScene = null
    frames = []
    shownFrame = null
  }

  return { anchor, showForShot, update, dispose }
}
