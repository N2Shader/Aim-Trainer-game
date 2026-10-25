// Shows the Section's Targets: places a pooled mesh at its Spawn point, plays
// the emerge motion, and flashes on Hits and the Clear. The rules (Resistance,
// Clearing, emergence order) live in Section.ts.

import type { Camera } from 'three'
import type { SpawnPointConfig } from '../levels/types'
import { TargetColor } from './TargetPool'
import type { Target, TargetPool } from './TargetPool'

const FlashColor = 0xffffff
const HitFlashDuration = 0.04
const ClearFlashDuration = 0.08
const EmergeDuration = 0.25

export interface TargetSpawnerOptions {
  spawnPoints: readonly SpawnPointConfig[]
  camera: Camera
  /** Targets appear in place instead of sliding out of their wall. */
  reducedMotion: boolean
}

export interface TargetSpawner {
  /** Shows a Section Target emerging from its Spawn point. */
  emergeTarget: (sectionTargetIndex: number, spawnPointIndex: number) => void
  update: (stepSeconds: number) => void
  /** Brief flash for a Hit that doesn't Clear the Target. */
  markHit: (target: Target) => void
  /** The Target stops being shootable, flashes and is released. */
  markCleared: (target: Target) => void
}

const easeOutCubic = (progress: number) => 1 - (1 - progress) ** 3

export const createTargetSpawner = (
  pool: TargetPool,
  { spawnPoints, camera, reducedMotion }: TargetSpawnerOptions,
): TargetSpawner => {
  const emergeDuration = reducedMotion ? 0 : EmergeDuration

  const emergeTarget = (sectionTargetIndex: number, spawnPointIndex: number) => {
    const spawnPoint = spawnPoints[spawnPointIndex]
    // The Section already counts this Target as up: failing silently would leave it unclearable.
    if (!spawnPoint) throw new Error(`Section Target ${sectionTargetIndex}: no Spawn point ${spawnPointIndex}`)
    const target = pool.acquire()
    if (!target) throw new Error('Target pool exhausted')
    const { position, emergeOffset } = spawnPoint
    target.sectionTargetIndex = sectionTargetIndex
    target.emergeTo.set(position.x, position.y, position.z)
    target.emergeFrom.set(emergeOffset.x, emergeOffset.y, emergeOffset.z).add(target.emergeTo)
    // Plane front (+Z) faces the camera. Static camera, so once per emergence is enough.
    target.mesh.position.copy(target.emergeTo)
    target.mesh.lookAt(camera.position)
    if (emergeDuration > 0) target.mesh.position.copy(target.emergeFrom)
  }

  const updateEmergeMotion = (target: Target, stepSeconds: number) => {
    if (target.emergeElapsed >= emergeDuration) return
    target.emergeElapsed += stepSeconds
    const progress = Math.min(1, target.emergeElapsed / emergeDuration)
    target.mesh.position.lerpVectors(target.emergeFrom, target.emergeTo, easeOutCubic(progress))
  }

  const updateFlash = (target: Target, stepSeconds: number) => {
    if (target.flashTimer <= 0) return
    target.flashTimer -= stepSeconds
    if (target.flashTimer > 0) return
    if (target.state === 'clearing') pool.release(target)
    else target.mesh.material.color.setHex(TargetColor)
  }

  const update = (stepSeconds: number) => {
    pool.targets.forEach((target) => {
      if (target.state === 'idle') return
      updateEmergeMotion(target, stepSeconds)
      updateFlash(target, stepSeconds)
    })
  }

  const startFlash = (target: Target, duration: number) => {
    target.flashTimer = duration
    target.mesh.material.color.setHex(FlashColor)
  }

  const markHit = (target: Target) => startFlash(target, HitFlashDuration)

  const markCleared = (target: Target) => {
    target.state = 'clearing'
    startFlash(target, ClearFlashDuration)
  }

  return { emergeTarget, update, markHit, markCleared }
}
