// Shows the Section's Targets: parents a pooled mesh to its Section's group at
// a Spawn point, plays the emerge motion, flies Moving Targets, and flashes on
// Hits and the Clear. The rules (Resistance, Clearing, emergence order and
// Spawn point choice) live in Section.ts.

import type { Color, Object3D } from 'three'
import type { TargetTypeConfig } from '../levels/types'
import { Easings } from './Easing'
import type { SpawnPoint } from './SpawnPoints'
import { updateFlight } from './TargetFlight'
import { showTargetFlashColor, showTargetRestColor } from './TargetMaterial'
import type { Target, TargetPool } from './TargetPool'

export const FlashColor = 0xffffff
export const NoShootFlashColor = 0xff2d2d
export const HitFlashDuration = 0.04
export const ClearFlashDuration = 0.08
export const NoShootFlashDuration = 0.15
const EmergeDuration = 0.25
/**
 * Darkening at a damage step fraction of 1 (0 none, 1 black). A Target never reaches it: its last step
 * before the Clear is (steps − 1) / steps of it, so an Armored Target ends 60% darker.
 */
const DamageDarkening = 0.9

/** Sets `restColor` to `color` darkened for the damage step reached. */
export const applyDamageStepColor = (restColor: Color, color: number, damageStepFraction: number) =>
  restColor.setHex(color).multiplyScalar(1 - DamageDarkening * damageStepFraction)
/** Gap between a wall's top edge and an emerged Target. */
const WallClearance = 0.1

export interface TargetSpawnerOptions {
  targetTypes: Readonly<Record<string, TargetTypeConfig>>
  /** How far a Target's size may differ from its type's, as a fraction, either way. */
  sizeVariation: number
  random: () => number
}

export interface TargetSpawner {
  /** Shows a Section Target of `typeId` emerging at a Spawn point of `section` (the Section's group). */
  emergeTarget: (sectionTargetIndex: number, typeId: string, section: Object3D, spawnPoint: SpawnPoint) => void
  update: (stepSeconds: number) => void
  /** Brief flash for a Hit that doesn't Clear the Target, then its colour for the damage step reached. */
  markHit: (target: Target, damageStepFraction: number) => void
  /** The Target stops being shootable, flashes and is released. */
  markCleared: (target: Target) => void
  /** A Shot landed on a No-shoot Target: it stops being shootable, flashes red and is released. */
  markNoShootHit: (target: Target) => void
  /** Removes the Targets still up when their Section is Cleared: its No-shoot Targets. */
  releaseUpTargets: () => void
  /** Removes the current Section's up Target `sectionTargetIndex` at once, e.g. a No-shoot Target giving way. */
  releaseUpTarget: (sectionTargetIndex: number) => void
}

export const createTargetSpawner = (
  pool: TargetPool,
  { targetTypes, sizeVariation, random }: TargetSpawnerOptions,
): TargetSpawner => {
  const emergeTarget = (sectionTargetIndex: number, typeId: string, section: Object3D, spawnPoint: SpawnPoint) => {
    const type = targetTypes[typeId]
    // The Section already counts this Target as up: failing silently would leave it unclearable.
    if (!type) throw new Error(`Section Target ${sectionTargetIndex}: unknown Target type "${typeId}"`)
    const target = pool.acquire(typeId)
    if (!target) throw new Error(`Target pool exhausted for "${typeId}"`)
    const sizeScale = 1 + sizeVariation * (random() * 2 - 1)
    target.mesh.scale.setScalar(sizeScale)
    const riseHeight = (type.size * sizeScale) / 2 + WallClearance
    target.sectionTargetIndex = sectionTargetIndex
    target.emergeTo.set(spawnPoint.x, spawnPoint.topY + riseHeight, spawnPoint.z)
    target.emergeFrom.set(spawnPoint.x, spawnPoint.topY - riseHeight, spawnPoint.z)
    // In the Section's frame the camera looks down -Z, so the unrotated shape faces it.
    section.add(target.mesh)
    target.mesh.position.copy(target.emergeFrom)
  }

  const isEmerging = (target: Target) => target.emergeElapsed < EmergeDuration

  const updateEmergeMotion = (target: Target, stepSeconds: number) => {
    target.emergeElapsed += stepSeconds
    const progress = Math.min(1, target.emergeElapsed / EmergeDuration)
    target.mesh.position.lerpVectors(target.emergeFrom, target.emergeTo, Easings.easeOutCubic(progress))
  }

  const updateMotion = (target: Target, stepSeconds: number) => {
    if (isEmerging(target)) {
      updateEmergeMotion(target, stepSeconds)
      return
    }
    const type = targetTypes[target.typeId]
    if (target.state === 'up' && type?.behavior === 'moving') updateFlight(target, type, random, stepSeconds)
  }

  const updateFlash = (target: Target, stepSeconds: number) => {
    if (target.flashTimer <= 0) return
    target.flashTimer -= stepSeconds
    if (target.flashTimer > 0) return
    if (target.state === 'leaving') pool.release(target)
    else showTargetRestColor(target.mesh.material, target.restColor)
  }

  const update = (stepSeconds: number) => {
    pool.targets.forEach((target) => {
      if (target.state === 'idle') return
      updateMotion(target, stepSeconds)
      updateFlash(target, stepSeconds)
    })
  }

  const startFlash = (target: Target, color: number, duration: number) => {
    target.flashTimer = duration
    showTargetFlashColor(target.mesh.material, color)
  }

  const markHit = (target: Target, damageStepFraction: number) => {
    applyDamageStepColor(target.restColor, target.color, damageStepFraction)
    startFlash(target, FlashColor, HitFlashDuration)
  }

  const startLeaving = (target: Target, color: number, duration: number) => {
    target.state = 'leaving'
    startFlash(target, color, duration)
  }

  const markCleared = (target: Target) => startLeaving(target, FlashColor, ClearFlashDuration)

  const markNoShootHit = (target: Target) => startLeaving(target, NoShootFlashColor, NoShootFlashDuration)

  const releaseUpTargets = () =>
    pool.targets.forEach((target) => {
      if (target.state === 'up') pool.release(target)
    })

  // Only the current Section has Targets up: the last one's were released when it was Cleared.
  const releaseUpTarget = (sectionTargetIndex: number) => {
    const target = pool.targets.find((candidate) => candidate.state === 'up' && candidate.sectionTargetIndex === sectionTargetIndex)
    if (target) pool.release(target)
  }

  return { emergeTarget, update, markHit, markCleared, markNoShootHit, releaseUpTargets, releaseUpTarget }
}
