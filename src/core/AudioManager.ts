// The session's Web Audio manager (no dependency): one AudioContext for every Round,
// created with the first Game and never disposed, so sounds decode once and the music
// loop keeps going over Results and Retry. Effects and music have their own gain, under
// a master gain (mute) and a limiter, so stacked effects can't clip.
// Audio runs only once the player has pressed (browsers keep it suspended until then),
// and suspends while the tab is hidden or an ad plays.

import { createEffectVoices } from './EffectVoices'
import type { EffectVoices } from './EffectVoices'
import type { SoundOutput } from './GameSounds'
import { MusicLoop, SoundEffects } from './SoundEffects'
import type { SoundEffectId } from './SoundEffects'

/** The events that let a page start audio, on desktop and touch browsers. */
const AudioUnlockEvents = ['pointerdown', 'pointerup', 'touchend', 'keydown']
/** A limiter on the master bus: only peaks near full scale are pressed down. */
const LimiterThresholdDb = -3
const LimiterRatio = 20
const LimiterAttackSeconds = 0.003
const LimiterReleaseSeconds = 0.1
/** A volume or mute change glides to its new gain this fast (time constant), so a slider drag never clicks. */
const GainChangeSeconds = 0.02

export interface AudioManager extends SoundOutput {
  /** True for the length of a Poki ad break (linked in useGame). */
  setAdPlaying: (isPlaying: boolean) => void
  /** 0..1, the Options menu's music volume (linked once per session in useGame). */
  setMusicVolume: (volume: number) => void
  /** 0..1, the Options menu's effects volume. */
  setEffectsVolume: (volume: number) => void
  setMuted: (isMuted: boolean) => void
}

const clampVolume = (volume: number) => Math.min(1, Math.max(0, volume))

const createLimiter = (audioContext: AudioContext) => {
  const limiter = audioContext.createDynamicsCompressor()
  limiter.threshold.value = LimiterThresholdDb
  limiter.knee.value = 0
  limiter.ratio.value = LimiterRatio
  limiter.attack.value = LimiterAttackSeconds
  limiter.release.value = LimiterReleaseSeconds
  limiter.connect(audioContext.destination)
  return limiter
}

const createGainNode = (audioContext: AudioContext, output: AudioNode, gain: number) => {
  const gainNode = audioContext.createGain()
  gainNode.gain.value = gain
  gainNode.connect(output)
  return gainNode
}

const createAudioManager = (): AudioManager => {
  const audioContext = new AudioContext()
  const masterGain = createGainNode(audioContext, createLimiter(audioContext), 1)
  const musicGain = createGainNode(audioContext, masterGain, MusicLoop.volume)
  const effectsGain = createGainNode(audioContext, masterGain, 1)
  const effectBuffers = new Map<SoundEffectId, AudioBuffer>()
  const effectVoices = new Map<SoundEffectId, EffectVoices>()
  let musicBuffer: AudioBuffer | null = null
  let musicSource: AudioBufferSourceNode | null = null
  let isMusicWanted = false
  let isUnlocked = false
  let isAdPlaying = false

  const isAudioWanted = () => isUnlocked && !document.hidden && !isAdPlaying

  const applyRunState = () => {
    const shouldRun = isAudioWanted()
    if (shouldRun && audioContext.state !== 'running') void audioContext.resume()
    else if (!shouldRun && audioContext.state === 'running') void audioContext.suspend()
  }

  const unlockAudio = () => {
    isUnlocked = true
    applyRunState()
  }

  const loadBufferByUrl = async (url: string) => {
    const response = await fetch(url)
    return audioContext.decodeAudioData(await response.arrayBuffer())
  }

  const loadEffect = (effectId: SoundEffectId, url: string) =>
    loadBufferByUrl(url)
      .then((buffer) => {
        effectBuffers.set(effectId, buffer)
      })
      .catch((error) => console.error(`Sound effect "${effectId}" failed to load`, error))

  const playEffect = (effectId: SoundEffectId) => {
    const buffer = effectBuffers.get(effectId)
    // Checks the wanted state, not the context's: right after the first press, resume() is
    // still pending, and a sound started then plays as soon as it lands. While hidden or in
    // an ad, sounds are dropped rather than queued for a burst on return.
    if (!buffer || !isAudioWanted()) return
    effectVoices.get(effectId)?.playBuffer(buffer)
  }

  const startMusicLoop = () => {
    if (!isMusicWanted || !musicBuffer || musicSource) return
    musicSource = audioContext.createBufferSource()
    musicSource.buffer = musicBuffer
    musicSource.loop = true
    musicSource.connect(musicGain)
    musicSource.start()
  }

  const startMusic = () => {
    isMusicWanted = true
    startMusicLoop()
  }

  // The music may finish loading after the Round has started it.
  const loadMusic = (url: string) =>
    loadBufferByUrl(url)
      .then((buffer) => {
        musicBuffer = buffer
        startMusicLoop()
      })
      .catch((error) => console.error('Music loop failed to load', error))

  // Glides on a running context. While suspended (before the first press), the clock is stopped:
  // a glide would only start on resume, so the first sounds would play at the old gain. Set it at once instead.
  const changeGainWithoutClick = (gainNode: GainNode, gain: number) => {
    if (audioContext.state !== 'running') {
      gainNode.gain.cancelScheduledValues(0)
      gainNode.gain.value = gain
      return
    }
    gainNode.gain.setTargetAtTime(gain, audioContext.currentTime, GainChangeSeconds)
  }

  const setAdPlaying = (isPlaying: boolean) => {
    isAdPlaying = isPlaying
    applyRunState()
  }

  ;(Object.keys(SoundEffects) as SoundEffectId[]).forEach((effectId) => {
    const spec = SoundEffects[effectId]
    effectVoices.set(effectId, createEffectVoices(audioContext, effectsGain, spec))
    if (spec.url) void loadEffect(effectId, spec.url)
  })
  if (MusicLoop.url) void loadMusic(MusicLoop.url)
  // Capture phase: the unlock runs before the canvas handles the same press, which may
  // start the Round and its Round start sound.
  AudioUnlockEvents.forEach((eventName) => window.addEventListener(eventName, unlockAudio, { capture: true }))
  document.addEventListener('visibilitychange', applyRunState)

  return {
    playEffect,
    startMusic,
    setAdPlaying,
    setMusicVolume: (volume) => changeGainWithoutClick(musicGain, clampVolume(volume) * MusicLoop.volume),
    setEffectsVolume: (volume) => changeGainWithoutClick(effectsGain, clampVolume(volume)),
    setMuted: (isMuted) => changeGainWithoutClick(masterGain, isMuted ? 0 : 1),
  }
}

let sessionAudioManager: AudioManager | null = null

/** The one audio manager of the session, created on first use. */
export const getSessionAudioManager = (): AudioManager => {
  sessionAudioManager ??= createAudioManager()
  return sessionAudioManager
}
