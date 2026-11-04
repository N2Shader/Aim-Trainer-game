// A Target type's art: its albedo (colour, surface albedo and image, on one texture) and
// its surface's other maps. Each map shows a neutral base at once and its images are drawn
// on it when they load. A map still unloaded would sample as zero, and an ambient occlusion
// of zero renders the Target black.

import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Texture } from 'three'
import DiamondTargetImageUrl from '../assets/textures/diamond-target.svg?url'
import WornPlateAlbedoUrl from '../assets/textures/target-worn-plate-albedo.jpg?url'
import WornPlateAoUrl from '../assets/textures/target-worn-plate-ao.jpg?url'
import WornPlateNormalUrl from '../assets/textures/target-worn-plate-normal.png?url'
import WornPlateRoughnessUrl from '../assets/textures/target-worn-plate-roughness.jpg?url'
import type { TargetImage, TargetSurface, TargetTypeConfig } from '../levels/types'

/** Pixels per side. Sharp at the closest a Target gets; mipmaps cover the distance. */
const ArtTextureSize = 512
/** Space between the image and each edge of the Target, as a fraction of its width. */
const ImagePaddingFraction = 0.12
const ImagePadding = ArtTextureSize * ImagePaddingFraction

/** What each map means before its image loads: flat, unoccluded, mid roughness. */
const FlatNormalColor = '#8080ff'
const NoOcclusionColor = '#ffffff'
const MidRoughnessColor = '#808080'

const ImageUrlByName: Readonly<Record<TargetImage, string>> = {
  diamondTarget: DiamondTargetImageUrl,
}

interface SurfaceUrls {
  albedo: string
  normal: string
  ambientOcclusion: string
  roughness: string
}

const SurfaceUrlsByName: Readonly<Record<TargetSurface, SurfaceUrls>> = {
  wornPlate: {
    albedo: WornPlateAlbedoUrl,
    normal: WornPlateNormalUrl,
    ambientOcclusion: WornPlateAoUrl,
    roughness: WornPlateRoughnessUrl,
  },
}

/** An image drawn on a map, `padding` pixels in from each edge. */
interface MapLayer {
  url: string
  padding: number
}

export interface TargetArt {
  map: Texture
  /** Null without a surface. */
  normalMap: Texture | null
  aoMap: Texture | null
  roughnessMap: Texture | null
  dispose: () => void
}

const createMapCanvas = (baseColor: string) => {
  const canvas = document.createElement('canvas')
  canvas.width = ArtTextureSize
  canvas.height = ArtTextureSize
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Target art needs a 2D canvas')
  context.fillStyle = baseColor
  context.fillRect(0, 0, ArtTextureSize, ArtTextureSize)
  return { canvas, context }
}

/** Resolves null on a failed load, so one missing image never holds back the others. */
const loadImageElement = (url: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const imageElement = new Image()
    // Without it, an image from another host would taint the canvas and its upload would throw.
    imageElement.crossOrigin = 'anonymous'
    imageElement.onload = () => resolve(imageElement)
    imageElement.onerror = (error) => {
      console.error(`Target image "${url}" failed to load`, error)
      resolve(null)
    }
    imageElement.src = url
  })

const drawLayersWhenLoaded = async (
  layers: readonly MapLayer[],
  context: CanvasRenderingContext2D,
  texture: CanvasTexture,
) => {
  const imageElements = await Promise.all(layers.map(({ url }) => loadImageElement(url)))
  layers.forEach(({ padding }, layerIndex) => {
    const imageElement = imageElements[layerIndex]
    const drawSize = ArtTextureSize - padding * 2
    if (imageElement) context.drawImage(imageElement, padding, padding, drawSize, drawSize)
  })
  texture.needsUpdate = true
}

const createMapTexture = (baseColor: string, layers: readonly MapLayer[]) => {
  const { canvas, context } = createMapCanvas(baseColor)
  const texture = new CanvasTexture(canvas)
  void drawLayersWhenLoaded(layers, context, texture)
  return texture
}

const createAlbedoMap = ({ color, image }: TargetTypeConfig, surfaceUrls: SurfaceUrls | null) => {
  const layers: MapLayer[] = []
  if (surfaceUrls) layers.push({ url: surfaceUrls.albedo, padding: 0 })
  if (image) layers.push({ url: ImageUrlByName[image], padding: ImagePadding })
  const texture = createMapTexture(color, layers)
  texture.colorSpace = SRGBColorSpace
  return texture
}

const createDataMap = (baseColor: string, url: string | undefined) =>
  url ? createMapTexture(baseColor, [{ url, padding: 0 }]) : null

/** Null for a type with no surface or image: it's plain colour and needs no textures. */
export const createTargetArt = (type: TargetTypeConfig): TargetArt | null => {
  if (!type.surface && !type.image) return null
  const surfaceUrls = type.surface ? SurfaceUrlsByName[type.surface] : null
  const map = createAlbedoMap(type, surfaceUrls)
  const normalMap = createDataMap(FlatNormalColor, surfaceUrls?.normal)
  const aoMap = createDataMap(NoOcclusionColor, surfaceUrls?.ambientOcclusion)
  const roughnessMap = createDataMap(MidRoughnessColor, surfaceUrls?.roughness)
  const dispose = () => [map, normalMap, aoMap, roughnessMap].forEach((texture) => texture?.dispose())
  return { map, normalMap, aoMap, roughnessMap, dispose }
}
