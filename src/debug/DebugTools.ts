// #debug tools, dev server only: a tweakpane panel with Copy buttons, the
// Camera rail drawn in the scene, blockout boxes along it with a .glb export
// for Blender, mouse-wheel scrubbing along the rail, an orbit camera and a Targets
// view with one Target of every type in front of the camera.
// useGame imports this file dynamically, only when
// `import.meta.env.DEV` is true and the URL hash is #debug. Builds replace
// DEV with false, so neither this folder nor tweakpane reaches the bundle.

import type { GameDebugAccess } from '../core/types'
import { createDebugCamera } from './DebugCamera'
import { createDebugPanel } from './DebugPanel'
import { createRailBlockout } from './RailBlockout'
import { createRailHelper } from './RailHelper'
import { createTargetGallery } from './TargetGallery'

/** Mounts the tools on a running game; returns their dispose. */
export const mountDebugTools = (access: GameDebugAccess): (() => void) => {
  let refreshPanel = () => {}
  const railHelper = createRailHelper(access)
  const railBlockout = createRailBlockout(access)
  const debugCamera = createDebugCamera(access, () => refreshPanel())
  const targetGallery = createTargetGallery(access, () => debugCamera.params.mode === 'targets')

  const applyWorldEdits = () => {
    access.refreshWorld()
    railHelper.refresh()
    railBlockout.refresh()
    debugCamera.refresh()
  }

  const pane = createDebugPanel({ access, debugCamera, railHelper, railBlockout, targetGallery, applyWorldEdits })
  refreshPanel = () => pane.refresh()
  debugCamera.setMode('scrub')

  return () => {
    pane.dispose()
    debugCamera.dispose()
    targetGallery.dispose()
    railHelper.dispose()
    railBlockout.dispose()
  }
}
