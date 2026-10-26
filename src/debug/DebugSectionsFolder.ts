// The #debug panel's Sections folder: each Section's stop (`at`) and look,
// editable live and settable from the Scrub view, plus a Copy for all of them.

import type { FolderApi, Pane } from 'tweakpane'
import { getSectionLook } from '../core/SectionLook'
import type { LookAtConfig, SectionConfig } from '../levels/types'
import { addCopyButton } from './CopyButton'
import { formatJsonProperty } from './CopyJson'
import { MaxLookPitch, MaxLookYaw } from './DebugCamera'
import type { DebugPanelParts } from './DebugPanel'

const LookStep = 0.5

/** A Section's look as JSON: null when it looks straight along the rail. */
export const toLookAtJson = ({ yaw, pitch }: Readonly<LookAtConfig>): LookAtConfig | null =>
  yaw === 0 && pitch === 0 ? null : { yaw, pitch }

export const addLookBindings = (folder: FolderApi, look: LookAtConfig, onChange: () => void) => {
  folder
    .addBinding(look, 'yaw', { label: 'look yaw (°)', min: -MaxLookYaw, max: MaxLookYaw, step: LookStep })
    .on('change', onChange)
  folder
    .addBinding(look, 'pitch', { label: 'look pitch (°)', min: -MaxLookPitch, max: MaxLookPitch, step: LookStep })
    .on('change', onChange)
}

const addSectionFolder = (
  parent: FolderApi,
  section: SectionConfig,
  index: number,
  { debugCamera, applyWorldEdits }: DebugPanelParts,
) => {
  const folder = parent.addFolder({ title: `Section ${index + 1}` })
  const look: LookAtConfig = { ...getSectionLook(section) }
  const writeLook = () => {
    section.lookAt = toLookAtJson(look)
    applyWorldEdits()
  }
  folder.addBinding(section, 'at', { min: 0, max: 1, step: 0.001 }).on('change', applyWorldEdits)
  addLookBindings(folder, look, writeLook)
  folder.addButton({ title: 'Set to the Scrub view' }).on('click', () => {
    section.at = debugCamera.params.progress
    Object.assign(look, debugCamera.params.look)
    folder.refresh()
    writeLook()
  })
}

export const addSectionsFolder = (pane: Pane, parts: DebugPanelParts) => {
  const { sections } = parts.access.level
  const folder = pane.addFolder({ title: 'Sections', expanded: false })
  sections.forEach((section, index) => addSectionFolder(folder, section, index, parts))
  addCopyButton(folder, 'Copy sections', () => formatJsonProperty('sections', sections))
}
