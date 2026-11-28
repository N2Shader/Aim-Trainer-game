// The Section walls' material: painted metal panels (src/assets/textures/wall-panel-*),
// lit by the Hallway's lights. Until all three maps have loaded the walls are a plain lit
// colour close to the paint; an unloaded map would sample as zero (a black albedo, a broken
// normal). If one fails they stay plain.

import { MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import type { LoadingManager, Texture } from 'three'
import WallPanelAlbedoUrl from '../assets/textures/wall-panel-albedo.jpg?url'
import WallPanelNormalUrl from '../assets/textures/wall-panel-normal.jpg?url'
import WallPanelOrmUrl from '../assets/textures/wall-panel-orm.jpg?url'

/** The paint's colour, shown until (or instead of, if they fail) the maps. */
const PlainWallColor = 0x2a3542
const PlainWallRoughness = 0.8
const White = 0xffffff

export interface WallArt {
  material: MeshStandardMaterial
  dispose: () => void
}

const loadWallTexture = (loader: TextureLoader, url: string) =>
  new Promise<Texture>((resolve, reject) => {
    loader.load(url, resolve, undefined, reject)
  })

/** The panel art repeats across a wall (WallGeometry's UVs are in panel tiles). */
const setRepeating = (texture: Texture) => {
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
}

/**
 * The ORM map packs ambient occlusion (red), roughness (green) and metalness (blue), the
 * channels three reads for each, so one texture fills all three slots.
 */
const showPanelMaps = (material: MeshStandardMaterial, albedo: Texture, normal: Texture, orm: Texture) => {
  material.color.setHex(White)
  material.map = albedo
  material.normalMap = normal
  material.aoMap = orm
  material.roughnessMap = orm
  material.metalnessMap = orm
  material.roughness = 1
  material.metalness = 1
}

export const createWallArt = (loadingManager: LoadingManager): WallArt => {
  const material = new MeshStandardMaterial({ color: PlainWallColor, roughness: PlainWallRoughness, metalness: 0 })
  const loader = new TextureLoader(loadingManager)
  let isDisposed = false
  let loadedTextures: Texture[] = []

  void Promise.all([
    loadWallTexture(loader, WallPanelAlbedoUrl),
    loadWallTexture(loader, WallPanelNormalUrl),
    loadWallTexture(loader, WallPanelOrmUrl),
  ])
    .then(([albedo, normal, orm]) => {
      loadedTextures = [albedo, normal, orm]
      loadedTextures.forEach(setRepeating)
      albedo.colorSpace = SRGBColorSpace
      if (isDisposed) loadedTextures.forEach((texture) => texture.dispose())
      else showPanelMaps(material, albedo, normal, orm)
    })
    .catch((error: unknown) => console.error('Wall panel textures failed to load; walls stay plain', error))

  const dispose = () => {
    isDisposed = true
    loadedTextures.forEach((texture) => texture.dispose())
    material.dispose()
  }

  return { material, dispose }
}
