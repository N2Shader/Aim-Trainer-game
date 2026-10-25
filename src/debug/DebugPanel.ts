// The #debug tweakpane panel. One folder per part of the Level JSON, each with
// a Copy button that copies that part as a JSON property, ready to paste into
// src/levels/<level>.json. Edits apply live to the loaded Level.

import { Pane } from 'tweakpane'
import type { FolderApi } from 'tweakpane'
import { EasingNames } from '../core/Easing'
import type { GameDebugAccess } from '../core/types'
import { exportBlockoutGlb } from './BlockoutExport'
import { copyTextToClipboard, formatJsonProperty } from './CopyJson'
import type { DebugCamera, DebugViewMode } from './DebugCamera'
import type { RailBlockout } from './RailBlockout'
import type { RailHelper } from './RailHelper'

const ViewModeOptions: Readonly<Record<string, DebugViewMode>> = {
  Play: 'play',
  'Scrub (mouse wheel)': 'scrub',
  Orbit: 'orbit',
}
const EasingOptions = Object.fromEntries(EasingNames.map((name) => [name, name]))
const CopiedLabelSeconds = 1.2
const PointStep = 0.1

export interface DebugPanelParts {
  access: GameDebugAccess
  debugCamera: DebugCamera
  railHelper: RailHelper
  railBlockout: RailBlockout
  /** Re-places the world and redraws the rail after an edit. */
  applyWorldEdits: () => void
}

/** A button that copies `getText()` and says so on itself for a moment. */
const addCopyButton = (folder: FolderApi, title: string, getText: () => string) => {
  const button = folder.addButton({ title })
  button.on('click', () => {
    void copyTextToClipboard(getText()).then((isCopied) => {
      button.title = isCopied ? 'Copied ✓' : 'Clipboard blocked: see console'
      window.setTimeout(() => {
        button.title = title
      }, CopiedLabelSeconds * 1000)
    })
  })
}

const addViewFolder = (pane: Pane, { debugCamera, railHelper }: DebugPanelParts) => {
  const folder = pane.addFolder({ title: 'View' })
  const viewParams = { showRail: true }
  folder
    .addBinding(debugCamera.params, 'mode', { options: ViewModeOptions })
    .on('change', ({ value }) => debugCamera.setMode(value))
  folder
    .addBinding(debugCamera.params, 'progress', { label: 'rail progress', min: 0, max: 1, step: 0.001 })
    .on('change', ({ value }) => debugCamera.setScrubProgress(value))
  folder.addBinding(viewParams, 'showRail', { label: 'show rail' }).on('change', ({ value }) => railHelper.setVisible(value))
  addCopyButton(folder, 'Copy "at" of this position', () => formatJsonProperty('at', debugCamera.params.progress))
}

const addTravelFolder = (pane: Pane, { access, debugCamera }: DebugPanelParts) => {
  const { travel } = access.level
  const folder = pane.addFolder({ title: 'Travel (camera move to the next Section)' })
  folder.addBinding(travel, 'speed', { label: 'speed (m/s)', min: 0.5, max: 40, step: 0.5 })
  folder.addBinding(travel, 'easing', { options: EasingOptions })
  folder.addButton({ title: 'Preview next move' }).on('click', debugCamera.previewNextMove)
  addCopyButton(folder, 'Copy travel', () => formatJsonProperty('travel', travel))
}

const addRailFolder = (pane: Pane, { access, applyWorldEdits }: DebugPanelParts) => {
  const { level } = access
  const folder = pane.addFolder({ title: 'Rail', expanded: false })
  addCopyButton(folder, 'Copy rail points', () => formatJsonProperty('rail', level.rail))
  const pointsFolder = folder.addFolder({ title: `Points (${level.rail.points.length})`, expanded: false })
  const pointParams = level.rail.points.map(([x, y, z]) => ({ point: { x, y, z } }))
  const writeRailPoints = () => {
    level.rail.points = pointParams.map(({ point }) => [point.x, point.y, point.z])
    applyWorldEdits()
  }
  pointParams.forEach((params, index) => {
    pointsFolder
      .addBinding(params, 'point', { label: `P${index + 1}`, x: { step: PointStep }, y: { step: PointStep }, z: { step: PointStep } })
      .on('change', writeRailPoints)
  })
}

const addSectionsFolder = (pane: Pane, { access, applyWorldEdits }: DebugPanelParts) => {
  const { sections } = access.level
  const folder = pane.addFolder({ title: 'Sections', expanded: false })
  sections.forEach((section, index) => {
    folder
      .addBinding(section, 'at', { label: `Section ${index + 1} at`, min: 0, max: 1, step: 0.001 })
      .on('change', applyWorldEdits)
  })
  addCopyButton(folder, 'Copy sections', () => formatJsonProperty('sections', sections))
}

const addBlockoutFolder = (pane: Pane, { access, railBlockout }: DebugPanelParts) => {
  const { params } = railBlockout
  const folder = pane.addFolder({ title: 'Blockout (boxes for Blender)', expanded: false })
  const viewParams = { showBlockout: true }
  folder
    .addBinding(viewParams, 'showBlockout', { label: 'show boxes' })
    .on('change', ({ value }) => railBlockout.setVisible(value))
  folder.addBinding(params, 'boxCount', { label: 'boxes', min: 1, max: 60, step: 1 })
  folder.addBinding(params, 'width', { label: 'width (m)', min: 1, max: 60, step: 0.5 })
  folder.addBinding(params, 'height', { label: 'height (m)', min: 1, max: 30, step: 0.5 })
  folder.addBinding(params, 'overlap', { label: 'overlap (m)', min: 0, max: 10, step: 0.1 })
  folder.addBinding(params, 'startPadding', { label: 'start padding (m)', min: 0, max: 30, step: 0.5 })
  folder.addBinding(params, 'endPadding', { label: 'end padding (m)', min: 0, max: 30, step: 0.5 })
  folder.on('change', railBlockout.refresh)
  const exportButton = folder.addButton({ title: 'Export boxes (.glb)' })
  exportButton.on('click', () => {
    void exportBlockoutGlb(railBlockout.getBoxes(), access.level.id).catch((error: unknown) => {
      console.error('Blockout export failed', error)
    })
  })
}

export const createDebugPanel = (parts: DebugPanelParts): Pane => {
  const pane = new Pane({ title: `${parts.access.level.name} · debug` })
  addViewFolder(pane, parts)
  addTravelFolder(pane, parts)
  addRailFolder(pane, parts)
  addSectionsFolder(pane, parts)
  addBlockoutFolder(pane, parts)
  return pane
}
