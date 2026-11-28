// Framework-agnostic game entry point. Owns the engine, loop, input, world,
// Round and scoring for one Round, and exposes state through events. It renders
// from creation; the Round runs from the player's first press (PlayControl).
// Loaded with a dynamic import so three.js is not part of the menu bundle.

import { Vector3 } from 'three'
import type { LevelConfig } from '../levels/types'
import { createAdaptiveLights } from './AdaptiveLights'
import { createAssetLoadingManager } from './AssetLoading'
import { getSessionAudioManager } from './AudioManager'
import { createEngine } from './Engine'
import { createEventBus } from './Events'
import { createGameDebugAccess } from './GameDebugAccess'
import { createGameLoop } from './GameLoop'
import { createGameSounds } from './GameSounds'
import { createImpactMarks } from './ImpactMarks'
import { createMachineGun } from './MachineGun'
import { createKeyboardInput } from './KeyboardInput'
import { createMachineGunModel } from './MachineGunModel'
import { createPlayControl } from './PlayControl'
import { createPointerInput } from './PointerInput'
import { createRail } from './Rail'
import { createRailCamera } from './RailCamera'
import { createRound } from './Round'
import { createGameResults, createScoring } from './Scoring'
import { createShooter } from './Shooter'
import { createShotOutcomes } from './ShotOutcomes'
import { createTargetPool } from './TargetPool'
import { createTargetSpawner } from './TargetSpawner'
import { getSpawnPointSpacing, getTargetPoolEntries } from './TargetTypes'
import { createTimer, getRoundTimeLimit } from './Timer'
import { createTracers } from './Tracers'
import type { Game, GameEvents, GameOptions, GameState } from './types'
import { createWorld } from './World'

