// Placeholder Shot cue: one pre-allocated quad fixed to the camera near the
// bottom of the view, shown briefly on every Shot. No per-Shot allocations.

import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { PerspectiveCamera } from 'three'

const FlashColor = 0xffe08a
const FlashSize = 0.08
/** Seconds the flash stays visible; shorter than a shot interval so bursts flicker. */
const FlashDuration = 0.04
/** Camera-local position: centred, near the bottom edge, 1 unit ahead. */
const FlashOffset = { x: 0, y: -0.42, z: -1 }
/** Drawn after everything else so scenery never hides it. */
const FlashRenderOrder = 1000

export interface MuzzleFlash {
  /** Shows the flash for one Shot. */
  showForShot: () => void
  update: (stepSeconds: number) => void
  dispose: () => void
}

export const createMuzzleFlash = (camera: PerspectiveCamera): MuzzleFlash => {
  const geometry = new PlaneGeometry(FlashSize, FlashSize)
  const material = new MeshBasicMaterial({ color: FlashColor, depthTest: false, depthWrite: false })
  const mesh = new Mesh(geometry, material)
  mesh.position.set(FlashOffset.x, FlashOffset.y, FlashOffset.z)
  mesh.renderOrder = FlashRenderOrder
  mesh.visible = false
  camera.add(mesh)

  let flashSecondsLeft = 0

  const showForShot = () => {
    flashSecondsLeft = FlashDuration
    // Random roll so consecutive flashes don't look identical.
    mesh.rotation.z = Math.random() * Math.PI
    mesh.visible = true
  }

  const update = (stepSeconds: number) => {
    if (!mesh.visible) return
    flashSecondsLeft -= stepSeconds
    if (flashSecondsLeft <= 0) mesh.visible = false
  }

  const dispose = () => {
    camera.remove(mesh)
    geometry.dispose()
    material.dispose()
  }

  return { showForShot, update, dispose }
}
