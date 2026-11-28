// The Level's world along the Camera rail: the Hallway model around it (or, if the model is
// missing, its placeholder), and one group
// per Section, on the ground below the Section's rail point and turned to face
// the Section's view (along the rail, turned by its look's yaw), so its walls,
// Spawn points and Targets are authored in the Section's own frame (x right, y up,
// -z ahead of the camera).

import { Group, Vector3 } from 'three'
import type { Camera, LoadingManager, Object3D, Scene, WebGLRenderer } from 'three'
import type { LevelConfig, SectionConfig } from '../levels/types'
import { createBounceLight } from './BounceLight'
import { createHallwayEnds } from './HallwayEnds'
import type { HallwayEnds } from './HallwayEnds'
import { createHallwayLights } from './HallwayLights'
import type { HallwayLights } from './HallwayLights'
import { createHallwayModel } from './HallwayModel'
import { createHallwayPlaceholder } from './HallwayPlaceholder'
import type { HallwayPlaceholder } from './HallwayPlaceholder'
import { getModelUrlByFileName } from './ModelFiles'
import type { Rail } from './Rail'
import { getSectionLook, turnByYaw } from './SectionLook'
import { getSpawnPointsForWalls } from './SpawnPoints'
import type { SpawnPoint } from './SpawnPoints'
import { createWalls } from './Walls'

export interface WorldSection {
  config: SectionConfig
  /** Parent of the Section's walls and Targets. */
  group: Group
  spawnPoints: readonly SpawnPoint[]
}

export interface World {
  sections: readonly WorldSection[]
  /** Every Section wall and Hallway surface; Shots that land on one are Misses. The Hallway's join once its model (or its placeholder) is up. */
  wallMeshes: readonly Object3D[]
  /** Re-places every Section, e.g. after a debug edit of the rail, a Section's `at` or its look. */
  placeOnRail: () => void
  /** The Hallway's ceiling lights; #debug tunes them. */
  hallwayLights: HallwayLights
  /** The fake corridors closing the Hallway model's open ends; #debug tunes them. */
  hallwayEnds: HallwayEnds
  /** Bakes the bounce light again with the lights' current settings (#debug); no-op until the model has loaded. */
  rebakeBounceLight: () => void
  /** Moves the Hallway's lights over to the panels nearest the camera; call every step, also while paused (#debug scrub). */
  update: (stepSeconds: number) => void
  dispose: () => void
}

/** The Game's file loading, the renderer that bakes the bounce light, and the camera the nearest lights follow. */
export interface WorldServices {
  loadingManager: LoadingManager
  renderer: WebGLRenderer
  camera: Camera
}

export const createWorld = (
  scene: Scene,
  level: LevelConfig,
  rail: Rail,
  spawnPointSpacing: number,
  { loadingManager, renderer, camera }: WorldServices,
): World => {
  const sections: WorldSection[] = level.sections.map((config) => ({
    config,
    group: new Group(),
    spawnPoints: getSpawnPointsForWalls(config.walls, spawnPointSpacing),
  }))
  sections.forEach(({ group }) => scene.add(group))
  const walls = createWalls(
    sections.map(({ group, config }) => ({ parent: group, walls: config.walls })),
    loadingManager,
  )
  const wallMeshes: Object3D[] = [...walls.meshes]
  const hallwayLights = createHallwayLights(scene, camera)
  const bounceLight = createBounceLight(scene, renderer)
  const hallwayEnds = createHallwayEnds(scene, level.hallway.ends ?? [])
  let hallwayRoot: Object3D | null = null

  // With every panel lit, so the bounce has the whole Hallway's light, not just the panels near the camera.
  const bakeBounceLight = (root: Object3D) => hallwayLights.withEveryPanelLit(() => bounceLight.bakeAround(root))

  // Lights and ends first: the bounce bake captures the Hallway as they light and close it.
  const lightHallway = (root: Object3D) => {
    hallwayRoot = root
    wallMeshes.push(...hallwayModel.meshes)
    hallwayEnds.show()
    hallwayLights.addLightsForModel(root)
    bakeBounceLight(root)
  }

  // Without its model, the Hallway is the blockout's shell: unlit, so no lights or bounce bake.
  let hallwayPlaceholder: HallwayPlaceholder | null = null
  const putUpHallwayPlaceholder = () => {
    hallwayPlaceholder = createHallwayPlaceholder(scene, level, rail)
    wallMeshes.push(...hallwayPlaceholder.meshes)
  }

  const hallwayModel = createHallwayModel(scene, {
    modelUrl: getModelUrlByFileName(level.hallway.model),
    loadingManager,
    onLoaded: lightHallway,
    onMissing: putUpHallwayPlaceholder,
  })
  const railPoint = new Vector3()
  const forward = new Vector3()

  // The Hallway model is fixed art: it doesn't follow a #debug edit of the rail.
  const placeOnRail = () =>
    sections.forEach(({ config, group }) => {
      rail.getPointAt(config.at, railPoint)
      turnByYaw(rail.getForwardAt(config.at, forward), getSectionLook(config).yaw)
      group.position.set(railPoint.x, 0, railPoint.z)
      // Turns the group's -Z (ahead) onto the Section's view: the direction of travel turned by its yaw.
      group.rotation.set(0, Math.atan2(-forward.x, -forward.z), 0)
    })

  const rebakeBounceLight = () => {
    if (hallwayRoot) bakeBounceLight(hallwayRoot)
  }

  const dispose = () => {
    walls.dispose()
    bounceLight.dispose()
    hallwayEnds.dispose()
    hallwayLights.dispose()
    hallwayModel.dispose()
    hallwayPlaceholder?.dispose()
    hallwayPlaceholder = null
    hallwayRoot = null
    sections.forEach(({ group }) => scene.remove(group))
  }

  placeOnRail()

  return {
    sections,
    wallMeshes,
    placeOnRail,
    hallwayLights,
    hallwayEnds,
    rebakeBounceLight,
    update: hallwayLights.update,
    dispose,
  }
}
