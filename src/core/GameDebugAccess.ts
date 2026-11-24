// Builds the Game's dev-only handle for the #debug tools (GameDebugAccess) from its parts.
// Gameplay and UI code never use it.

import type { LevelConfig } from '../levels/types'
import type { Engine } from './Engine'
import type { MachineGunModel } from './MachineGunModel'
import type { Rail } from './Rail'
import type { RailCamera } from './RailCamera'
import type { GameDebugAccess } from './types'
import type { World } from './World'

export interface GameDebugParts {
  canvas: HTMLCanvasElement
  engine: Engine
  level: LevelConfig
  rail: Rail
  railCamera: Pick<RailCamera, 'getProgress' | 'getLook'>
  world: World
  machineGunModel: MachineGunModel
  /** Puts the camera back at the current Section's stop. */
  placeCameraAtSection: () => void
  /** Freezes or resumes the Round for a debug camera. */
  setPaused: (isPaused: boolean) => void
}

export const createGameDebugAccess = ({
  canvas,
  engine,
  level,
  rail,
  railCamera,
  world,
  machineGunModel,
  placeCameraAtSection,
  setPaused,
}: GameDebugParts): GameDebugAccess => ({
  scene: engine.scene,
  canvas,
  camera: engine.camera,
  level,
  rail,
  getCameraProgress: railCamera.getProgress,
  getCameraLook: railCamera.getLook,
  machineGunModel,
  ambientLight: engine.ambientLight,
  hallwayLights: world.hallwayLights,
  hallwayEnds: world.hallwayEnds,
  rebakeBounceLight: world.rebakeBounceLight,
  refreshWorld: () => {
    rail.setPoints(level.rail.points)
    world.placeOnRail()
    placeCameraAtSection()
  },
  setRenderCamera: engine.setRenderCamera,
  setPaused,
})
