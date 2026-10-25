// Level configs are plain data (no three.js imports) so the menu chunk stays tiny.

export interface Vec3Config {
  x: number
  y: number
  z: number
}

export interface RangeConfig {
  min: number
  max: number
}

/** Axis-aligned box in world space where target centers may appear. */
export interface SpawnAreaConfig {
  x: RangeConfig
  y: RangeConfig
  z: RangeConfig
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
  /** Seconds between spawns (spawn rate = 1 / spawnInterval). */
  spawnInterval: number
  maxActiveTargets: number
  /** Width and height of the square target plane, in world units. */
  targetSize: number
  /** Seconds a target stays up before despawning. */
  targetLifetime: number
  pointsPerHit: number
  weapon: WeaponConfig
  spawnArea: SpawnAreaConfig
  camera: CameraConfig
  // EXTENSION POINT (camera rail): a future `rail?: CameraRailConfig` (spline
  // control points + speed) replaces the static `camera` when present.
  // EXTENSION POINT (target types): a future `targetTypes?: TargetTypeConfig[]`
  // with spawn weights replaces the single implicit target type.
}

// EXTENSION POINT (difficulty settings) — interface only, not implemented.
// A difficulty is a partial override applied on top of a LevelConfig, so
// adding difficulties stays config-only:
//   resolveLevelConfig(level, difficulty) => ({ ...level, ...difficulty.overrides })
export interface DifficultySettings {
  id: string
  name: string
  overrides: Partial<
    Pick<
      LevelConfig,
      'timeLimit' | 'spawnInterval' | 'maxActiveTargets' | 'targetSize' | 'targetLifetime'
    >
  >
}

// EXTENSION POINT (target types) — interface only, not implemented.
export interface TargetTypeConfig {
  id: string
  /** Relative spawn probability within a level. */
  weight: number
  size: number
  lifetime: number
  points: number
  color: number
  // Future: movement pattern, hits required, penalty (e.g. "don't shoot" targets).
}
