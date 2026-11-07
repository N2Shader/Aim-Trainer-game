import type { AmbientLight, Camera, PerspectiveCamera, Scene } from 'three'
import type { DifficultyId, LevelConfig, LookAtConfig } from '../levels/types'
import type { EventBus } from './Events'
import type { MachineGunMagazineSnapshot } from './MachineGun'
import type { MachineGunModel } from './MachineGunModel'
import type { Rail } from './Rail'

/** 'ready' waits for the player's first press; 'paused' for a press after the mouse left pointer lock (ADR 0008). */
export type GameStatus = 'ready' | 'running' | 'paused' | 'ended'

export interface ScoreSnapshot {
  score: number
  hits: number
  shots: number
}

export interface GameState extends ScoreSnapshot {
  status: GameStatus
  /** Seconds remaining in the round. */
  timeLeft: number
  /** The mouse turns the camera and the crosshair is the screen centre (ADR 0008). */
  isPointerLocked: boolean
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
}

export interface GameOptions {
  /** Reduced motion setting; until the Options menu (ticket 12) it is the OS `prefers-reduced-motion`. */
  reducedMotion: boolean
  /** The Difficulty `level` was resolved for; the Round only reports it in its Results. */
  difficultyId: DifficultyId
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
  /** The scene's only light; it lights just the Machine gun model (everything else is unlit). */
  ambientLight: AmbientLight
  /** Re-reads `level.rail.points` and each Section's `at` and look, re-places the Sections and puts the camera back at its stop. */
  refreshWorld: () => void
  /** Renders from another camera; null goes back to the gameplay camera. */
  setRenderCamera: (camera: Camera | null) => void
  /** Freezes the Round (Timer, emergence, firing) and releases pointer lock while a debug camera is in use. */
  setPaused: (isPaused: boolean) => void
}

/**
 * SPIKE(01): touch aiming spike controls, used only by `src/spike/` on the dev
 * server with #spike-touch. Delete with the spike once its ADR is written.
 */
export interface SpikeTouchAccess {
  /** Moves the crosshair; CSS pixels relative to the canvas. */
  setAim: (x: number, y: number) => void
  pullTrigger: () => void
  releaseTrigger: () => void
}

/** Public, framework-agnostic handle returned by `createGame`. */
export interface Game {
  events: EventBus<GameEvents>
  getState: () => GameState
  /** The player asks for a Reload (the HUD button). Pressing it is never a Shot. */
  requestReload: () => void
  dispose: () => void
  debug: GameDebugAccess
  /** SPIKE(01) */
  spikeTouch: SpikeTouchAccess
}
