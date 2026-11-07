// The Machine gun's Shot sound, on plain Web Audio. Under automatic fire the clip outlasts
// the gap between Shots, so each Shot quickly fades the one before it: one sound at a time,
// no stacking (ADR 0004). The decoded buffer and the voices are reused; only the source node
// is new per Shot, because Web Audio's source nodes can start just once.

import LmgFireSoundUrl from '../assets/audio/lmg_fire01.mp3?url'

const ShotVolume = 0.15
/** Each Shot varies a little in loudness and pitch, so automatic fire doesn't sound like one sample on repeat. */
const MinShotGain = 0.9
const MaxShotGain = 1
const MinShotPlaybackRate = 0.96
const MaxShotPlaybackRate = 1.04
const VoiceFadeTimeConstantSeconds = 0.003
/** About five time constants: the faded voice is silent by then, so stopping it can't click. */
const VoiceFadeSeconds = VoiceFadeTimeConstantSeconds * 5
const VoiceCount = 2
/** The Dry fire's empty click: a short synthesized tick, a placeholder until the audio ticket (11). */
const DryFireVolume = 0.08
const DryFireFrequency = 1400
const DryFireSeconds = 0.03
/** An exponential fade can't reach 0; this is silent enough. */
const SilentGain = 0.001
/** The events that let a page start audio, on desktop and touch browsers. */
const AudioUnlockEvents = ['pointerdown', 'pointerup', 'touchend', 'keydown']

interface ShotVoice {
  gainNode: GainNode
  source: AudioBufferSourceNode | null
}

export interface MachineGunSound {
  playShot: () => void
  playDryFire: () => void
  dispose: () => void
}

const getRandomInRange = (min: number, max: number) => min + Math.random() * (max - min)

export const createMachineGunSound = (): MachineGunSound => {
  const audioContext = new AudioContext()
  const voices: ShotVoice[] = Array.from({ length: VoiceCount }, () => {
    const gainNode = audioContext.createGain()
    gainNode.connect(audioContext.destination)
    return { gainNode, source: null }
  })
  let shotBuffer: AudioBuffer | null = null
  let currentVoiceIndex = 0

  const loadShotBuffer = async () => {
    const response = await fetch(LmgFireSoundUrl)
    shotBuffer = await audioContext.decodeAudioData(await response.arrayBuffer())
  }

  // Browsers keep a page's audio suspended until the player's first press.
  const unlockAudio = () => {
    if (audioContext.state === 'suspended') void audioContext.resume()
  }

  const fadeOutVoice = ({ gainNode, source }: ShotVoice, now: number) => {
    gainNode.gain.setTargetAtTime(0, now, VoiceFadeTimeConstantSeconds)
    source?.stop(now + VoiceFadeSeconds)
  }

  const startVoice = (voice: ShotVoice, buffer: AudioBuffer, now: number) => {
    voice.gainNode.gain.cancelScheduledValues(now)
    voice.gainNode.gain.setValueAtTime(ShotVolume * getRandomInRange(MinShotGain, MaxShotGain), now)
    voice.source = audioContext.createBufferSource()
    voice.source.buffer = buffer
    voice.source.playbackRate.value = getRandomInRange(MinShotPlaybackRate, MaxShotPlaybackRate)
    voice.source.connect(voice.gainNode)
    voice.source.start(now)
  }

  const playShot = () => {
    const currentVoice = voices[currentVoiceIndex]
    currentVoiceIndex = (currentVoiceIndex + 1) % VoiceCount
    const nextVoice = voices[currentVoiceIndex]
    if (!shotBuffer || !currentVoice || !nextVoice || audioContext.state !== 'running') return
    const now = audioContext.currentTime
    fadeOutVoice(currentVoice, now)
    startVoice(nextVoice, shotBuffer, now)
  }

  const playDryFire = () => {
    if (audioContext.state !== 'running') return
    const now = audioContext.currentTime
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    oscillator.type = 'square'
    oscillator.frequency.value = DryFireFrequency
    gainNode.gain.setValueAtTime(DryFireVolume, now)
    gainNode.gain.exponentialRampToValueAtTime(SilentGain, now + DryFireSeconds)
    oscillator.connect(gainNode).connect(audioContext.destination)
    oscillator.start(now)
    oscillator.stop(now + DryFireSeconds)
  }

  const dispose = () => {
    AudioUnlockEvents.forEach((eventName) => window.removeEventListener(eventName, unlockAudio))
    void audioContext.close()
  }

  AudioUnlockEvents.forEach((eventName) => window.addEventListener(eventName, unlockAudio))
  loadShotBuffer().catch((error) => console.error('Machine gun fire sound failed to load', error))

  return { playShot, playDryFire, dispose }
}