export const createGame = (
  canvas: HTMLCanvasElement,
  level: LevelConfig,
  { difficultyId, isTouchPrimary }: GameOptions,
): Game => {
  const events = createEventBus<GameEvents>()
  const engine = createEngine(canvas, level.camera)
  const rail = createRail(level.rail.points)
  // Every file loader below gets this manager, all in this tick, so `loaded` waits for each of them.
  const loadingManager = createAssetLoadingManager(() => events.emit('loaded', undefined))
  const world = createWorld(engine.scene, level, rail, getSpawnPointSpacing(level.targetTypes), {
    loadingManager,
    renderer: engine.renderer,
    camera: engine.camera,
  })
  const roundTimeLimit = getRoundTimeLimit(level.timeLimit, isTouchPrimary)
  const impactMarks = createImpactMarks(engine.scene, roundTimeLimit, level.weapon.fireRate, loadingManager)
  const pool = createTargetPool(getTargetPoolEntries(level), impactMarks.createLayer, loadingManager)
  const spawner = createTargetSpawner(pool, {
    targetTypes: level.targetTypes,
    sizeVariation: level.targetSizeVariation,
    random: Math.random,
  })
  const railCamera = createRailCamera(engine.camera, rail, level.travel)
  const round = createRound({
    level,
    world,
    railCamera,
    spawner,
    random: Math.random,
    onSectionCleared: () => events.emit('sectionCleared', undefined),
  })
  const shooter = createShooter(engine.camera)
  const scoring = createScoring()
  // The audio manager outlives this Game: it serves every Round of the session.
  const sounds = createGameSounds(getSessionAudioManager())
  const machineGun = createMachineGun(level.weapon, {
    onDryFire: () => sounds.playDryFire(),
    onReloadStart: (reloadSeconds) => {
      machineGunModel.playReload(reloadSeconds)
      sounds.playReload()
    },
    onMagazineChange: () => emitState(),
  })
  const machineGunModel = createMachineGunModel(engine.camera, engine.renderer, loadingManager)
  const tracers = createTracers(engine.scene, impactMarks.placePreparedMark)
  const scratchMuzzlePoint = new Vector3()

  const timer = createTimer(roundTimeLimit)
  const shotOutcomes = createShotOutcomes({
    targetTypes: level.targetTypes,
    events,
    scoring,
    spawner,
    timer,
    sounds,
  })
  let displayedSeconds = Math.ceil(timer.getTimeLeft())
  let isDebugPaused = false

  // R, right-click or the HUD button.
  const requestReload = () => {
    if (playControl.getStatus() === 'running' && !isDebugPaused) machineGun.requestReload()
  }

  const input = createPointerInput(canvas, {
    onAim: (x, y) => events.emit('aim', { x, y }),
    onTriggerPull: (pointerType) => {
      // A press while the Round waits starts or resumes it, without firing.
      if (!playControl.handlePlayPress(pointerType) && !isDebugPaused) machineGun.pullTrigger()
    },
    onTriggerRelease: machineGun.releaseTrigger,
    onReloadPress: requestReload,
  })

  const keyboard = createKeyboardInput({ onReloadPress: requestReload })

  const playControl = createPlayControl({
    camera: engine.camera,
    canvas,
    input,
    onChange: () => {
      if (playControl.getStatus() !== 'running') machineGun.releaseTrigger()
      emitState()
    },
    onLookTurn: railCamera.limitPlayerTurn,
  })
  events.on('loaded', playControl.markLoaded) // 'loading', ignoring presses, until then (ADR 0002)

  const getState = (): GameState => ({
    status: playControl.getStatus(),
    timeLeft: timer.getTimeLeft(),
    isAimCentered: input.isAimCentered(),
    isDebugPaused,
    magazine: machineGun.getMagazineSnapshot(),
    ...scoring.getSnapshot(),
  })

  const emitState = () => {
    const state = getState()
    // Round start and end sound as the status reaches them.
    sounds.followStatus(state.status)
    events.emit('state', state)
  }

  /** The Shot's ray at the current aim: it ends on the first wall, floor or Target in its path. */
  const castShotAtAim = () =>
    shooter.castShotRay(input.aimNdc.x, input.aimNdc.y, [engine.ground, ...world.wallMeshes, ...pool.getActiveMeshes()])

  /** Resolves one Shot at the current aim: a Hit or a Miss, never neither. */
  const fireShot = () => {
    machineGunModel.playShot()
    sounds.playShot()
    const shotRay = castShotAtAim()
    const target = shotRay.hitObject ? pool.findTargetByMesh(shotRay.hitObject) : undefined
    const preparedMark = impactMarks.prepareMark(shotRay, target)
    tracers.fire(machineGunModel.getMuzzleWorldPosition(scratchMuzzlePoint), shotRay.endPoint, preparedMark)
    const outcome = target ? round.registerShot(target.sectionTargetIndex) : null
    if (target && outcome) shotOutcomes.resolveShotOnTarget(target, outcome)
    else shotOutcomes.registerMiss()
    emitState()
  }

  const finishRound = () => {
    playControl.end()
    loop.stop()
    const results = createGameResults(scoring.getSnapshot(), level.id, difficultyId, timer.getTimeLeft())
    emitState()
    events.emit('end', results)
  }

  const update = (stepSeconds: number) => {
    // Before the check: the #debug scrub moves the camera while the Round is paused.
    world.update(stepSeconds)
    if (playControl.getStatus() !== 'running' || isDebugPaused) return
    timer.tick(stepSeconds)
    // The Machine gun only fires at a Section, never while the camera travels.
    if (machineGun.update(stepSeconds, round.isInSection())) fireShot()
    tracers.update(stepSeconds)
    // Lowers the gun for a glide and raises it to arrive ready.
    machineGunModel.followTravel(railCamera.getTravelSecondsLeft())
    machineGunModel.update(stepSeconds)
    round.update(stepSeconds)
    spawner.update(stepSeconds)
    if (round.isFinished() || timer.isUp()) {
      finishRound()
      return
    }
    // HUD only shows whole seconds; avoid emitting state every step.
    const seconds = Math.ceil(timer.getTimeLeft())
    if (seconds !== displayedSeconds) {
      displayedSeconds = seconds
      emitState()
    }
  }

  // Fits how many ceiling panels are lit to this device's GPU.
  const adaptiveLights = createAdaptiveLights({
    renderer: engine.renderer,
    hallwayLights: world.hallwayLights,
    isTouchPrimary,
    isRoundRunning: () => playControl.getStatus() === 'running' && !isDebugPaused,
    render: engine.render,
  })
  const loop = createGameLoop({ update, render: adaptiveLights.render })

  const debug = createGameDebugAccess({
    canvas,
    engine,
    level,
    rail,
    railCamera,
    world,
    machineGunModel,
    placeCameraAtSection: round.placeCameraAtSection,
    setPaused: (isPaused) => {
      isDebugPaused = isPaused
      playControl.setDebugPaused(isPaused)
      if (isPaused) machineGun.releaseTrigger()
      emitState()
    },
  })

  // The touch Fire button (ADR 0009). Shown only while the Round runs, so it never starts one.
  const pullTrigger = () => {
    if (playControl.getStatus() === 'running' && !isDebugPaused) machineGun.pullTrigger()
  }

  const dispose = () => {
    loop.dispose()
    adaptiveLights.dispose()
    playControl.dispose()
    input.dispose()
    keyboard.dispose()
    machineGunModel.dispose()
    tracers.dispose()
    pool.dispose()
    impactMarks.dispose()
    world.dispose()
    engine.dispose()
    events.clear()
  }

  // Renders the rail start behind the "loading", then "ready", prompt; `update` holds the Round until the first press.
  loop.start()

  return {
    events,
    getState,
    requestReload,
    pullTrigger,
    releaseTrigger: machineGun.releaseTrigger,
    pause: playControl.pause,
    dispose,
    debug,
  }
}
