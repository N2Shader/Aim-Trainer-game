---
status: done
blocked-by: [05, 07]
---
# Audio: effects and music

## Done when
- A small Web Audio manager in `core/` (no dependency) has separate music and effects gain, unlocks on the first tap, and suspends when the tab is hidden or an ad plays.
- Placeholder sounds play for Machine gun fire, Hit, Clear, Miss, No-shoot, Dry fire, Reload, and Round start and end, plus one music loop.
- Sustained automatic fire sounds clean: no stacking or clipping, and no per-Shot allocations (reuse buffers, cap voices).
- Audio files load with the game chunk, and the total stays around 1 MB.

## Comments

**2026-11-09:** Built the session Web Audio manager and wired every effect; no placeholder sounds (the user provides the files).
- Changed scope (user): effects without a file are wired but silent (`url: null` in `SoundEffects.ts`); the synthesized Dry fire tick is gone. One manager per session, not per Round. Only the Game event → effect seam is tested (`GameSounds.test.ts`, 8 tests).
- Built: separate music and effects gain under a master gain (mute) and a limiter; unlock on the first press (capture phase); suspends while the tab is hidden; `setAdPlaying` ready for ticket 10; voice cap per effect (ring of gain nodes, oldest faded) so sustained fire never stacks; one music loop started on the first Round start and kept across Rounds. Audio today: ~83 KB.
- Files: `src/core/AudioManager.ts`, `EffectVoices.ts`, `SoundEffects.ts`, `GameSounds.ts`, `GameSounds.test.ts` (new); `Game.ts`, `ShotOutcomes.ts` (changed); `MachineGunSound.ts` (removed: its voice logic is now `EffectVoices`); `CLAUDE.md`, `CREDITS.txt`.
- Follow-ups:
  - Sound files still to come: Hit, Clear, Miss, No-shoot, Dry fire, Round start, Round end, and the music loop.
  - Ticket 10 calls `setAdPlaying` around commercial breaks.
  - Ticket 12 calls the volume and mute setters, and should ramp them to avoid clicks.
  - The Reload clip keeps playing for its ~1.6 s after Esc or the Round end.
- Later the same day (user): Clear reuses the Hit sound, and a Miss on a wall, the Hallway or the floor has no sound (removed from the sound list). Files now: Shot, Hit, Dry fire, Reload. Still to come: No-shoot, Round start, Round end, music loop.
