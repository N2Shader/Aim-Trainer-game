import { Vector3 } from 'three'
import type { Camera } from 'three'
import type { LevelConfig, RangeConfig } from '../levels/types'
import type { Target, TargetPool } from './TargetPool'

const HitFlashColor = 0xffffff
const HitFlashDuration = 0.08
const MaxSpawnAttempts = 8
/** Minimum center distance between targets, as a multiple of target size. */
const MinSpacingFactor = 1.25

export interface TargetSpawner {
  update: (stepSeconds: number) => void
  /** Marks a target as hit: it stops being shootable and flashes briefly. */
  markHit: (target: Target) => void
}

const getRandomInRange = ({ min, max }: RangeConfig) => min + Math.random() * (max - min)

export const createTargetSpawner = (
  pool: TargetPool,
  level: LevelConfig,
  camera: Camera,
): TargetSpawner => {
  const candidatePosition = new Vector3()
  const minSpacing = level.targetSize * MinSpacingFactor
  let spawnCooldown = 0

  const countActiveTargets = () => pool.targets.filter((target) => target.state === 'active').length

  const overlapsVisibleTarget = (position: Vector3) =>
    pool.targets.some(
      (target) => target.state !== 'idle' && target.mesh.position.distanceTo(position) < minSpacing,
    )

  const pickSpawnPosition = (): boolean => {
    const { spawnArea } = level
    for (let attempt = 0; attempt < MaxSpawnAttempts; attempt++) {
      candidatePosition.set(
        getRandomInRange(spawnArea.x),
        getRandomInRange(spawnArea.y),
        getRandomInRange(spawnArea.z),
      )
      if (!overlapsVisibleTarget(candidatePosition)) return true
    }
    return false
  }

  const trySpawnTarget = (): boolean => {
    if (countActiveTargets() >= level.maxActiveTargets) return false
    if (!pickSpawnPosition()) return false
    const target = pool.acquire()
    if (!target) return false
    target.mesh.position.copy(candidatePosition)
    // Plane front (+Z) faces the camera. Static camera, so once per spawn is enough.
    target.mesh.lookAt(camera.position)
    return true
  }

  const updateTargets = (stepSeconds: number) => {
    pool.targets.forEach((target) => {
      if (target.state === 'active') {
        target.timer += stepSeconds
        if (target.timer >= level.targetLifetime) pool.release(target)
      } else if (target.state === 'hit') {
        target.timer -= stepSeconds
        if (target.timer <= 0) pool.release(target)
      }
    })
  }

  const update = (stepSeconds: number) => {
    updateTargets(stepSeconds)
    spawnCooldown -= stepSeconds
    // If the spawn is blocked (cap reached / no free spot), retry next step.
    if (spawnCooldown <= 0 && trySpawnTarget()) spawnCooldown = level.spawnInterval
  }

  const markHit = (target: Target) => {
    target.state = 'hit'
    target.timer = HitFlashDuration
    target.mesh.material.color.setHex(HitFlashColor)
  }

  return { update, markHit }
}
