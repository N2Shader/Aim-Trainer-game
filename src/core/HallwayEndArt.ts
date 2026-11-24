// The fake corridor's art for a Hallway end, painted on canvases at load (no files to fetch): side
// walls, ceiling, floor and the closed door at the back. It copies the Hallway model's look in its
// own palette (dark metal and plastic panels, a glossy grey floor, two rows of ceiling light strips
// every ModuleLength metres, yellow hazard stripes), since the model itself has no textures.
// Each painter draws in metres with y up, so v 0 is the floor (or the plane's side) and v 1 the top.

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/** Metres between the Hallway model's ceiling light strips along a corridor: the walls, floor and ceiling repeat at it. */
export const ModuleLength = 8.7

const Palette = {
  metal: '#4a4f57',
  plastic: '#2b2e33',
  black: '#16181b',
  floor: '#6a7078',
  ceiling: '#5a6068',
  seam: '#0d0e10',
  bevel: '#7d848e',
  yellow: '#dcc400',
  light: '#f4f8ff',
  glow: 'rgba(244, 248, 255, 0.10)',
  portalLight: '#bfe9ff',
}
/** ~3 cm a pixel: the nearest Hallway end is ~14 m from the camera. Both ends of Level 1 share one set (~4.5 MB of GPU memory). */
const PixelsPerMetre = 32
const SeamWidth = 0.05
/** The Hallway model's two rows of light strips, each this far to the side of the corridor's middle. */
const LightRowOffset = 7.6
const LightStripWidth = 0.7
const LightStripGap = 0.47

/** A 2D context that draws in metres, x right and y up. */
type MetreCanvas = CanvasRenderingContext2D

const createMetreCanvas = (widthMetres: number, heightMetres: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(widthMetres * PixelsPerMetre)
  canvas.height = Math.ceil(heightMetres * PixelsPerMetre)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('No 2D canvas context for the Hallway end art')
  context.setTransform(canvas.width / widthMetres, 0, 0, -canvas.height / heightMetres, 0, canvas.height)
  return { canvas, context }
}

const fillBox = (context: MetreCanvas, color: string, x: number, y: number, width: number, height: number) => {
  context.fillStyle = color
  context.fillRect(x, y, width, height)
}

/** A panel's edge: a dark seam with a light bevel just above it. */
const drawSeamAcross = (context: MetreCanvas, y: number, width: number) => {
  fillBox(context, Palette.seam, 0, y - SeamWidth / 2, width, SeamWidth)
  fillBox(context, Palette.bevel, 0, y + SeamWidth / 2, width, SeamWidth / 2)
}

const drawSeamUp = (context: MetreCanvas, x: number, fromY: number, toY: number) =>
  fillBox(context, Palette.seam, x - SeamWidth / 2, fromY, SeamWidth, toY - fromY)

const drawHazardStripes = (context: MetreCanvas, x: number, y: number, width: number, height: number) => {
  context.save()
  context.beginPath()
  context.rect(x, y, width, height)
  context.clip()
  fillBox(context, Palette.black, x, y, width, height)
  context.fillStyle = Palette.yellow
  for (let stripeX = x - height; stripeX < x + width; stripeX += height) {
    context.beginPath()
    context.moveTo(stripeX, y)
    context.lineTo(stripeX + height / 2, y)
    context.lineTo(stripeX + height, y + height)
    context.lineTo(stripeX + height / 2, y + height)
    context.fill()
  }
  context.restore()
}

/** One module of a side wall: u along the corridor, v up. */
const paintWall = (height: number) => {
  const { canvas, context } = createMetreCanvas(ModuleLength, height)
  fillBox(context, Palette.plastic, 0, 0, ModuleLength, height)
  fillBox(context, Palette.metal, 0, 0, ModuleLength, 1)
  fillBox(context, Palette.metal, 0, 3.6, ModuleLength, 7)
  ;[1, 3.6, 7.1, 10.6].forEach((y) => drawSeamAcross(context, y, ModuleLength))
  drawSeamUp(context, ModuleLength / 2, 3.6, 10.6)
  // The black rib between modules, with a thin light along it.
  fillBox(context, Palette.black, 0, 1, 1.5, height - 2)
  fillBox(context, Palette.portalLight, 0.72, 4, 0.06, 6)
  drawSeamUp(context, 0, 1, height - 1)
  drawSeamUp(context, 1.5, 1, height - 1)
  return canvas
}

