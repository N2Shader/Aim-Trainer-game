// Section rules, framework-agnostic and free of three.js: which Targets are
// up, at which Spawn point, how many Hits each has taken, and when the Section
// is Cleared (ADR 0005, ADR 0006).

/** One Target of a Section, resolved from config. */
export interface SectionTargetSpec {
  /** Target type id from the Level's `targetTypes`. */
  typeId: string
  /** Hits needed to Clear it. */
  resistance: number
  /** Added to the Score on the clearing Hit. */
  points: number
  /** Damage steps it goes through as Hits land, undamaged included: 1 shows no damage, an Armored Target has 3. */
  damageStepCount: number
  /** Never Cleared and doesn't block the Section. */
  isNoShoot: boolean
}

export interface SectionOptions {
  /** Every Target of the Section, in emergence order. */
  targets: readonly SectionTargetSpec[]
  /** Spawn points on the Section's walls. Each holds one Target at a time. */
  spawnPointCount: number
  /** Seconds between emergences; 0 emerges every Target that fits at once. */
  spawnInterval: number
  /** Returns 0..1 (Math.random in play); picks the free Spawn point for each emergence. */
  random: () => number
  /** Called when a Target emerges at a Spawn point. */
  onTargetEmerge?: (targetIndex: number, spec: SectionTargetSpec, spawnPoint: number) => void
  /** Called when an up No-shoot Target leaves to free its Spawn point for the next Target. */
  onNoShootTargetGiveWay?: (targetIndex: number) => void
}

/** `damageStepFraction`: the damage step reached over the step count, 0 (undamaged) to below 1. */
export type ShotOutcome =
  | { kind: 'hit'; damageStepFraction: number }
  | { kind: 'cleared'; points: number }
  | { kind: 'noShoot' }

export interface Section {
  update: (stepSeconds: number) => void
  /** Resolves a Shot that landed on an up Target: a Hit, or a Miss on a No-shoot Target, which then leaves. Null if it isn't up. */
  registerShot: (targetIndex: number) => ShotOutcome | null
  /** True once every Target except No-shoot Targets is Cleared. */
  isCleared: () => boolean
}

/** `removed`: a No-shoot Target that took a Shot or gave way. It left, but it was never Cleared. */
type TargetStatus = 'waiting' | 'up' | 'cleared' | 'removed'

/** The damage step a Target has reached, as a share of its steps: each step is an equal share of its Resistance. */
const getDamageStepFraction = ({ resistance, damageStepCount }: SectionTargetSpec, hits: number) =>
  Math.floor((hits * damageStepCount) / resistance) / damageStepCount

interface TargetProgress {
  spec: SectionTargetSpec
  status: TargetStatus
  hits: number
  /** Spawn point it holds while up; -1 before it emerges. */
  spawnPoint: number
}

export const createSection = ({
  targets,
  spawnPointCount,
  spawnInterval,
  random,
  onTargetEmerge,
  onNoShootTargetGiveWay,
}: SectionOptions): Section => {
  const progressByTarget: TargetProgress[] = targets.map((spec) => ({ spec, status: 'waiting', hits: 0, spawnPoint: -1 }))
  const isSpawnPointTaken: boolean[] = Array.from({ length: spawnPointCount }, () => false)
  let freeSpawnPointCount = spawnPointCount
  /** Next Target to emerge; Targets emerge strictly in order. */
  let nextTargetIndex = 0
  let emergeCooldown = 0

  /** The `rank`-th free Spawn point, counting from 0. */
  const findFreeSpawnPoint = (rank: number) => {
    let remaining = rank
    for (let spawnPoint = 0; spawnPoint < spawnPointCount; spawnPoint++) {
      if (isSpawnPointTaken[spawnPoint]) continue
      if (remaining === 0) return spawnPoint
      remaining -= 1
    }
    return -1
  }

  const setSpawnPointTaken = (spawnPoint: number, isTaken: boolean) => {
    isSpawnPointTaken[spawnPoint] = isTaken
    freeSpawnPointCount += isTaken ? -1 : 1
  }

  /** The Target leaves its Spawn point, which is free for the next one. */
  const takeDown = (target: TargetProgress, status: 'cleared' | 'removed') => {
    target.status = status
    setSpawnPointTaken(target.spawnPoint, false)
  }

  /** The oldest up No-shoot Target leaves, so No-shoot Targets never hold back Emergence. False if none is up. */
  const makeRoomFromNoShootTarget = (): boolean => {
    const targetIndex = progressByTarget.findIndex(({ spec, status }) => spec.isNoShoot && status === 'up')
    const target = progressByTarget[targetIndex]
    if (!target) return false
    takeDown(target, 'removed')
    onNoShootTargetGiveWay?.(targetIndex)
    return true
  }

  const emergeNextTarget = (): boolean => {
    const target = progressByTarget[nextTargetIndex]
    if (!target) return false
    // Every Spawn point taken: only Targets still to Clear make the next one wait.
    if (freeSpawnPointCount === 0 && !makeRoomFromNoShootTarget()) return false
    const spawnPoint = findFreeSpawnPoint(Math.floor(random() * freeSpawnPointCount))
    if (spawnPoint < 0) return false
    setSpawnPointTaken(spawnPoint, true)
    target.status = 'up'
    target.spawnPoint = spawnPoint
    onTargetEmerge?.(nextTargetIndex, target.spec, spawnPoint)
    nextTargetIndex += 1
    return true
  }

  const update = (stepSeconds: number) => {
    emergeCooldown -= stepSeconds
    // A blocked Target retries next step; the cooldown restarts only after an emergence.
    while (emergeCooldown <= 0 && emergeNextTarget()) emergeCooldown = spawnInterval
  }

  const registerShot = (targetIndex: number): ShotOutcome | null => {
    const target = progressByTarget[targetIndex]
    if (!target || target.status !== 'up') return null
    if (target.spec.isNoShoot) {
      // Leaving on the first Shot means a burst costs one Time penalty, not many.
      takeDown(target, 'removed')
      return { kind: 'noShoot' }
    }
    target.hits += 1
    if (target.hits < target.spec.resistance) {
      return { kind: 'hit', damageStepFraction: getDamageStepFraction(target.spec, target.hits) }
    }
    takeDown(target, 'cleared')
    return { kind: 'cleared', points: target.spec.points }
  }

  const isCleared = () => progressByTarget.every((target) => target.status === 'cleared' || target.spec.isNoShoot)

  return { update, registerShot, isCleared }
}
