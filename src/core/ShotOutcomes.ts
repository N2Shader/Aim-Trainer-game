// What a resolved Shot does to the Round: the Target's reaction, the Score, the
// Time penalty, the `hit` / `miss` events and the Target's sound (a Miss on a surface is silent).
// Every Shot ends in exactly one of them.

import type { LevelConfig } from '../levels/types'
import type { EventBus } from './Events'
import type { GameSounds } from './GameSounds'
import type { Scoring } from './Scoring'
import type { ShotOutcome } from './Section'
import type { Target } from './TargetPool'
import type { TargetSpawner } from './TargetSpawner'
import type { Timer } from './Timer'
import type { GameEvents } from './types'

export interface ShotOutcomesOptions {
  targetTypes: LevelConfig['targetTypes']
  events: EventBus<GameEvents>
  scoring: Scoring
  spawner: TargetSpawner
  timer: Timer
  sounds: Pick<GameSounds, 'playHit' | 'playClear' | 'playNoShoot'>
}

export interface ShotOutcomes {
  /** A Shot on a wall, the Hallway or the floor. */
  registerMiss: () => void
  resolveShotOnTarget: (target: Target, outcome: ShotOutcome) => void
}

export const createShotOutcomes = ({
  targetTypes,
  events,
  scoring,
  spawner,
  timer,
  sounds,
}: ShotOutcomesOptions): ShotOutcomes => {
  const countTargetHit = (points: number) => {
    scoring.registerHit(points)
    events.emit('hit', { points })
  }

  const registerMiss = () => {
    scoring.registerMiss()
    events.emit('miss', undefined)
  }

  const applyNoShootPenalty = (typeId: string) => {
    const type = targetTypes[typeId]
    if (type?.behavior === 'noShoot') timer.applyTimePenalty(type.timePenalty)
  }

  const resolveShotOnTarget = (target: Target, outcome: ShotOutcome) => {
    if (outcome.kind === 'noShoot') {
      // A Shot on a No-shoot Target is a Miss (glossary). The Target leaves, so a burst costs one Time penalty.
      spawner.markNoShootHit(target)
      applyNoShootPenalty(target.typeId)
      registerMiss()
      sounds.playNoShoot()
    } else if (outcome.kind === 'cleared') {
      spawner.markCleared(target)
      countTargetHit(outcome.points)
      sounds.playClear()
    } else {
      spawner.markHit(target, outcome.damageStepFraction)
      countTargetHit(0)
      sounds.playHit()
    }
  }

  return { registerMiss, resolveShotOnTarget }
}
