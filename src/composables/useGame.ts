import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import type { Ref } from 'vue'
import { createGame } from '../core/Game'
import type { AimPosition, Game, GameResults, GameState } from '../core/types'
import type { LevelConfig } from '../levels/types'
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
  onFinished: (results: GameResults) => void,
) => {
  const gameState = shallowRef<GameState | null>(null)
  const aimPosition = shallowRef<AimPosition | null>(null)
  let game: Game | null = null

  onMounted(() => {
    const canvas = canvasRef.value
    if (!canvas) return
    game = createGame(canvas, level, { reducedMotion: prefersReducedMotion() })
    game.events.on('state', (state) => {
      gameState.value = state
    })
    game.events.on('aim', (position) => {
      aimPosition.value = position
    })
    game.events.on('end', (results) => {
      Poki.gameplayStop()
      onFinished(results)
    })
    Poki.gameplayStart()
    game.start()
  })

  onBeforeUnmount(() => {
    if (game?.getState().status === 'running') Poki.gameplayStop()
    game?.dispose()
    game = null
  })

  return { gameState, aimPosition }
}
