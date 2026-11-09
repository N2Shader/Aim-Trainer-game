// The game's sound list: every effect the Round plays, plus the music loop. An effect
// with no file (`url: null`) is wired but silent until its file lands in
// `src/assets/audio/`: then import its URL here (and credit it in CREDITS.txt).
// Imported with `?url`, so the files load with the game chunk, never the menus.

import LmgFireSoundUrl from '../assets/audio/lmg_fire01.mp3?url'
import GunReloadSoundUrl from '../assets/audio/gun_reload01.mp3?url'
import TargetHitSoundUrl from '../assets/audio/target_hit01.mp3?url'
import DryFireSoundUrl from '../assets/audio/dry_fire01.mp3?url'

export type SoundEffectId =
  | 'shot'
  | 'hit'
  | 'clear'
  | 'noShoot'
  | 'dryFire'
  | 'reload'
  | 'roundStart'
  | 'roundEnd'

/** A random range, picked again on every play. */
export interface PlayRange {
  min: number
  max: number
}

export interface SoundEffectSpec {
  url: string | null
  /** Loudness on the effects bus, 0..1. */
  volume: number
  /**
   * How many plays can sound at once. A new play over the cap fades out the oldest,
   * so sustained automatic fire never stacks voices. 1 means each play cuts the last.
   */
  maxVoices: number
  /** Each play scales its loudness by a random value in this range. */
  gainVariation?: PlayRange
  /** Each play's pitch and speed, so repeats don't sound like one sample on a loop. */
  playbackRateVariation?: PlayRange
}

// Lands at the fire rate under automatic fire: the ~0.3 s clip overlaps itself, 3 voices at most.
const TargetHitSound: SoundEffectSpec = {
  url: TargetHitSoundUrl,
  volume: 1,
  maxVoices: 3,
  gainVariation: { min: 0.85, max: 1 },
  playbackRateVariation: { min: 0.95, max: 1.05 },
}

export const SoundEffects: Record<SoundEffectId, SoundEffectSpec> = {
  // The clip outlasts the gap between Shots at the fire rate, so each Shot cuts the last (ADR 0004).
  shot: {
    url: LmgFireSoundUrl,
    volume: 0.1,
    maxVoices: 1,
    gainVariation: { min: 0.9, max: 1 },
    playbackRateVariation: { min: 0.96, max: 1.04 },
  },
  hit: TargetHitSound,
  // No sound of its own: the clearing Hit sounds like any other Hit.
  clear: TargetHitSound,
  noShoot: { url: null, volume: 0.6, maxVoices: 1 },
  // One per trigger pull, never at the fire rate.
  dryFire: { url: DryFireSoundUrl, volume: 0.8, maxVoices: 1 },
  // The Magazine runs one Reload at a time; the clip (~1.6 s) is shorter than a Reload.
  reload: { url: GunReloadSoundUrl, volume: 0.5, maxVoices: 1 },
  roundStart: { url: null, volume: 0.6, maxVoices: 1 },
  roundEnd: { url: null, volume: 0.6, maxVoices: 1 },
}

export interface MusicSpec {
  url: string | null
  /** Loudness on the music bus, 0..1. */
  volume: number
}

/** One loop for the whole session (spec: Audio). */
export const MusicLoop: MusicSpec = { url: null, volume: 0.4 }
