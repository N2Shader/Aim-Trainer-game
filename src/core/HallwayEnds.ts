// The Hallway ends: one interior-mapped plane (HallwayEndMaterial) across each open end of the
// Hallway model that the Level JSON lists in `hallway.ends`, so the player sees a corridor going on
// to a closed door instead of the void past the model. Hidden until the model is up (the blockout's
// placeholder never shows them). Not among the shootable meshes: a Shot passes through, as it would
// down a real corridor. Ends of the same size share one set of painted art.

import { MathUtils, Mesh, PlaneGeometry } from 'three'
import type { Object3D } from 'three'
import type { HallwayEndConfig } from '../levels/types'
import { createHallwayEndArt } from './HallwayEndArt'
import type { HallwayEndArt } from './HallwayEndArt'
import { createHallwayEndMaterial, DefaultHallwayEndLook } from './HallwayEndMaterial'
import type { HallwayEndLook, HallwayEndMaterial } from './HallwayEndMaterial'

export interface HallwayEnds {
  /** Shared by every end; call `applyHallwayEndSettings` after changing it. */
  look: HallwayEndLook
  /** Re-reads the look and each end's `depth` from the Level config (#debug edits). */
  applyHallwayEndSettings: () => void
  /** Shows the ends, once the Hallway model has loaded. */
  show: () => void
  dispose: () => void
}

interface HallwayEndPlane {
  config: HallwayEndConfig
  mesh: Mesh<PlaneGeometry>
  endMaterial: HallwayEndMaterial
}

/** A plane of the opening's size, its bottom edge at its origin, facing +Z. */
const createEndGeometry = ({ width, height }: HallwayEndConfig) => new PlaneGeometry(width, height).translate(0, height / 2, 0)

export const createHallwayEnds = (parent: Object3D, configs: readonly HallwayEndConfig[]): HallwayEnds => {
  const look: HallwayEndLook = { ...DefaultHallwayEndLook }
  const artBySize = new Map<string, HallwayEndArt>()

  const getArtForSize = ({ width, height }: HallwayEndConfig) => {
    const key = `${width}x${height}`
    const art = artBySize.get(key) ?? createHallwayEndArt(width, height)
    artBySize.set(key, art)
    return art
  }

  const createEndPlane = (config: HallwayEndConfig): HallwayEndPlane => {
    const endMaterial = createHallwayEndMaterial(getArtForSize(config))
    const mesh = new Mesh(createEndGeometry(config), endMaterial.material)
    mesh.position.set(...config.position)
    mesh.rotation.y = MathUtils.degToRad(config.yaw)
    mesh.visible = false
    parent.add(mesh)
    return { config, mesh, endMaterial }
  }

  const planes = configs.map(createEndPlane)

  const applyHallwayEndSettings = () => planes.forEach(({ config, endMaterial }) => endMaterial.applyRoomAndLook(config, look))

  const show = () =>
    planes.forEach(({ mesh }) => {
      mesh.visible = true
    })

  const dispose = () => {
    planes.forEach(({ mesh, endMaterial }) => {
      parent.remove(mesh)
      mesh.geometry.dispose()
      endMaterial.material.dispose()
    })
    artBySize.forEach((art) => art.dispose())
    artBySize.clear()
  }

  applyHallwayEndSettings()

  return { look, applyHallwayEndSettings, show, dispose }
}
