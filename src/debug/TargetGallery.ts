// #debug Targets view: one Target of every type in the Level, in a row in front of the
// camera, built with the game's own shapes, art and materials and lit by the Hallway's
// lights. Not shootable and never part of the Round: its meshes are its own, not the pool's.

import { Color, Group, LoadingManager, Mesh, Quaternion, Vector3 } from 'three'
import type { BufferGeometry } from 'three'
import { createTargetArt } from '../core/TargetArt'
import type { TargetArt } from '../core/TargetArt'
import { createTargetMaterial, showTargetFlashColor, showTargetRestColor } from '../core/TargetMaterial'
import type { TargetMaterial } from '../core/TargetMaterial'
import { getTargetMaterialColor } from '../core/TargetPool'
import { createTargetGeometry } from '../core/TargetShapes'
import {
  applyDamageStepColor,
  ClearFlashDuration,
  FlashColor,
  HitFlashDuration,
  NoShootFlashColor,
  NoShootFlashDuration,
} from '../core/TargetSpawner'
import { createTargetSpec } from '../core/TargetTypes'
import type { GameDebugAccess } from '../core/types'

/** Metres from the camera to the row: about where the nearest Spawn points are. */
const RowDistance = 5
/** Space between neighbouring Targets in the row. */
const RowGap = 0.4
/** Long frames (tab switch) are clamped so a flash doesn't vanish unseen. */
const MaxFrameSeconds = 0.1

export type GalleryFlash = 'hit' | 'clear' | 'noShoot'

interface GalleryTarget {
  mesh: Mesh<BufferGeometry, TargetMaterial>
  art: TargetArt | null
  color: number
  restColor: Color
  /** Width in metres, the type's `size`. */
  size: number
  /** Damage steps it shows, undamaged included (1: none). */
  damageStepCount: number
  isNoShoot: boolean
  flashTimer: number
}

export interface TargetGallery {
  /** Type ids, left to right. */
  typeIds: readonly string[]
  /** The highest damage step any type reaches (0 when none shows damage). */
  maxDamageStep: number
  /** Darkens each Target for `step` (0 undamaged), capped at its own last step. */
  setDamageStep: (step: number) => void
  /** Hit and Clear flash every Target but No-shoot ones; No-shoot flashes only those, as in the Round. */
  showFlash: (flash: GalleryFlash) => void
  dispose: () => void
}

const createGalleryTarget = (typeId: string, access: GameDebugAccess, loadingManager: LoadingManager): GalleryTarget | null => {
  const type = access.level.targetTypes[typeId]
  if (!type) return null
  const art = createTargetArt(type, loadingManager)
  const color = getTargetMaterialColor(type, art)
  const mesh = new Mesh(createTargetGeometry(type.shape, type.size), createTargetMaterial(color, art))
  const spec = createTargetSpec(typeId, type, access.level.baseResistance)
  return {
    mesh,
    art,
    color,
    restColor: new Color(color),
    size: type.size,
    damageStepCount: spec.damageStepCount,
    isNoShoot: spec.isNoShoot,
    flashTimer: 0,
  }
}

/** Lays the Targets out left to right, centred on the group, facing +Z (the camera's side). */
const layOutRow = (targets: readonly GalleryTarget[]) => {
  const rowWidth = targets.reduce((total, { size }) => total + size, 0) + RowGap * Math.max(0, targets.length - 1)
  let left = -rowWidth / 2
  targets.forEach(({ mesh, size }) => {
    mesh.position.set(left + size / 2, 0, 0)
    left += size + RowGap
  })
}

const setFlashState = (target: GalleryTarget, color: number, duration: number) => {
  target.flashTimer = duration
  showTargetFlashColor(target.mesh.material, color)
}

const updateFlashTimer = (target: GalleryTarget, frameSeconds: number) => {
  if (target.flashTimer <= 0) return
  target.flashTimer -= frameSeconds
  if (target.flashTimer <= 0) showTargetRestColor(target.mesh.material, target.restColor)
}

/** `isShown` is read every frame: the row shows only while the Targets view is on. */
export const createTargetGallery = (access: GameDebugAccess, isShown: () => boolean): TargetGallery => {
  const { scene, camera, level } = access
  const loadingManager = new LoadingManager()
  const typeIds = Object.keys(level.targetTypes)
  const targets = typeIds
    .map((typeId) => createGalleryTarget(typeId, access, loadingManager))
    .filter((target): target is GalleryTarget => target !== null)
  const group = new Group()
  group.visible = false
  targets.forEach(({ mesh }) => group.add(mesh))
  layOutRow(targets)
  scene.add(group)

  const cameraForward = new Vector3()
  const cameraQuaternion = new Quaternion()
  let frameId = 0
  let lastFrameTime = performance.now()

  const placeInFrontOfCamera = () => {
    camera.getWorldPosition(group.position)
    camera.getWorldQuaternion(cameraQuaternion)
    cameraForward.set(0, 0, -1).applyQuaternion(cameraQuaternion)
    group.position.addScaledVector(cameraForward, RowDistance)
    group.quaternion.copy(cameraQuaternion)
  }

  const runFrame = (time: number) => {
    const frameSeconds = Math.min((time - lastFrameTime) / 1000, MaxFrameSeconds)
    lastFrameTime = time
    group.visible = isShown()
    if (group.visible) {
      placeInFrontOfCamera()
      targets.forEach((target) => updateFlashTimer(target, frameSeconds))
    }
    frameId = requestAnimationFrame(runFrame)
  }

  const setDamageStep = (step: number) =>
    targets.forEach((target) => {
      const reachedStep = Math.min(Math.round(step), target.damageStepCount - 1)
      applyDamageStepColor(target.restColor, target.color, reachedStep / target.damageStepCount)
      if (target.flashTimer <= 0) showTargetRestColor(target.mesh.material, target.restColor)
    })

  const showFlash = (flash: GalleryFlash) =>
    targets.forEach((target) => {
      if (flash === 'noShoot') {
        if (target.isNoShoot) setFlashState(target, NoShootFlashColor, NoShootFlashDuration)
        return
      }
      if (target.isNoShoot) return
      setFlashState(target, FlashColor, flash === 'hit' ? HitFlashDuration : ClearFlashDuration)
    })

  const dispose = () => {
    cancelAnimationFrame(frameId)
    scene.remove(group)
    targets.forEach(({ mesh, art }) => {
      mesh.geometry.dispose()
      mesh.material.dispose()
      art?.dispose()
    })
  }

  const maxDamageStep = Math.max(0, ...targets.map(({ damageStepCount }) => damageStepCount - 1))
  frameId = requestAnimationFrame(runFrame)

  return { typeIds, maxDamageStep, setDamageStep, showFlash, dispose }
}
