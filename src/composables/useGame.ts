import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import type { Ref } from 'vue'
import { getSessionAudioManager } from '../core/AudioManager'
import { createGame } from '../core/Game'
import type { AimPosition, Game, GameResults, GameState, GameStatus } from '../core/types'
import type { DifficultyId, LevelConfig } from '../levels/types'
import { Poki } from '../platform/poki'
import { IsTouchPrimary } from './inputDevice'

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

let hasLinkedAdBreakMute = false

/**
 * Poki: audio is muted during ads. The session's audio outlives every Game (the music plays over
 * Results, where ad breaks run), so it is linked once, for the whole session, by the first Game.
 */
const muteSessionAudioDuringAdBreaks = () => {
  if (hasLinkedAdBreakMute) return
  hasLinkedAdBreakMute = true
  Poki.onAdBreakChange(getSessionAudioManager().setAdPlaying)
}

/**
 * Bridges the framework-agnostic core to Vue: creates the game on mount,
 * mirrors its events into refs, and disposes everything on unmount.
 * Only imported by the lazy-loaded GameView, so three.js stays out of the menu chunk.
 */
export const useGame = (
  canvasRef: Readonly<Ref<HTMLCanvasElement | null>>,
  level: LevelConfig,
  difficultyId: DifficultyId,
  onFinished: (results: GameResults) => void,
) => {
  const gameState = shallowRef<GameState | null>(null)
  const aimPosition = shallowRef<AimPosition | null>(null)
  let game: Game | null = null
  let disposeDebugTools: (() => void) | null = null

  /** Poki: gameplayStart on the first press and each resume, gameplayStop on pause and end (the wrapper never repeats one). */
  const syncPokiGameplay = (status: GameStatus) => {
    if (status === 'running') Poki.gameplayStart()
    else Poki.gameplayStop()
  }

  /** The #debug tools (src/debug), only on the dev server and only with #debug in the URL. */
  const mountDebugToolsIfRequested = (debugGame: Game) => {
    // Builds replace import.meta.env.DEV with false, which drops this import (and tweakpane) from the bundle.
    if (import.meta.env.DEV && window.location.hash === '#debug') {
      void import('../debug/DebugTools').then(({ mountDebugTools }) => {
        // The game may have been unmounted while the tools loaded.
        if (game === debugGame) disposeDebugTools = mountDebugTools(debugGame.debug)
      })
    }
  }

  onMounted(() => {
    const canvas = canvasRef.value
    if (!canvas) return
    game = createGame(canvas, level, { reducedMotion: prefersReducedMotion(), difficultyId, isTouchPrimary: IsTouchPrimary })
    gameState.value = game.getState()
    game.events.on('state', (state) => {
      gameState.value = state
      syncPokiGameplay(state.status)
    })
    game.events.on('aim', (position) => {
      aimPosition.value = position
    })
    game.events.on('end', onFinished)
    // Sent once per session (the wrapper skips later Rounds'), when the first Round's files are in.
    game.events.on('loaded', Poki.gameLoadingFinished)
    muteSessionAudioDuringAdBreaks()
    mountDebugToolsIfRequested(game)
  })

  onBeforeUnmount(() => {
    disposeDebugTools?.()
    disposeDebugTools = null
    syncPokiGameplay('ended')
    game?.dispose()
    game = null
  })

  const requestReload = () => game?.requestReload()
  const pullTrigger = () => game?.pullTrigger()
  const releaseTrigger = () => game?.releaseTrigger()
  const pauseRound = () => game?.pause()

  return { gameState, aimPosition, requestReload, pullTrigger, releaseTrigger, pauseRound }
}
