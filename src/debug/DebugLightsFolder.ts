// The lights folders of the #debug panel: the ambient light (intensity, colour), and the Hallway's
// ceiling rect lights (one intensity and colour for all, how many panels near the camera are lit)
// with a button that bakes the bounce light again, since the bake only captures the lights as they
// were when it ran.

import type { Pane } from 'tweakpane'
import type { GameDebugAccess } from '../core/types'

/** The small ambient fill for every lit material. */
export const addAmbientLightFolder = (pane: Pane, { ambientLight }: GameDebugAccess) => {
  const folder = pane.addFolder({ title: 'Ambient light', expanded: false })
  // Tweakpane edits a CSS colour string; the light's Color is set from it.
  const colorParams = { color: `#${ambientLight.color.getHexString()}` }
  folder.addBinding(ambientLight, 'intensity', { min: 0, max: 10, step: 0.05 })
  folder.addBinding(colorParams, 'color').on('change', ({ value }) => ambientLight.color.set(value))
}

export const addHallwayLightsFolder = (pane: Pane, { hallwayLights, rebakeBounceLight }: GameDebugAccess) => {
  const folder = pane.addFolder({ title: 'Hallway lights', expanded: false })
  const { settings, applyLightSettings } = hallwayLights
  const colorParams = { color: `#${settings.color.getHexString()}` }
  folder.addBinding(settings, 'intensity', { label: 'intensity (nits)', min: 0, max: 200, step: 0.5 }).on('change', applyLightSettings)
  // Each change recompiles every lit material once (a short hitch); the lights follow on the next step.
  folder.addBinding(settings, 'litPanelCount', { label: 'lit panels', min: 1, max: 20, step: 1 })
  folder.addBinding(colorParams, 'color').on('change', ({ value }) => {
    settings.color.set(value)
    applyLightSettings()
  })
  folder.addButton({ title: 'Re-bake bounce light' }).on('click', rebakeBounceLight)
}
