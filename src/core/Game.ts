// Framework-agnostic game entry point. Owns the engine, loop, input, Section,
// spawner and scoring for one round, and exposes state through events. Loaded with a
// dynamic import so three.js is not part of the menu bundle.

import type { LevelConfig } from '../levels/types'
import { createEngine } from './Engine'
import { createEventBus } from './Events'
import { createGameLoop } from './GameLoop'
import { createMachineGun } from './MachineGun'
import { createMuzzleFlash } from './MuzzleFlash'
import { createPointerInput } from './PointerInput'
import { createScoring, getAccuracy } from './Scoring'
import { createSection } from './Section'
import type { SectionTargetSpec } from './Section'
import { createShooter } from './Shooter'
import { createTargetPool } from './TargetPool'
import { createTargetSpawner } from './TargetSpawner'
import type { Game, GameEvents, GameOptions, GameResults, GameState, GameStatus } from './types'
import { createWalls } from './Walls'

/**
 * Two meshes per Spawn point: a Cleared Target finishes its flash while the
 * next one emerges there. Enough that the pool never runs out.
 */
const PoolCapacityFactor = 2

/** Every Section Target is a Standard Target until Target types exist (ticket 05). */
const getSectionTargetSpecs = ({ section, standardTarget }: LevelConfig): SectionTargetSpec[] =>
  section.targets.map(({ spawnPoint }) => ({
    spawnPoint,
    resistance: standardTarget.resistance,
    points: standardTarget.points,
    isNoShoot: false,
  }))

export const createGame = (canvas: HTMLCanvasElement, level: LevelConfig, { reducedMotion }: GameOptions): Game => {
  const events = createEventBus<GameEvents>()
  const engine = createEngine(canvas, level.camera)
  const walls = createWalls(engine.scene, level.walls)
  const pool = createTargetPool(
    engine.scene,
    level.standardTarget.size,
    level.spawnPoints.length * PoolCapacityFactor,
  )
  const spawner = createTargetSpawner(pool, { spawnPoints: level.spawnPoints, camera: engine.camera, reducedMotion })
  const section = createSection({
    targets: getSectionTargetSpecs(level),
    spawnInterval: level.spawnInterval,
    maxActiveTargets: level.maxActiveTargets,
    onTargetEmerge: (targetIndex, { spawnPoint }) => spawner.emergeTarget(targetIndex, spawnPoint),
  })
  const shooter = createShooter(engine.camera)
  const scoring = createScoring()
  const machineGun = createMachineGun(level.weapon)
  const muzzleFlash = createMuzzleFlash(engine.camera)

  let status: GameStatus = 'idle'
  let timeLeft = level.timeLimit
  let displayedSeconds = Math.ceil(timeLeft)

  const getState = (): GameState => ({ status, timeLeft, ...scoring.getSnapshot() })

  const emitState = () => events.emit('state', getState())

  const input = createPointerInput(canvas, {
    onAim: (x, y) => events.emit('aim', { x, y }),
    onTriggerPull: machineGun.pullTrigger,
    onTriggerRelease: machineGun.releaseTrigger,
  })

  /** The Target under the aim, unless a wall is in front of it. */
  const findTargetUnderAim = () => {
    const hitObject = shooter.castRay(input.aimNdc.x, input.aimNdc.y, [...walls.meshes, ...pool.getActiveMeshes()])
    return hitObject ? pool.findTargetByMesh(hitObject) : undefined
  }

  const registerTargetHit = (points: number) => {
    scoring.registerHit(points)
    events.emit('hit', { points })
  }

  /** Resolves one Shot at the current aim: a Hit or a Miss, never neither. */
  const fireShot = () => {
    muzzleFlash.showForShot()
    const target = findTargetUnderAim()
    const outcome = target ? section.registerShot(target.sectionTargetIndex) : null
    // A Shot on a No-shoot Target is a Miss (glossary).
    if (!target || !outcome || outcome.kind === 'noShoot') {
      scoring.registerMiss()
      events.emit('miss', undefined)
    } else if (outcome.kind === 'cleared') {
      spawner.markCleared(target)
      registerTargetHit(outcome.points)
    } else {
      spawner.markHit(target)
      registerTargetHit(0)
    }
    emitState()
  }

  const finishRound = () => {
    status = 'ended'
    loop.stop()
    const snapshot = scoring.getSnapshot()
    const results: GameResults = {
      ...snapshot,
      levelId: level.id,
      accuracy: getAccuracy(snapshot.hits, snapshot.shots),
      finishedAt: Date.now(),
    }
    emitState()
    events.emit('end', results)
  }

  const update = (stepSeconds: number) => {
    if (status !== 'running') return
    // EXTENSION POINT (camera rail): rail.update(engine.camera, elapsed) goes here.
    timeLeft = Math.max(0, timeLeft - stepSeconds)
    if (machineGun.update(stepSeconds)) fireShot()
    muzzleFlash.update(stepSeconds)
    section.update(stepSeconds)
    spawner.update(stepSeconds)
    // One Section until the Camera rail exists (ticket 09): Clearing it ends the Round.
    if (section.isCleared()) {
      events.emit('sectionCleared', undefined)
      finishRound()
      return
    }
    if (timeLeft === 0) {
      finishRound()
      return
    }
    // HUD only shows whole seconds; avoid emitting state every step.
    const seconds = Math.ceil(timeLeft)
    if (seconds !== displayedSeconds) {
      displayedSeconds = seconds
      emitState()
    }
  }

  const loop = createGameLoop({ update, render: engine.render })

  const start = () => {
    if (status !== 'idle') return
    status = 'running'
    emitState()
    loop.start()
  }

  const dispose = () => {
    loop.dispose()
    input.dispose()
    muzzleFlash.dispose()
    pool.dispose()
    walls.dispose()
    engine.dispose()
    events.clear()
  }

  return { events, getState, start, dispose }
}
