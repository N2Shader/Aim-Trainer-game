// The #debug tweakpane panel. One folder per part of the Level JSON, each with
// a Copy button that copies that part as a JSON property, ready to paste into
// src/levels/<level>.json. Edits apply live to the loaded Level.

import { Pane } from 'tweakpane'
import { EasingNames } from '../core/Easing'
import type { GameDebugAccess } from '../core/types'
import type { LookAtConfig, SectionConfig } from '../levels/types'
import { exportBlockoutGlb } from './BlockoutExport'
import { addCopyButton } from './CopyButton'
import { formatJsonProperty, formatJsonValue } from './CopyJson'
import type { DebugCamera, DebugViewMode } from './DebugCamera'
import { addHallwayEndsFolder } from './DebugHallwayEndsFolder'
import { addAmbientLightFolder, addHallwayLightsFolder } from './DebugLightsFolder'
import { addMachineGunFolder } from './DebugMachineGunFolder'
import { addLookBindings, addSectionsFolder, toLookAtJson } from './DebugSectionsFolder'
import { addTargetsFolder } from './DebugTargetsFolder'
import type { RailBlockout } from './RailBlockout'
import type { RailHelper } from './RailHelper'
import type { TargetGallery } from './TargetGallery'

const ViewModeOptions: Readonly<Record<string, DebugViewMode>> = {
  Play: 'play',
  'Scrub (wheel: move, drag: turn)': 'scrub',
  Orbit: 'orbit',
  'Targets (as Scrub, all Target types ahead)': 'targets',
}
const EasingOptions = Object.fromEntries(EasingNames.map((name) => [name, name]))
const PointStep = 0.1

export interface DebugPanelParts {
  access: GameDebugAccess
  debugCamera: DebugCamera
  railHelper: RailHelper
  railBlockout: RailBlockout
  targetGallery: TargetGallery
  /** Re-places the world and redraws the rail after an edit. */
  applyWorldEdits: () => void
}

/** A Section at the Scrub view, to paste into `sections` in rail order. Its Targets and walls are placeholders to edit. */
const createSectionTemplate = (at: number, look: Readonly<LookAtConfig>): SectionConfig => ({
  at,
  appear: 'stagger',
  targets: { standard: 3 },
  lookAt: toLookAtJson(look),
  walls: [
    { x: -3.1, distance: 7, width: 3, height: 1.2 },
    { x: 3.1, distance: 7, width: 3, height: 1.2 },
    { x: 0, distance: 11, width: 4.5, height: 2.6 },
  ],
})

const addViewFolder = (pane: Pane, { debugCamera, railHelper }: DebugPanelParts) => {
  const folder = pane.addFolder({ title: 'View' })
  const viewParams = { showRail: true }
  folder
    .addBinding(debugCamera.params, 'mode', { options: ViewModeOptions })
    .on('change', ({ value }) => debugCamera.setMode(value))
  folder
    .addBinding(debugCamera.params, 'progress', { label: 'rail progress', min: 0, max: 1, step: 0.001 })
    .on('change', ({ value }) => debugCamera.setScrubProgress(value))
  addLookBindings(folder, debugCamera.params.look, () => debugCamera.setScrubLook(debugCamera.params.look))
  folder.addBinding(viewParams, 'showRail', { label: 'show rail' }).on('change', ({ value }) => railHelper.setVisible(value))
  addCopyButton(folder, 'Copy "at" of this position', () => formatJsonProperty('at', debugCamera.params.progress))
  addCopyButton(folder, 'Copy "lookAt" of this view', () => formatJsonProperty('lookAt', toLookAtJson(debugCamera.params.look)))
  addCopyButton(folder, 'Copy new Section here', () =>
    formatJsonValue(createSectionTemplate(debugCamera.params.progress, debugCamera.params.look)),
  )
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

/** "2, 6" as typed in the panel, to the Level's split points; anything that isn't a number is dropped. */
const parseSplitPoints = (text: string) =>
  text
    .split(',')
    .map((label) => Number.parseInt(label.trim(), 10))
    .filter((point) => Number.isInteger(point))

const addBlockoutFolder = (pane: Pane, { access, railBlockout, applyWorldEdits }: DebugPanelParts) => {
  const { hallway } = access.level
  const folder = pane.addFolder({ title: 'Hallway (walls, boxes for Blender)', expanded: false })
  const viewParams = { showBlockout: false, splitPoints: hallway.splitPoints.join(', ') }
  folder
    .addBinding(viewParams, 'showBlockout', { label: 'show boxes' })
    .on('change', ({ value }) => railBlockout.setVisible(value))
  folder
    .addBinding(viewParams, 'splitPoints', { label: 'split at points (P#)' })
    .on('change', ({ value }) => {
      hallway.splitPoints = parseSplitPoints(value)
    })
  folder.addBinding(hallway, 'width', { label: 'width (m)', min: 1, max: 60, step: 0.5 })
  folder.addBinding(hallway, 'height', { label: 'height (m)', min: 1, max: 30, step: 0.5 })
  folder.addBinding(hallway, 'overlap', { label: 'overlap (m)', min: 0, max: 40, step: 0.5 })
  folder.addBinding(hallway, 'startPadding', { label: 'start padding (m)', min: 0, max: 30, step: 0.5 })
  folder.addBinding(hallway, 'endPadding', { label: 'end padding (m)', min: 0, max: 30, step: 0.5 })
  // Edits rebuild the game's walls as well as the boxes.
  folder.on('change', applyWorldEdits)
  addCopyButton(folder, 'Copy hallway', () => formatJsonProperty('hallway', hallway))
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
  addTargetsFolder(pane, parts.debugCamera, parts.targetGallery)
  addTravelFolder(pane, parts)
  addRailFolder(pane, parts)
  addSectionsFolder(pane, parts)
  addBlockoutFolder(pane, parts)
  addMachineGunFolder(pane, parts.access)
  addAmbientLightFolder(pane, parts.access)
  addHallwayLightsFolder(pane, parts.access)
  addHallwayEndsFolder(pane, parts.access)
  return pane
}