/** One module of the ceiling: u across the corridor, v along it. */
const paintCeiling = (width: number) => {
  const { canvas, context } = createMetreCanvas(width, ModuleLength)
  fillBox(context, Palette.ceiling, 0, 0, width, ModuleLength)
  fillBox(context, Palette.metal, 0, 0, 1, ModuleLength)
  fillBox(context, Palette.metal, width - 1, 0, 1, ModuleLength)
  drawSeamUp(context, 1, 0, ModuleLength)
  drawSeamUp(context, width - 1, 0, ModuleLength)
  ;[-LightRowOffset, LightRowOffset].forEach((offset) => {
    const x = width / 2 + offset - LightStripWidth / 2
    fillBox(context, Palette.black, x - 0.15, 0, LightStripWidth + 0.3, ModuleLength)
    fillBox(context, Palette.light, x, LightStripGap / 2, LightStripWidth, ModuleLength - LightStripGap)
  })
  return canvas
}

/** One module of the floor: u across the corridor, v along it. Glossy, so the light strips show as soft bands. */
const paintFloor = (width: number) => {
  const { canvas, context } = createMetreCanvas(width, ModuleLength)
  fillBox(context, Palette.floor, 0, 0, width, ModuleLength)
  ;[-LightRowOffset, LightRowOffset].forEach((offset) => fillBox(context, Palette.glow, width / 2 + offset - 1.5, 0, 3, ModuleLength))
  fillBox(context, Palette.plastic, width / 2 - 1, 0, 2, ModuleLength)
  fillBox(context, Palette.plastic, width / 2 + 4.5, 0, 1, ModuleLength)
  ;[0, ModuleLength / 3, (2 * ModuleLength) / 3].forEach((y) => drawSeamAcross(context, y, width))
  for (let x = width / 8; x < width; x += width / 4) drawSeamUp(context, x, 0, ModuleLength)
  return canvas
}

/** The closed door at the fake corridor's end: u across, v up. */
const paintDoor = (width: number, height: number) => {
  const { canvas, context } = createMetreCanvas(width, height)
  const frame = 1.6
  const leafWidth = width / 2 - frame
  const leafHeight = height - frame - 2
  fillBox(context, Palette.plastic, 0, 0, width, height)
  fillBox(context, Palette.metal, frame - 0.4, 0, width - 2 * frame + 0.8, leafHeight + 0.4)
  ;[frame, width / 2].forEach((x) => {
    fillBox(context, Palette.metal, x + 0.05, 0, leafWidth - 0.1, leafHeight)
    for (let y = 2.5; y < leafHeight; y += 2.5) fillBox(context, Palette.black, x + 0.6, y, leafWidth - 1.2, 0.35)
  })
  drawSeamUp(context, width / 2, 0, leafHeight)
  drawHazardStripes(context, frame, 0.3, width - 2 * frame, 0.8)
  drawHazardStripes(context, frame - 0.4, leafHeight + 0.4, width - 2 * frame + 0.8, 0.6)
  ;[frame - 0.9, width - frame + 0.7].forEach((x) => fillBox(context, Palette.portalLight, x, 1, 0.2, leafHeight - 1))
  return canvas
}

const createArtTexture = (canvas: HTMLCanvasElement) => {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  return texture
}

export interface HallwayEndArt {
  wallMap: CanvasTexture
  ceilingMap: CanvasTexture
  floorMap: CanvasTexture
  doorMap: CanvasTexture
  dispose: () => void
}

/** The art for an opening of this size, in metres. */
export const createHallwayEndArt = (width: number, height: number): HallwayEndArt => {
  const art = {
    wallMap: createArtTexture(paintWall(height)),
    ceilingMap: createArtTexture(paintCeiling(width)),
    floorMap: createArtTexture(paintFloor(width)),
    doorMap: createArtTexture(paintDoor(width, height)),
  }
  const dispose = () => Object.values(art).forEach((texture) => texture.dispose())
  return { ...art, dispose }
}
