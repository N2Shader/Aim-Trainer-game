// Level configs are plain data (no three.js imports) so the menu chunk stays tiny.

export interface Vec3Config {
  x: number
  y: number
  z: number
}

/** Placeholder wall: an axis-aligned box in world space. */
export interface WallConfig {
  center: Vec3Config
  size: Vec3Config
}

/** A place on a wall where a Target emerges (ADR 0005). Authored per Level. */
export interface SpawnPointConfig {
  /** Target center once it has fully emerged. Must be in the Section's view and not covered by a wall. */
  position: Vec3Config
  /** Offset from `position` where the Target starts, hidden behind its wall. */
  emergeOffset: Vec3Config
}

/** One Target of a Section. All are Standard Targets until Target types exist (ticket 05). */
export interface SectionTargetConfig {
  /** Index into the Level's `spawnPoints`. */
  spawnPoint: number
}

/** A fixed set of Targets that must all be Cleared (ADR 0005). */
export interface SectionConfig {
  /** In emergence order. */
  targets: SectionTargetConfig[]
}

/** The single implicit Target type until `targetTypes` exists (ticket 05). */
export interface StandardTargetConfig {
  /** Width and height of the square target plane, in world units. */
  size: number
  /** Hits needed to Clear it. Tuned against `weapon.fireRate` (ADR 0004). */
  resistance: number
  /** Added to the Score when it is Cleared. */
  points: number
}

/** Static camera for the prototype. */
export interface CameraConfig {
  position: Vec3Config
  lookAt: Vec3Config
  /** Vertical field of view in degrees, at a 16:9 reference aspect. */
  fov: number
}

/** Tuning for the Machine gun, the game's only weapon (ADR 0004). */
export interface WeaponConfig {
  /** Shots per second while the trigger is held. At most 60: one Shot per fixed step. */
  fireRate: number
}

export interface LevelConfig {
  id: string
  name: string
  /** Round duration in seconds. */
  timeLimit: number
  /** Seconds between Target emergences in a Section; 0 emerges all that fit at once. */
  spawnInterval: number
  maxActiveTargets: number
  standardTarget: StandardTargetConfig
  weapon: WeaponConfig
  walls: WallConfig[]
  spawnPoints: SpawnPointConfig[]
  /** One Section at the static camera until the Camera rail exists (ticket 09). */
  section: SectionConfig
  camera: CameraConfig
  // EXTENSION POINT (camera rail): a future `rail?: CameraRailConfig` (spline
  // control points + speed) replaces the static `camera` when present.
  // EXTENSION POINT (target types): a future `targetTypes?: TargetTypeConfig[]`
  // replaces `standardTarget`, and Section Targets name their type.
}

// EXTENSION POINT (difficulty settings) — interface only, not implemented.
// A difficulty is a partial override applied on top of a LevelConfig, so
// adding difficulties stays config-only:
//   resolveLevelConfig(level, difficulty) => ({ ...level, ...difficulty.overrides })
export interface DifficultySettings {
  id: string
  name: string
  overrides: Partial<Pick<LevelConfig, 'timeLimit' | 'spawnInterval' | 'maxActiveTargets' | 'standardTarget'>>
}

// EXTENSION POINT (target types) — interface only, not implemented.
export interface TargetTypeConfig {
  id: string
  /** Relative spawn probability within a level. */
  weight: number
  size: number
  resistance: number
  points: number
  color: number
  // Future: movement pattern, penalty (e.g. No-shoot Targets).
}
