// The Hallway ends folder of the #debug panel: the fake corridors' shared look (brightness, how
// dark the door end and the corners get) to match the lit Hallway around them, each end's depth,
// and a Copy button for the Level JSON's `ends`. The look isn't in the JSON: once it's right,
// copy its values into DefaultHallwayEndLook (core/HallwayEndMaterial.ts).

import type { Pane } from 'tweakpane'
import type { GameDebugAccess } from '../core/types'
import { addCopyButton } from './CopyButton'
import { formatJsonProperty, formatJsonValue } from './CopyJson'

export const addHallwayEndsFolder = (pane: Pane, { hallwayEnds, level }: GameDebugAccess) => {
  const ends = level.hallway.ends ?? []
  if (ends.length === 0) return
  const folder = pane.addFolder({ title: 'Hallway ends', expanded: false })
  const { look, applyHallwayEndSettings } = hallwayEnds
  folder.addBinding(look, 'brightness', { min: 0, max: 3, step: 0.01 })
  folder.addBinding(look, 'farShade', { label: 'door end shade', min: 0, max: 1, step: 0.01 })
  folder.addBinding(look, 'cornerShade', { label: 'corner shade', min: 0, max: 1, step: 0.01 })
  ends.forEach((end, index) =>
    folder.addBinding(end, 'depth', { label: `end ${index + 1} depth (m)`, min: 1, max: 100, step: 0.1 }),
  )
  folder.on('change', applyHallwayEndSettings)
  addCopyButton(folder, 'Copy ends', () => formatJsonProperty('ends', ends))
  addCopyButton(folder, 'Copy look', () => formatJsonValue(look))
}
