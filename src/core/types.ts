import type { AmbientLight, Camera, PerspectiveCamera, Scene } from 'three'
import type { DifficultyId, LevelConfig, LookAtConfig } from '../levels/types'
import type { EventBus } from './Events'
import type { HallwayEnds } from './HallwayEnds'
import type { HallwayLights } from './HallwayLights'
import type { MachineGunMagazineSnapshot } from './MachineGun'
import type { MachineGunModel } from './MachineGunModel'
import type { Rail } from './Rail'

/**
 * 'loading' waits for the Round's files (ADR 0002), ignoring presses; 'ready' waits for the player's first press;
 * 'paused' for a press after the mouse left pointer lock (ADR 0008) or a phone turned to portrait (ADR 0009).
 */
export type GameStatus = 'loading' | 'ready' | 'running' | 'paused' | 'ended'

export interface ScoreSnapshot {
  score: number
  hits: number
  shots: number
}

export interface GameState extends ScoreSnapshot {
  status: GameStatus
  /** Seconds remaining in the round. */
  timeLeft: number
  /** Shots go to the screen centre: the mouse is pointer-locked (ADR 0008) or the player plays by touch (ADR 0009). */
  isAimCentered: boolean
  /** A #debug camera (Scrub, Orbit, Targets) holds the Round: the UI hides its play prompt. Always false outside #debug. */
  isDebugPaused: boolean
  /** Null with unlimited Shots. */
  magazine: MachineGunMagazineSnapshot | null
}

export interface GameResults extends ScoreSnapshot {
  levelId: string
  difficultyId: DifficultyId
  /** hits / shots in the 0..1 range (0 when no shots were fired). */
  accuracy: number
  /** Seconds left on the Timer when the Round ended: 0 when it ran out, more when every Section was Cleared. */
  timeLeft: number
  /** Unix epoch milliseconds. */
  finishedAt: number
}

/** Pointer position in CSS pixels, relative to the canvas top-left corner. */
export interface AimPosition {
  x: number
  y: number
}

export type GameEvents = {
  state: GameState
  aim: AimPosition
  /** Points this Hit scored: a Target's points on the clearing Hit, 0 otherwise. */
  hit: { points: number }
  miss: undefined
  /** Every Target in the Section, except No-shoot Targets, is Cleared. */
  sectionCleared: undefined
  end: GameResults
  /** Once: every file of the Round (models, textures, Target art) has loaded or failed. Sounds aren't counted. */
  loaded: undefined
}

export interface GameOptions {
  /** The Difficulty `level` was resolved for; the Round only reports it in its Results. */
  difficultyId: DifficultyId
  /** Touch is the device's main input (`pointer: coarse`): the Round gets the touch time bonus. */
  isTouchPrimary: boolean
}

/**
 * Dev-only handle for the #debug tools (`src/debug`), which load only on the
 * dev server. Gameplay and UI code never use it.
 */
export interface GameDebugAccess {
  scene: Scene
  canvas: HTMLCanvasElement
  /** The gameplay camera the Camera rail moves. */
  camera: PerspectiveCamera
  /** The live Level config. Debug edits change it in memory: they survive Retry, not a page reload. */
  level: LevelConfig
  rail: Rail
  /** Rail progress (0..1) of the gameplay camera, per the Round. */
  getCameraProgress: () => number
  /** The gameplay camera's look (yaw and pitch from the direction of travel), per the Round. */
  getCameraLook: () => Readonly<LookAtConfig>
  /** The first-person Machine gun model on the camera: its placement for the debug sliders. */
  machineGunModel: Pick<MachineGunModel, 'transform' | 'applyTransform'>
  /** A small ambient light under the Hallway's lights; it lights the lit materials (Hallway, Machine gun, Targets with art). */
  ambientLight: AmbientLight
  /** The Hallway's ceiling rect lights: shared colour and intensity. */
  hallwayLights: Pick<HallwayLights, 'settings' | 'applyLightSettings'>
  /** The fake corridors closing the Hallway model's open ends: their shared look, and each end's depth from `level.hallway.ends`. */
  hallwayEnds: Pick<HallwayEnds, 'look' | 'applyHallwayEndSettings'>
  /** Bakes the bounce light again, e.g. after tuning the lights. */
  rebakeBounceLight: () => void
  /** Re-reads `level.rail.points` and each Section's `at` and look, re-places the Sections and puts the camera back at its stop. */
  refreshWorld: () => void
  /** Renders from another camera; null goes back to the gameplay camera. */
  setRenderCamera: (camera: Camera | null) => void
  /** Freezes the Round (Timer, emergence, firing) and releases pointer lock while a debug camera is in use. */
  setPaused: (isPaused: boolean) => void
}

/** Public, framework-agnostic handle returned by `createGame`. */
export interface Game {
  events: EventBus<GameEvents>
  getState: () => GameState
  /** The player asks for a Reload (the HUD button). Pressing it is never a Shot. */
  requestReload: () => void
  /** The touch Fire button went down: holds the trigger while the Round runs (ADR 0009). */
  pullTrigger: () => void
  /** The touch Fire button was let go. */
  releaseTrigger: () => void
  /** Pauses a running Round until the next press (the phone turned to portrait). */
  pause: () => void
  dispose: () => void
  debug: GameDebugAccess
}
