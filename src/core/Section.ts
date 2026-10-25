// Section rules, framework-agnostic and free of three.js: which Targets are
// up, how many Hits each has taken, and when the Section is Cleared (ADR 0005).

/** One Target of a Section, resolved from config. */
export interface SectionTargetSpec {
  /** Index of the Spawn point it emerges from. */
  spawnPoint: number
  /** Hits needed to Clear it. */
  resistance: number
  /** Added to the Score on the clearing Hit. */
  points: number
  /** Never Cleared and doesn't block the Section. */
  isNoShoot: boolean
}

export interface SectionOptions {
  /** Every Target of the Section, in emergence order. */
  targets: readonly SectionTargetSpec[]
  /** Seconds between emergences; 0 emerges every Target that fits at once. */
  spawnInterval: number
  maxActiveTargets: number
  /** Called when a Target emerges from its Spawn point. */
  onTargetEmerge?: (targetIndex: number, spec: SectionTargetSpec) => void
}

export type ShotOutcome = { kind: 'hit' } | { kind: 'cleared'; points: number } | { kind: 'noShoot' }

export interface Section {
  update: (stepSeconds: number) => void
  /** Resolves a Shot that landed on an up Target (a Hit, or a Miss on a No-shoot); null if it isn't up. */
  registerShot: (targetIndex: number) => ShotOutcome | null
  /** True once every Target except No-shoot Targets is Cleared. */
  isCleared: () => boolean
}

type TargetStatus = 'waiting' | 'up' | 'cleared'

interface TargetProgress {
  spec: SectionTargetSpec
  status: TargetStatus
  hits: number
}

export const createSection = ({
  targets,
  spawnInterval,
  maxActiveTargets,
  onTargetEmerge,
}: SectionOptions): Section => {
  const progressByTarget: TargetProgress[] = targets.map((spec) => ({ spec, status: 'waiting', hits: 0 }))
  /** Next Target to emerge; Targets emerge strictly in order. */
  let nextTargetIndex = 0
  let emergeCooldown = 0

  const isSpawnPointOccupied = (spawnPoint: number) =>
    progressByTarget.some((target) => target.status === 'up' && target.spec.spawnPoint === spawnPoint)

  const countTargetsUp = () => progressByTarget.filter((target) => target.status === 'up').length

  const canEmerge = (spec: SectionTargetSpec) =>
    countTargetsUp() < maxActiveTargets && !isSpawnPointOccupied(spec.spawnPoint)

  const emergeNextTarget = (): boolean => {
    const target = progressByTarget[nextTargetIndex]
    if (!target || !canEmerge(target.spec)) return false
    target.status = 'up'
    onTargetEmerge?.(nextTargetIndex, target.spec)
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
    if (target.spec.isNoShoot) return { kind: 'noShoot' }
    target.hits += 1
    if (target.hits < target.spec.resistance) return { kind: 'hit' }
    target.status = 'cleared'
    return { kind: 'cleared', points: target.spec.points }
  }

  const isCleared = () => progressByTarget.every((target) => target.status === 'cleared' || target.spec.isNoShoot)

  return { update, registerShot, isCleared }
}
