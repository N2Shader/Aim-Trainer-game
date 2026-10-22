// Framework-agnostic game entry point. Owns the engine, loop, input, spawner
// and scoring for one round, and exposes state through events. Loaded with a
// dynamic import so three.js is not part of the menu bundle.

import type { LevelConfig } from '../levels/types'
import { createEngine } from './Engine'
import { createEventBus } from './Events'
import { createGameLoop } from './GameLoop'
import { createPointerInput } from './PointerInput'
import { createScoring, getAccuracy } from './Scoring'
import { createShooter } from './Shooter'
import { createTargetPool } from './TargetPool'
import { createTargetSpawner } from './TargetSpawner'
import type { Game, GameEvents, GameResults, GameState, GameStatus } from './types'

/** Extra pool slots so hit targets can finish their flash while new ones spawn. */
const PoolCapacityFactor = 2

export const createGame = (canvas: HTMLCanvasElement, level: LevelConfig): Game => {
  const events = createEventBus<GameEvents>()
  const engine = createEngine(canvas, level.camera)
  const pool = createTargetPool(engine.scene, level.targetSize, level.maxActiveTargets * PoolCapacityFactor)
  const spawner = createTargetSpawner(pool, level, engine.camera)
  const shooter = createShooter(engine.camera)
  const scoring = createScoring()

  let status: GameStatus = 'idle'
  let timeLeft = level.timeLimit
  let displayedSeconds = Math.ceil(timeLeft)

  const getState = (): GameState => ({ status, timeLeft, ...scoring.getSnapshot() })

  const emitState = () => events.emit('state', getState())

  const fireAt = (ndcX: number, ndcY: number) => {
    if (status !== 'running') return
    const hitObject = shooter.castRay(ndcX, ndcY, pool.getActiveMeshes())
    const target = hitObject ? pool.findTargetByMesh(hitObject) : undefined
    if (target) {
      spawner.markHit(target)
      scoring.registerHit(level.pointsPerHit)
      events.emit('hit', { points: level.pointsPerHit })
    } else {
      scoring.registerMiss()
      events.emit('miss', undefined)
    }
    emitState()
  }

  const input = createPointerInput(canvas, {
    onAim: (x, y) => events.emit('aim', { x, y }),
    onFire: fireAt,
  })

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
    spawner.update(stepSeconds)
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
    pool.dispose()
    engine.dispose()
    events.clear()
  }

  return { events, getState, start, dispose }
}
