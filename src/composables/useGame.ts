import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import type { Ref } from 'vue'
import { createGame } from '../core/Game'
import type { AimPosition, Game, GameResults, GameState, GameStatus, SpikeTouchAccess } from '../core/types'
import type { DifficultyId, LevelConfig } from '../levels/types'
import { Poki } from '../platform/poki'

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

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
  /** SPIKE(01): handed to the touch aiming spike overlay. */
  const spikeTouch = shallowRef<SpikeTouchAccess | null>(null)
  let game: Game | null = null
  let disposeDebugTools: (() => void) | null = null
  let isGameplayRunning = false

  /** Poki: gameplayStart on the first press and each resume, gameplayStop on pause and end. Never twice in a row. */
  const syncPokiGameplay = (status: GameStatus) => {
    const isRunning = status === 'running'
    if (isRunning === isGameplayRunning) return
    isGameplayRunning = isRunning
    if (isRunning) Poki.gameplayStart()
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
    game = createGame(canvas, level, { reducedMotion: prefersReducedMotion(), difficultyId })
    gameState.value = game.getState()
    game.events.on('state', (state) => {
      gameState.value = state
      syncPokiGameplay(state.status)
    })
    game.events.on('aim', (position) => {
      aimPosition.value = position
    })
    game.events.on('end', onFinished)
    spikeTouch.value = game.spikeTouch
    mountDebugToolsIfRequested(game)
  })

  onBeforeUnmount(() => {
    disposeDebugTools?.()
    disposeDebugTools = null
    syncPokiGameplay('ended')
    spikeTouch.value = null
    game?.dispose()
    game = null
  })

  const requestReload = () => game?.requestReload()

  return { gameState, aimPosition, requestReload, spikeTouch }
}
