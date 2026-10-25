import type { PerspectiveCamera } from 'three'
import type { EventBus } from './Events'

export type GameStatus = 'idle' | 'running' | 'ended'

export interface ScoreSnapshot {
  score: number
  hits: number
  shots: number
}

export interface GameState extends ScoreSnapshot {
  status: GameStatus
  /** Seconds remaining in the round. */
  timeLeft: number
}

export interface GameResults extends ScoreSnapshot {
  levelId: string
  /** hits / shots in the 0..1 range (0 when no shots were fired). */
  accuracy: number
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
}

/** Public, framework-agnostic handle returned by `createGame`. */
export interface Game {
  events: EventBus<GameEvents>
  getState: () => GameState
  start: () => void
  dispose: () => void
}

// EXTENSION POINT (camera rail) — interface only, not implemented.
// The prototype camera is static. A rail would move the camera along a
// spline each fixed step; `Game.update` would call `rail.update(...)` before
// spawning, and the spawner would place targets relative to the rail.
export interface CameraRail {
  update: (camera: PerspectiveCamera, elapsedSeconds: number) => void
  /** Total travel time; may drive the level's time limit. */
  duration: number
}
