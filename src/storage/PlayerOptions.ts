/** The Options menu's settings, kept in the save. */
export interface PlayerOptions {
  /** 0..1, on top of the music loop's own level. */
  musicVolume: number
  /** 0..1, on top of each effect's own level. */
  effectsVolume: number
  isMuted: boolean
}

export const createDefaultPlayerOptions = (): PlayerOptions => ({
  musicVolume: 1,
  effectsVolume: 1,
  isMuted: false,
})

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** A saved volume, kept within 0..1. */
const clampVolume = (volume: number) => Math.min(1, Math.max(0, volume))

const parseVolume = (raw: unknown, fallback: number) =>
  typeof raw === 'number' && Number.isFinite(raw) ? clampVolume(raw) : fallback

/** Validates parsed JSON from storage; saves from before the Options menu have none. */
export const parsePlayerOptions = (raw: unknown): PlayerOptions => {
  const defaults = createDefaultPlayerOptions()
  if (!isRecord(raw)) return defaults
  return {
    musicVolume: parseVolume(raw.musicVolume, defaults.musicVolume),
    effectsVolume: parseVolume(raw.effectsVolume, defaults.effectsVolume),
    isMuted: typeof raw.isMuted === 'boolean' ? raw.isMuted : defaults.isMuted,
  }
}
