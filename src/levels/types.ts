// Level configs are plain data (no three.js imports) so the menu chunk stays tiny.
// Each Level is authored as JSON (`<level>.json`), the source of truth for how its
// world behaves. `level.schema.json` validates it in the editor; these types mirror
// that schema, so change both together (ADR 0006).

/** World position `[x, y, z]` in metres. Y is up; the ground is y = 0. */
export type Vec3Tuple = [number, number, number]

export type EasingName =
  | 'linear'
  | 'easeInQuad'
  | 'easeOutQuad'
  | 'easeInOutQuad'
  | 'easeInCubic'
  | 'easeOutCubic'
  | 'easeInOutCubic'
  | 'easeInOutSine'

/** Flat placeholder shape. Target types differ by shape and colour together, never colour alone. */
export type TargetShape = 'square' | 'roundedSquare' | 'circle' | 'triangle' | 'diamond' | 'hexagon'

/** Art a Target type can show on its colour. Each name maps to a file in `core/TargetArt.ts`. */
export type TargetImage = 'diamondTarget' | 'squareTarget'

/** A set of PBR maps (albedo and roughness; normal and ambient occlusion optional) and a metalness. Each name maps to files in `core/TargetArt.ts`. */
export type TargetSurface = 'cardboard' | 'metal'

/** How a Target type acts. Behaviors are code; Target types are config built on them. */
export type TargetBehavior = 'static' | 'moving' | 'noShoot'

interface TargetLookConfig {
  shape: TargetShape
  /** Width (and height) in metres. */
  size: number
  /** CSS hex colour, e.g. `#ff7a1a`. With a `surface` or `image`, the base they're drawn on, showing until they load. */
  color: string
  /** Fills the whole Target, over `color` and under the `image`. A type with art is lit, so it needs the scene's lights. */
  surface?: TargetSurface
  /** Art drawn over `color`, centred with a little padding inside the Target's `size`. */
  image?: TargetImage
}

interface ShootableTargetConfig {
  /** Resistance = the Level's `baseResistance` × this, in Hits. Armored is 3. */
  resistanceMultiplier: number
  /** Added to the Score on the clearing Hit. */
  points: number
}

/** Emerges from a wall and stays there until Cleared. */
export interface StaticTargetTypeConfig extends TargetLookConfig, ShootableTargetConfig {
  behavior: 'static'
}

/** Box a Moving Target flies in, in its Section's frame, in front of the walls. */
export interface FlightAreaConfig {
  /** Centred on the view, in metres. */
  width: number
  minHeight: number
  maxHeight: number
  /** Metres ahead of the camera. */
  distance: number
}

/** Emerges from a wall, then flies around the Section's view until Cleared. */
export interface MovingTargetTypeConfig extends TargetLookConfig, ShootableTargetConfig {
  behavior: 'moving'
  /** Every leg of the flight picks a random speed in this range, in m/s. */
  speed: { min: number; max: number }
  flightArea: FlightAreaConfig
}

/**
 * Must not be shot. The first Shot on it is a Miss, costs Timer seconds and makes it leave.
 * Never Cleared, never blocks its Section.
 */
export interface NoShootTargetTypeConfig extends TargetLookConfig {
  behavior: 'noShoot'
  /** Seconds taken off the Timer. */
  timePenalty: number
}

export type TargetTypeConfig = StaticTargetTypeConfig | MovingTargetTypeConfig | NoShootTargetTypeConfig

/** Placeholder wall standing on the ground, in its Section's frame. Targets emerge from behind its top edge. */
export interface WallConfig {
  /** Metres to the right of the camera (negative: left). */
  x: number
  /** Metres ahead of the camera. */
  distance: number
  width: number
  height: number
}

/** `stagger`: one Target every `staggerInterval` seconds. `all`: every Target at once. */
export type AppearMode = 'stagger' | 'all'

/** A Section's look: how far its view turns from the direction of travel, in degrees (ADR 0007). */
export interface LookAtConfig {
  /** Turn left or right; positive turns right. -180..180. */
  yaw: number
  /** Tilt up or down; positive looks up. -60..60. */
  pitch: number
}

/** One stop on the Camera rail with a fixed set of Targets (ADR 0005). */
export interface SectionConfig {
  /** Where the camera stops: rail progress by distance, 0 (start) to 1 (end). */
  at: number
  appear: AppearMode
  /** How many Targets of each type, by Target type id. They emerge in a random order. */
  targets: Record<string, number>
  /** The Section's look. The yaw turns the whole Section (walls and Targets) with the view; null looks forward along the rail. */
  lookAt: LookAtConfig | null
  walls: WallConfig[]
}

export interface RailConfig {
  /** World points the Camera rail passes through, start to end (centripetal Catmull-Rom). */
  points: Vec3Tuple[]
}

