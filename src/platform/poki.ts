// The game's only access to the Poki SDK. `index.html` loads Poki's script in <head>,
// before the game's module runs, so `window.PokiSDK` is set by now unless the script was
// blocked or failed: then every call is a no-op and the game plays without it.
// The rules on top of the SDK (no event twice in a row, none during an ad) are in PokiPlatform.

import { createPokiPlatform } from './PokiPlatform'
import type { PokiSdk } from './PokiPlatform'

declare global {
  interface Window {
    PokiSDK?: PokiSdk
  }
}

export const Poki = createPokiPlatform(window.PokiSDK)
