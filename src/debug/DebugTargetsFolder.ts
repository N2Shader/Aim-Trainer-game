// The Targets folder: opens the Targets view (one Target of every type in front of the
// camera) and previews their damage steps and flashes.

import type { Pane } from 'tweakpane'
import type { DebugCamera } from './DebugCamera'
import type { TargetGallery } from './TargetGallery'

export const addTargetsFolder = (pane: Pane, debugCamera: DebugCamera, targetGallery: TargetGallery) => {
  const folder = pane.addFolder({ title: 'Targets (all types in front of the camera)' })
  const viewParams = { order: targetGallery.typeIds.join(' · '), damageStep: 0 }
  folder.addButton({ title: 'Show Targets view' }).on('click', () => debugCamera.setMode('targets'))
  folder.addBinding(viewParams, 'order', { label: 'left to right', readonly: true })
  if (targetGallery.maxDamageStep > 0) {
    folder
      .addBinding(viewParams, 'damageStep', { label: 'damage step', min: 0, max: targetGallery.maxDamageStep, step: 1 })
      .on('change', ({ value }) => targetGallery.setDamageStep(value))
  }
  folder.addButton({ title: 'Hit flash' }).on('click', () => targetGallery.showFlash('hit'))
  folder.addButton({ title: 'Clear flash' }).on('click', () => targetGallery.showFlash('clear'))
  folder.addButton({ title: 'No-shoot flash' }).on('click', () => targetGallery.showFlash('noShoot'))
}
