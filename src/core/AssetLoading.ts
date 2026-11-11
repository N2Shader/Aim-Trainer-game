// One three.js LoadingManager per Game: every loader of the Round's files (the Hallway model,
// the Machine gun and its muzzle flash, Impact marks, Target art) is given it, so the Game knows when they
// have all arrived, failed ones included. Every load starts while the Game is created, in
// the same tick, so the manager's count is whole before the first file finishes.
// Sounds are fetched by the session's AudioManager and aren't counted: they may land later.

import { LoadingManager } from 'three'

/** `onLoaded` runs once, when every file given to the manager has loaded or failed. */
export const createAssetLoadingManager = (onLoaded: () => void): LoadingManager => {
  let isLoaded = false
  return new LoadingManager(() => {
    if (isLoaded) return
    isLoaded = true
    onLoaded()
  })
}