/**
 * The blockout the Hallway model is built from. The rail is split into stretches, and each gets a box
 * wrapping it; #debug draws and exports them. Keep their outer shell clear of every Section's Spawn points.
 * Sizes in metres.
 */
export interface HallwayConfig {
  /** File name of the Hallway's glTF in src/assets/models; if it is missing, the blockout's outer shell stands in for it. */
  model: string
  /** Rail points, counted from 1, where one box ends and the next begins. */
  splitPoints: number[]
  /** The room around the rail, half on each side. */
  width: number
  height: number
  /** Extra length where neighbouring boxes meet, half on each, so they cover a bend's outer corner. Set it to `width`. */
  overlap: number
  /** Extends the first box behind the rail start. */
  startPadding: number
  /** Extends the last box past the rail end, e.g. to hold the last Section's walls. */
  endPadding: number
  /** Closes the model's open ends with a Hallway end each; none if left out. Not used by the blockout's placeholder. */
  ends?: HallwayEndConfig[]
}

/**
 * A Hallway end: a flat plane across one of the Hallway model's open ends that shows a fake stretch of
 * corridor behind it, ending in a closed door (interior mapping: no geometry behind the plane). Shots
 * pass through it. Sizes in metres.
 */
export interface HallwayEndConfig {
  /** The middle of the opening's bottom edge, on the floor. */
  position: Vec3Tuple
  /** Degrees about the vertical. At 0 the player sees it looking towards -Z; 180 when the opening is ahead on +Z. */
  yaw: number
  /** The opening's inner size; a few centimetres more tucks its edges into the model's walls. */
  width: number
  height: number
  /** How far the fake corridor seems to go behind the plane. */
  depth: number
}

/** The camera's glide from one Section to the next. */
export interface TravelConfig {
  /** Average speed in m/s; the easing shapes it. */
  speed: number
  easing: EasingName
}

export interface CameraConfig {
  /** Vertical field of view in degrees, at a 16:9 reference aspect. */
  fov: number
}

interface MagazineBaseConfig {
  /** Shots available before a Reload. */
  size: number
  /** How long a Reload takes, in seconds. The reload animation is fitted to it. */
  reloadSeconds: number
}

/** Reloads by itself once empty. The player may also start a Reload early. */
export interface AutomaticMagazineConfig extends MagazineBaseConfig {
  reload: 'automatic'
  /** Seconds the empty Magazine waits before its Reload starts. */
  reloadDelay: number
}

/** Stays empty until the player reloads. */
export interface ManualMagazineConfig extends MagazineBaseConfig {
  reload: 'manual'
}

export type MagazineConfig = AutomaticMagazineConfig | ManualMagazineConfig

/** Tuning for the Machine gun, the game's only weapon (ADR 0004). */
export interface WeaponConfig {
  /** Shots per second while the trigger is held. At most 60: one Shot per fixed step. */
  fireRate: number
  /** Absent: unlimited Shots. */
  magazine?: MagazineConfig
}

export interface LevelConfig {
  id: string
  name: string
  /** Timer start, in seconds. */
  timeLimit: number
  weapon: WeaponConfig
  camera: CameraConfig
  /** Resistance of a Standard Target, in Hits. Tuned against `weapon.fireRate` (ADR 0004). */
  baseResistance: number
  /** Seconds between emergences in a `stagger` Section. */
  staggerInterval: number
  /**
   * How far each Target's size may differ from its type's, as a fraction either way: 0.1 is ±10%, picked at
   * every Emergence, for all types. Keep the largest size within the Spawn point spacing (Levels.test checks it).
   */
  targetSizeVariation: number
  /** By Target type id. Adding a type with an existing behavior is config only. */
  targetTypes: Record<string, TargetTypeConfig>
  rail: RailConfig
  hallway: HallwayConfig
  travel: TravelConfig
  /** In rail order. After the last one the camera travels to the end of the rail and the Round ends. */
  sections: SectionConfig[]
  /** Overrides per Difficulty, applied on top of the settings above. Easy is usually `{}`. */
  difficulties: Record<DifficultyId, DifficultyOverrides>
}

export type DifficultyId = 'easy' | 'medium' | 'hard'

/**
 * Tuning a Difficulty may change on a Target type, only fields its behavior has.
 * Resistance is tuned with `baseResistance` only, so an Armored Target keeps 3× a Standard one.
 */
export interface TargetTypeTuning {
  points?: number
  timePenalty?: number
  speed?: MovingTargetTypeConfig['speed']
}

/**
 * A Difficulty changes a Level's settings, never its layout (rail, Hallway, Sections, walls),
 * so adding or tuning one stays config only.
 */
export interface DifficultyOverrides {
  timeLimit?: number
  weapon?: Partial<WeaponConfig>
  baseResistance?: number
  staggerInterval?: number
  /** By Target type id; merged field by field into that type. */
  targetTypes?: Record<string, TargetTypeTuning>
}
