// The Machine gun model folder of the #debug panel: sliders for its
// camera-local position, rotation (degrees) and scale, a Reset, and a Copy
// button with the values to hard-code once they look right. Also the ambient
// light folder (intensity, colour) that lights the model.

import type { Pane } from 'tweakpane'
import { DefaultMachineGunModelTransform } from '../core/MachineGunModel'
import type { GameDebugAccess } from '../core/types'
import { addCopyButton } from './CopyButton'
import { formatJsonProperty } from './CopyJson'

const PositionRange = { min: -2, max: 2, step: 0.001 }
const RotationRange = { min: -180, max: 180, step: 0.5 }
const ScaleRange = { min: 0.01, max: 5, step: 0.01 }
const Axes = ['x', 'y', 'z'] as const

export const addMachineGunFolder = (pane: Pane, { machineGunModel }: GameDebugAccess) => {
  const { transform, applyTransform } = machineGunModel
  const folder = pane.addFolder({ title: 'Machine gun model', expanded: false })

  Axes.forEach((axis) => folder.addBinding(transform.position, axis, { label: `position ${axis}`, ...PositionRange }))
  Axes.forEach((axis) => folder.addBinding(transform.rotation, axis, { label: `rotation ${axis} (°)`, ...RotationRange }))
  folder.addBinding(transform, 'scale', ScaleRange)
  folder.on('change', applyTransform)

  folder.addButton({ title: 'Reset' }).on('click', () => {
    Object.assign(transform.position, DefaultMachineGunModelTransform.position)
    Object.assign(transform.rotation, DefaultMachineGunModelTransform.rotation)
    transform.scale = DefaultMachineGunModelTransform.scale
    applyTransform()
    folder.refresh()
  })
  addCopyButton(folder, 'Copy model transform', () => formatJsonProperty('machineGunModel', transform))
}

/** The ambient light that lights the Machine gun model (the rest of the scene is unlit). */
export const addAmbientLightFolder = (pane: Pane, { ambientLight }: GameDebugAccess) => {
  const folder = pane.addFolder({ title: 'Ambient light (gun model)', expanded: false })
  // Tweakpane edits a CSS colour string; the light's Color is set from it.
  const colorParams = { color: `#${ambientLight.color.getHexString()}` }
  folder.addBinding(ambientLight, 'intensity', { min: 0, max: 10, step: 0.05 })
  folder.addBinding(colorParams, 'color').on('change', ({ value }) => ambientLight.color.set(value))
}
