// What the Round sounds like: which effect each moment plays (no Web Audio here, so
// it can be tested). The Round start plays on the first press that runs the Round,
// not on a resume; the music loop starts with it and keeps going across Rounds.

import type { SoundEffectId } from './SoundEffects'
import type { GameStatus } from './types'

/** Where the sounds go: the session's audio manager, or a fake in tests. */
export interface SoundOutput {
  playEffect: (effectId: SoundEffectId) => void
  /** Starts the music loop; does nothing if it already plays. */
  startMusic: () => void
}

export interface GameSounds {
  playShot: () => void
  /** A Hit that leaves the Target up. */
  playHit: () => void
  /** The clearing Hit. */
  playClear: () => void
  /** A Shot on a No-shoot Target: a Miss with its own sound. */
  playNoShoot: () => void
  playDryFire: () => void
  playReload: () => void
  /** Plays Round start and Round end as the Round's status reaches them, once each. */
  followStatus: (status: GameStatus) => void
}

export const createGameSounds = (output: SoundOutput): GameSounds => {
  let hasStarted = false
  let hasEnded = false

  const playRoundStartOnce = () => {
    if (hasStarted) return
    hasStarted = true
    output.playEffect('roundStart')
    output.startMusic()
  }

  const playRoundEndOnce = () => {
    if (hasEnded) return
    hasEnded = true
    output.playEffect('roundEnd')
  }

  const followStatus = (status: GameStatus) => {
    if (status === 'running') playRoundStartOnce()
    else if (status === 'ended') playRoundEndOnce()
  }

  return {
    playShot: () => output.playEffect('shot'),
    playHit: () => output.playEffect('hit'),
    playClear: () => output.playEffect('clear'),
    playNoShoot: () => output.playEffect('noShoot'),
    playDryFire: () => output.playEffect('dryFire'),
    playReload: () => output.playEffect('reload'),
    followStatus,
  }
}
