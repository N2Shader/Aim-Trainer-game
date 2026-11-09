import { describe, expect, it, vi } from 'vitest'
import type { LevelConfig } from '../levels/types'
import { createEventBus } from './Events'
import { createGameSounds } from './GameSounds'
import type { SoundOutput } from './GameSounds'
import { createScoring } from './Scoring'
import { createShotOutcomes } from './ShotOutcomes'
import type { Target } from './TargetPool'
import type { TargetSpawner } from './TargetSpawner'
import { createTimer } from './Timer'
import type { GameEvents } from './types'

const TargetTypes = {
  standard: { behavior: 'static', points: 100 },
  noShoot: { behavior: 'noShoot', timePenalty: 5 },
} as unknown as LevelConfig['targetTypes']

const createFakeSoundOutput = () => ({ playEffect: vi.fn(), startMusic: vi.fn() }) satisfies SoundOutput

const createFakeTarget = (typeId: string) => ({ typeId }) as Target

const createShotOutcomesWithSounds = () => {
  const output = createFakeSoundOutput()
  const sounds = createGameSounds(output)
  const spawner = { markHit: vi.fn(), markCleared: vi.fn(), markNoShootHit: vi.fn() } as unknown as TargetSpawner
  const shotOutcomes = createShotOutcomes({
    targetTypes: TargetTypes,
    events: createEventBus<GameEvents>(),
    scoring: createScoring(),
    spawner,
    timer: createTimer(60),
    sounds,
  })
  return { output, shotOutcomes }
}

describe('GameSounds', () => {
  describe('Shot outcomes', () => {
    it('plays Hit for a Hit that leaves the Target up', () => {
      const { output, shotOutcomes } = createShotOutcomesWithSounds()
      shotOutcomes.resolveShotOnTarget(createFakeTarget('standard'), { kind: 'hit', damageStepFraction: 0 })
      expect(output.playEffect).toHaveBeenCalledExactlyOnceWith('hit')
    })

    it('plays Clear, not Hit, for the clearing Hit', () => {
      const { output, shotOutcomes } = createShotOutcomesWithSounds()
      shotOutcomes.resolveShotOnTarget(createFakeTarget('standard'), { kind: 'cleared', points: 100 })
      expect(output.playEffect).toHaveBeenCalledExactlyOnceWith('clear')
    })

    it('plays No-shoot, not Miss, for a Shot on a No-shoot Target', () => {
      const { output, shotOutcomes } = createShotOutcomesWithSounds()
      shotOutcomes.resolveShotOnTarget(createFakeTarget('noShoot'), { kind: 'noShoot' })
      expect(output.playEffect).toHaveBeenCalledExactlyOnceWith('noShoot')
    })

    it('plays nothing for a Shot on a wall, the Hallway or the floor', () => {
      const { output, shotOutcomes } = createShotOutcomesWithSounds()
      shotOutcomes.registerMiss()
      expect(output.playEffect).not.toHaveBeenCalled()
    })
  })

  describe('Machine gun', () => {
    it('plays Shot, Dry fire and Reload', () => {
      const output = createFakeSoundOutput()
      const sounds = createGameSounds(output)
      sounds.playShot()
      sounds.playDryFire()
      sounds.playReload()
      expect(output.playEffect.mock.calls).toEqual([['shot'], ['dryFire'], ['reload']])
    })
  })

  describe('Round status', () => {
    it('plays Round start and starts the music on the first run', () => {
      const output = createFakeSoundOutput()
      const sounds = createGameSounds(output)
      sounds.followStatus('ready')
      expect(output.playEffect).not.toHaveBeenCalled()
      sounds.followStatus('running')
      expect(output.playEffect).toHaveBeenCalledExactlyOnceWith('roundStart')
      expect(output.startMusic).toHaveBeenCalledOnce()
    })

    it('plays Round start once, not again on resume or on repeated running states', () => {
      const output = createFakeSoundOutput()
      const sounds = createGameSounds(output)
      ;(['running', 'running', 'paused', 'running'] as const).forEach(sounds.followStatus)
      expect(output.playEffect).toHaveBeenCalledExactlyOnceWith('roundStart')
    })

    it('plays Round end once when the Round ends', () => {
      const output = createFakeSoundOutput()
      const sounds = createGameSounds(output)
      ;(['running', 'ended', 'ended'] as const).forEach(sounds.followStatus)
      expect(output.playEffect.mock.calls).toEqual([['roundStart'], ['roundEnd']])
    })
  })
})
