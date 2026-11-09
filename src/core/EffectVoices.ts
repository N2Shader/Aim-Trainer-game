// One effect's voices: a ring of pre-made gain nodes, one more than the effect's voice
// cap. Each play starts on the next node and fades the oldest one, so at most `maxVoices`
// sound at once and a cut voice fades instead of clicking. Only the source node is new
// per play, because Web Audio's source nodes can start just once.

import type { PlayRange, SoundEffectSpec } from './SoundEffects'

const VoiceFadeTimeConstantSeconds = 0.003
/** About five time constants: the faded voice is silent by then, so stopping it can't click. */
const VoiceFadeSeconds = VoiceFadeTimeConstantSeconds * 5

interface EffectVoice {
  gainNode: GainNode
  source: AudioBufferSourceNode | null
}

export interface EffectVoices {
  playBuffer: (buffer: AudioBuffer) => void
}

const pickInRange = (range: PlayRange | undefined) =>
  range ? range.min + Math.random() * (range.max - range.min) : 1

export const createEffectVoices = (
  audioContext: AudioContext,
  output: AudioNode,
  { volume, maxVoices, gainVariation, playbackRateVariation }: SoundEffectSpec,
): EffectVoices => {
  const voices: EffectVoice[] = Array.from({ length: maxVoices + 1 }, () => {
    const gainNode = audioContext.createGain()
    gainNode.connect(output)
    return { gainNode, source: null }
  })
  let nextVoiceIndex = 0

  const fadeOutVoice = (voice: EffectVoice, now: number) => {
    if (!voice.source) return
    voice.gainNode.gain.setTargetAtTime(0, now, VoiceFadeTimeConstantSeconds)
    voice.source.stop(now + VoiceFadeSeconds)
    voice.source = null
  }

  const startVoice = (voice: EffectVoice, buffer: AudioBuffer, now: number) => {
    voice.gainNode.gain.cancelScheduledValues(now)
    voice.gainNode.gain.setValueAtTime(volume * pickInRange(gainVariation), now)
    voice.source = audioContext.createBufferSource()
    voice.source.buffer = buffer
    voice.source.playbackRate.value = pickInRange(playbackRateVariation)
    voice.source.connect(voice.gainNode)
    voice.source.start(now)
  }

  const playBuffer = (buffer: AudioBuffer) => {
    const voice = voices[nextVoiceIndex]
    nextVoiceIndex = (nextVoiceIndex + 1) % voices.length
    // After this play, the next node in the ring holds the oldest voice still sounding.
    const oldestVoice = voices[nextVoiceIndex]
    if (!voice || !oldestVoice) return
    const now = audioContext.currentTime
    fadeOutVoice(oldestVoice, now)
    startVoice(voice, buffer, now)
  }

  return { playBuffer }
}
