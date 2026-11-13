import { effectScope, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import type { Ref } from 'vue'
import { getSessionAudioManager } from '../core/AudioManager'
import type { AudioManager } from '../core/AudioManager'
import { createGame } from '../core/Game'
import type { AimPosition, Game, GameResults, GameState, GameStatus } from '../core/types'
import type { DifficultyId, LevelConfig } from '../levels/types'
import { Poki } from '../platform/poki'
import { IsTouchPrimary } from './inputDevice'
import { useStorage } from './useStorage'

let hasLinkedSessionAudio = false

/** Applies the Options screen's volumes and mute now, and on every later change. */
const followPlayerOptions = (audioManager: AudioManager) => {
  const { saveData } = useStorage()
  // Detached: the watch lives for the session, not for the GameView that happened to start it.
  effectScope(true).run(() =>
    watch(
      () => saveData.value.options,
      ({ musicVolume, effectsVolume, isMuted }) => {
        audioManager.setMusicVolume(musicVolume)
        audioManager.setEffectsVolume(effectsVolume)
        audioManager.setMuted(isMuted)
      },
      { immediate: true },
    ),
  )
}

/**
 * The session's audio outlives every Game (the music plays over Results and the menus, where
 * the Options screen and ad breaks are), so it is linked once, for the whole session, by the
 * first Game: the Options screen's settings, and Poki's rule that audio is muted during ads.
 */
const linkSessionAudio = () => {
  if (hasLinkedSessionAudio) return
  hasLinkedSessionAudio = true
  const audioManager = getSessionAudioManager()
  followPlayerOptions(audioManager)
  Poki.onAdBreakChange(audioManager.setAdPlaying)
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
    game = createGame(canvas, level, { difficultyId, isTouchPrimary: IsTouchPrimary })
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
    linkSessionAudio()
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
