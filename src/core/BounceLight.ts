// Fake bounce light for the Hallway: three's light probe grid (LightProbeGridWebGL), a 3D grid of
// spherical-harmonics probes over the whole model. Each probe renders a tiny cubemap of the lit
// scene once, when the model has loaded, so lit materials pick up the light the walls, floor and
// glowing panels around them reflect, varying with position. After the bake it costs one 3D
// texture lookup per lit fragment. It is on the gun layer too, so the Machine gun model gets it.
// The bake renders into float targets; a GPU that can't do that just gets no bounce.

import { Box3, Vector3 } from 'three'
import type { Object3D, Scene, WebGLRenderer } from 'three'
import { LightProbeGridWebGL } from 'three/addons/lighting/LightProbeGridWebGL.js'
import { GunLayer } from './Engine'

/** Metres between probes. Every probe is 6 renders of the scene at load, so they stay few. */
const ProbeSpacing = 8
/** Pixels per cubemap face; probes only keep low-frequency light. */
const CubemapSize = 8
/** Extra passes, each sampling the last. The first pass already captures one bounce off lit surfaces. */
const ExtraBounces = 0
/** Metres; the whole Hallway is within ~95 m of any probe. */
const CaptureFar = 120
/**
 * Metres the grid stays inside the model's bounds (sideways, up and down): probes on the bounds would
 * sit in the outer walls, floor or ceiling and see their dark backs. Past the grid, surfaces use its edge probes.
 */
const ProbeInset = new Vector3(2, 1, 2)

export interface BounceLight {
  /** Bakes the grid over `root`'s bounds with the scene as lit now. Call again after a light change. */
  bakeAround: (root: Object3D) => void
  dispose: () => void
}

const getProbeCount = (length: number) => Math.max(2, Math.round(length / ProbeSpacing) + 1)

export const createBounceLight = (scene: Scene, renderer: WebGLRenderer): BounceLight => {
  let grid: LightProbeGridWebGL | null = null
  const bounds = new Box3()
  const size = new Vector3()

  const createGridOver = (root: Object3D) => {
    bounds.setFromObject(root).expandByVector(size.copy(ProbeInset).negate()).getSize(size)
    const newGrid = new LightProbeGridWebGL(size.x, size.y, size.z, getProbeCount(size.x), getProbeCount(size.y), getProbeCount(size.z))
    bounds.getCenter(newGrid.position)
    newGrid.layers.enable(GunLayer)
    scene.add(newGrid)
    return newGrid
  }

  const bakeAround = (root: Object3D) => {
    grid ??= createGridOver(root)
    grid.bake(renderer, scene, { cubemapSize: CubemapSize, bounces: ExtraBounces, far: CaptureFar })
  }

  const dispose = () => {
    if (!grid) return
    scene.remove(grid)
    grid.dispose()
    grid = null
  }

  return { bakeAround, dispose }
}
