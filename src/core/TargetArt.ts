// A Target type's art: its albedo (colour, surface albedo and image, on one texture) and
// its surface's other maps. Each map shows a neutral base at once and its images are drawn
// on it when they load. A map still unloaded would sample as zero, and an ambient occlusion
// of zero renders the Target black.

import { CanvasTexture, ImageLoader, SRGBColorSpace } from 'three'
import type { LoadingManager, Texture } from 'three'
import DiamondTargetImageUrl from '../assets/textures/diamond-target.svg?url'
import CardboardAlbedoUrl from '../assets/textures/target-cardboard-albedo.jpg?url'
import CardboardAmbientOcclusionUrl from '../assets/textures/target-cardboard-ambient-occlusion.jpg?url'
import CardboardNormalUrl from '../assets/textures/target-cardboard-normal.jpg?url'
import CardboardRoughnessUrl from '../assets/textures/target-cardboard-roughness.jpg?url'
import MetalAlbedoUrl from '../assets/textures/target-metal-albedo.jpg?url'
import MetalAmbientOcclusionUrl from '../assets/textures/target-metal-ambient-occlusion.jpg?url'
import MetalNormalUrl from '../assets/textures/target-metal-normal.jpg?url'
import MetalRoughnessUrl from '../assets/textures/target-metal-roughness.jpg?url'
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

/** An image file and its turn on the Target, in radians. */
interface ImageArt {
  url: string
  rotation: number
}

const ImageArtByName: Readonly<Record<TargetImage, ImageArt>> = {
  diamondTarget: { url: DiamondTargetImageUrl, rotation: 0 },
  // The diamond's art turned 45°: an upright square, ~70% of the diamond's width.
  squareTarget: { url: DiamondTargetImageUrl, rotation: Math.PI / 4 },
}

/**
 * A surface without a normal or ambient occlusion map renders flat and unoccluded there.
 * Metalness is one value for the whole surface (0 without it). The scene has no environment
 * map, so a fully metal surface would reflect only the ceiling lights and look nearly black.
 * `scale` (1 without it) draws every map that many times larger, centred and cropped to the
 * Target, so its pattern reads bigger; the files keep their resolution, so it gets softer.
 */
interface SurfaceUrls {
  albedo: string
  normal?: string
  ambientOcclusion?: string
  roughness: string
  metalness?: number
  scale?: number
}

const SurfaceUrlsByName: Readonly<Record<TargetSurface, SurfaceUrls>> = {
  cardboard: {
    albedo: CardboardAlbedoUrl,
    normal: CardboardNormalUrl,
    ambientOcclusion: CardboardAmbientOcclusionUrl,
    roughness: CardboardRoughnessUrl,
    scale: 1,
  },
  metal: {
    albedo: MetalAlbedoUrl,
    normal: MetalNormalUrl,
    ambientOcclusion: MetalAmbientOcclusionUrl,
    roughness: MetalRoughnessUrl,
    metalness: 0.5,
  },
}

/**
 * An image drawn on a map, centred: `padding` pixels in from each edge, then `scale` times
 * that size (cropped by the map's edges) and turned by `rotation` radians.
 */
interface MapLayer {
  url: string
  padding: number
  scale: number
  rotation: number
}

const createSurfaceLayer = (url: string, scale = 1): MapLayer => ({ url, padding: 0, scale, rotation: 0 })

export interface TargetArt {
  map: Texture
  /** Null without a surface. */
  normalMap: Texture | null
  aoMap: Texture | null
  roughnessMap: Texture | null
  metalness: number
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

/**
 * Resolves null on a failed load, so one missing image never holds back the others.
 * three's ImageLoader asks for the image as `crossOrigin = 'anonymous'` (else an image from
 * another host would taint the canvas and its upload would throw) and reports to the manager.
 */
const loadImageElement = (url: string, loadingManager: LoadingManager) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    new ImageLoader(loadingManager).load(url, resolve, undefined, (error) => {
      console.error(`Target image "${url}" failed to load`, error)
      resolve(null)
    })
  })

const drawLayer = (context: CanvasRenderingContext2D, imageElement: HTMLImageElement, { padding, scale, rotation }: MapLayer) => {
  const drawSize = (ArtTextureSize - padding * 2) * scale
  context.save()
  context.translate(ArtTextureSize / 2, ArtTextureSize / 2)
  context.rotate(rotation)
  context.drawImage(imageElement, -drawSize / 2, -drawSize / 2, drawSize, drawSize)
  context.restore()
}

const drawLayersWhenLoaded = async (
  layers: readonly MapLayer[],
  context: CanvasRenderingContext2D,
  texture: CanvasTexture,
  loadingManager: LoadingManager,
) => {
  const imageElements = await Promise.all(layers.map(({ url }) => loadImageElement(url, loadingManager)))
  layers.forEach((layer, layerIndex) => {
    const imageElement = imageElements[layerIndex]
    if (imageElement) drawLayer(context, imageElement, layer)
  })
  texture.needsUpdate = true
}

const createMapTexture = (baseColor: string, layers: readonly MapLayer[], loadingManager: LoadingManager) => {
  const { canvas, context } = createMapCanvas(baseColor)
  const texture = new CanvasTexture(canvas)
  void drawLayersWhenLoaded(layers, context, texture, loadingManager)
  return texture
}

const createAlbedoMap = (
  { color, image }: TargetTypeConfig,
  surfaceUrls: SurfaceUrls | null,
  loadingManager: LoadingManager,
) => {
  const layers: MapLayer[] = []
  if (surfaceUrls) layers.push(createSurfaceLayer(surfaceUrls.albedo, surfaceUrls.scale))
  if (image) layers.push({ ...ImageArtByName[image], padding: ImagePadding, scale: 1 })
  const texture = createMapTexture(color, layers, loadingManager)
  texture.colorSpace = SRGBColorSpace
  return texture
}

const createDataMap = (baseColor: string, url: string | undefined, scale: number | undefined, loadingManager: LoadingManager) =>
  url ? createMapTexture(baseColor, [createSurfaceLayer(url, scale)], loadingManager) : null

/** Null for a type with no surface or image: it's plain colour and needs no textures. */
export const createTargetArt = (type: TargetTypeConfig, loadingManager: LoadingManager): TargetArt | null => {
  if (!type.surface && !type.image) return null
  const surfaceUrls = type.surface ? SurfaceUrlsByName[type.surface] : null
  const surfaceScale = surfaceUrls?.scale
  const map = createAlbedoMap(type, surfaceUrls, loadingManager)
  const normalMap = createDataMap(FlatNormalColor, surfaceUrls?.normal, surfaceScale, loadingManager)
  const aoMap = createDataMap(NoOcclusionColor, surfaceUrls?.ambientOcclusion, surfaceScale, loadingManager)
  const roughnessMap = createDataMap(MidRoughnessColor, surfaceUrls?.roughness, surfaceScale, loadingManager)
  const metalness = surfaceUrls?.metalness ?? 0
  const dispose = () => [map, normalMap, aoMap, roughnessMap].forEach((texture) => texture?.dispose())
  return { map, normalMap, aoMap, roughnessMap, metalness, dispose }
}
