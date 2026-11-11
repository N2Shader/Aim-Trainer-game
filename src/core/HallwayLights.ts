// The Hallway's ceiling lights. Each light panel the model marks (LightPanels) gets one
// RectAreaLight of its size, shining down, and the panels glow in the lights' colour so the light
// has a visible source. Every lit fragment pays for every visible rect light, so only the panels
// nearest the camera are lit: as the camera travels, a light that falls out of the nearest set
// fades out and hides as the newly near one shows, in the same step. The visible count never
// changes, because a change would recompile every lit material. All of them light up only while
// the bounce light bakes. They light the gun too, so they're on its layer.

import { Color, RectAreaLight, Vector3 } from 'three'
import type { Box3, MeshStandardMaterial, Object3D } from 'three'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { GunLayer } from './Engine'
import { findLightPanelMeshes, getPanelBounds } from './LightPanels'

const LightColor = 0xffffff
/** Luminance in nits; tuned by eye (the ceiling is ~15.5 m up). #debug tunes it. */
const LightIntensity = 30
/** How many panels are lit at once, nearest the camera first, until LightBudget picks this device's count. #debug tunes it. */
const LitPanelCount = 6
/** Seconds a light takes to fade in or out when the nearest panels change. */
const FadeSeconds = 0.4
/** Turns a rect light's -Z (the way it shines) straight down; its width stays along X and its height along Z. */
const FaceDown = -Math.PI / 2

// Adds the area lights' lookup tables to the renderer's uniforms, once per page.
let isRectAreaLightReady = false
const prepareRectAreaLights = () => {
  if (isRectAreaLightReady) return
  RectAreaLightUniformsLib.init()
  isRectAreaLightReady = true
}

/** One panel's light and its place in the nearest set. */
interface PanelLight {
  light: RectAreaLight
  center: Vector3
  /** 0..1: how far it has faded in. */
  level: number
  isLit: boolean
  /** Squared metres to the camera, and the place that gives it: 0 is the nearest. */
  distance: number
  rank: number
}

export interface HallwayLightSettings {
  color: Color
  intensity: number
  litPanelCount: number
}

export interface HallwayLights {
  /** Shared by every light; call `applyLightSettings` after changing them. */
  settings: HallwayLightSettings
  applyLightSettings: () => void
  /** Adds a light for every panel in the loaded Hallway model and lights the ones nearest the camera. */
  addLightsForModel: (root: Object3D) => void
  /** Fades lights over to the panels nearest the camera; call every step. */
  update: (stepSeconds: number) => void
  /** How many panels the model has; 0 until it has loaded. */
  getPanelCount: () => number
  /** Lights the `count` nearest panels at once, with no fade (a short hitch: every lit material recompiles). */
  snapToLitPanelCount: (count: number) => void
  /** Runs `action` with every panel lit at full, e.g. to bake the bounce light, then goes back. */
  withEveryPanelLit: (action: () => void) => void
  dispose: () => void
}

/** `viewer` is the gameplay camera: the panels nearest it are lit. */
export const createHallwayLights = (parent: Object3D, viewer: Object3D): HallwayLights => {
  prepareRectAreaLights()
  const panelLights: PanelLight[] = []
  const byDistance: PanelLight[] = []
  const panelMaterials = new Set<MeshStandardMaterial>()
  const settings: HallwayLightSettings = { color: new Color(LightColor), intensity: LightIntensity, litPanelCount: LitPanelCount }
  const viewerPosition = new Vector3()
  const size = new Vector3()

  const applyLightSettings = () => {
    panelLights.forEach(({ light, level }) => {
      light.color.copy(settings.color)
      light.intensity = settings.intensity * level
    })
    panelMaterials.forEach((material) => material.emissive.copy(settings.color))
  }

  const setLit = (panelLight: PanelLight, isLit: boolean, level: number) => {
    panelLight.isLit = isLit
    panelLight.light.visible = isLit
    panelLight.level = level
  }

  /** Sorts `byDistance` nearest the camera first. */
  const sortByDistance = () => {
    viewer.getWorldPosition(viewerPosition)
    panelLights.forEach((panelLight) => {
      panelLight.distance = panelLight.center.distanceToSquared(viewerPosition)
    })
    byDistance.sort((first, second) => first.distance - second.distance)
    byDistance.forEach((panelLight, rank) => {
      panelLight.rank = rank
    })
  }

  const isWanted = ({ rank }: PanelLight) => rank < settings.litPanelCount

  /** Lights the nearest panels at full at once, with no fade. */
  const lightNearestPanels = () => {
    sortByDistance()
    panelLights.forEach((panelLight) => setLit(panelLight, isWanted(panelLight), 1))
    applyLightSettings()
  }

  const addLightForPanel = (bounds: Box3) => {
    bounds.getSize(size)
    const light = new RectAreaLight(settings.color, settings.intensity, size.x, size.z)
    const center = bounds.getCenter(new Vector3())
    light.position.copy(center)
    light.rotation.x = FaceDown
    light.layers.enable(GunLayer)
    parent.add(light)
    const panelLight: PanelLight = { light, center, level: 0, isLit: false, distance: 0, rank: 0 }
    panelLights.push(panelLight)
    byDistance.push(panelLight)
  }

  const addLightsForModel = (root: Object3D) => {
    findLightPanelMeshes(root).forEach((mesh) => {
      getPanelBounds(mesh).forEach(addLightForPanel)
      const material = mesh.material as MeshStandardMaterial
      if (material.isMeshStandardMaterial) panelMaterials.add(material)
    })
    lightNearestPanels()
  }

  const fadeLitPanels = (fadeStep: number) => {
    panelLights.forEach((panelLight) => {
      if (!panelLight.isLit) return
      if (isWanted(panelLight)) panelLight.level = Math.min(1, panelLight.level + fadeStep)
      else if (panelLight.level - fadeStep > 0) panelLight.level -= fadeStep
      else setLit(panelLight, false, 0)
    })
  }

  // After the fade, so a light that just hid frees its place for the panel that replaces it in the same step.
  const lightWantedPanels = () => {
    let litCount = panelLights.reduce((count, { isLit }) => (isLit ? count + 1 : count), 0)
    byDistance.forEach((panelLight) => {
      if (!isWanted(panelLight) || panelLight.isLit || litCount >= settings.litPanelCount) return
      setLit(panelLight, true, 0)
      litCount++
    })
  }

  const update = (stepSeconds: number) => {
    if (panelLights.length === 0) return
    sortByDistance()
    fadeLitPanels(stepSeconds / FadeSeconds)
    lightWantedPanels()
    applyLightSettings()
  }

  const withEveryPanelLit = (action: () => void) => {
    panelLights.forEach((panelLight) => {
      panelLight.light.visible = true
      panelLight.light.intensity = settings.intensity
    })
    action()
    panelLights.forEach(({ light, isLit }) => {
      light.visible = isLit
    })
    applyLightSettings()
  }

  // The panels' materials belong to the model, which disposes them.
  const dispose = () => {
    panelLights.forEach(({ light }) => {
      parent.remove(light)
      light.dispose()
    })
    panelLights.length = 0
    byDistance.length = 0
    panelMaterials.clear()
  }

  const snapToLitPanelCount = (count: number) => {
    settings.litPanelCount = count
    lightNearestPanels()
  }

  return {
    settings,
    applyLightSettings,
    addLightsForModel,
    update,
    getPanelCount: () => panelLights.length,
    snapToLitPanelCount,
    withEveryPanelLit,
    dispose,
  }
}
