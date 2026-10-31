// A Round's way along the Camera rail: glides from the rail start to the first
// Section, runs the current Section's rules, and
// once it is Cleared glides the camera to the next Section; after the last
// one, to the end of the rail, and the Round is finished (ADR 0005, ADR 0006).

import type { LevelConfig } from '../levels/types'
import type { RailCamera } from './RailCamera'
import { createSection } from './Section'
import type { Section, SectionTargetSpec, ShotOutcome } from './Section'
import { ForwardLook, getSectionLook } from './SectionLook'
import type { TargetSpawner } from './TargetSpawner'
import { createSectionTargetSpecs } from './TargetTypes'
import type { World } from './World'

type RoundPhase = 'section' | 'travel' | 'finished'

export interface RoundOptions {
  level: LevelConfig
  world: World
  railCamera: RailCamera
  spawner: TargetSpawner
  random: () => number
  onSectionCleared: () => void
}

export interface Round {
  update: (stepSeconds: number) => void
  /** Resolves a Shot on an up Target of the current Section; null if it isn't up. */
  registerShot: (sectionTargetIndex: number) => ShotOutcome | null
  /** False while the camera travels between Sections. */
  isInSection: () => boolean
  /** True once the last Section is Cleared and the camera is at the end of the rail. */
  isFinished: () => boolean
  /** Puts the camera back at the current Section's stop and look, e.g. after a debug edit of the rail. */
  placeCameraAtSection: () => void
}

/** Every Section's Targets, resolved up front so config errors surface when the Level loads. */
const createTargetSpecsBySection = ({ level, world, random }: RoundOptions): SectionTargetSpec[][] =>
  level.sections.map((config, index) => {
    const specs = createSectionTargetSpecs(config, index + 1, level, random)
    const spawnPointCount = world.sections[index]?.spawnPoints.length ?? 0
    if (specs.length > 0 && spawnPointCount === 0) {
      throw new Error(`Section ${index + 1} has Targets but its walls have no room for a Spawn point`)
    }
    return specs
  })

export const createRound = (options: RoundOptions): Round => {
  const { level, world, railCamera, spawner, random, onSectionCleared } = options
  if (level.sections.length === 0) throw new Error(`Level "${level.id}" has no Sections`)
  const targetSpecsBySection = createTargetSpecsBySection(options)
  let phase: RoundPhase = 'section'
  let sectionIndex = 0
  let section: Section | null = null

  const startSection = (index: number) => {
    const worldSection = world.sections[index]
    if (!worldSection) throw new Error(`No Section ${index + 1}`)
    const { config, group, spawnPoints } = worldSection
    sectionIndex = index
    phase = 'section'
    section = createSection({
      targets: targetSpecsBySection[index] ?? [],
      spawnPointCount: spawnPoints.length,
      spawnInterval: config.appear === 'all' ? 0 : level.staggerInterval,
      random,
      onTargetEmerge: (targetIndex, spec, spawnPointIndex) => {
        const spawnPoint = spawnPoints[spawnPointIndex]
        if (!spawnPoint) throw new Error(`Section ${index + 1}: no Spawn point ${spawnPointIndex}`)
        spawner.emergeTarget(targetIndex, spec.typeId, group, spawnPoint)
      },
      onNoShootTargetGiveWay: spawner.releaseUpTarget,
    })
  }

  /** Glides to Section `index`, which starts on arrival; false if there is none. */
  const travelToSection = (index: number): boolean => {
    const nextSection = level.sections[index]
    if (!nextSection) return false
    phase = 'travel'
    railCamera.travelTo(nextSection.at, getSectionLook(nextSection), () => startSection(index))
    return true
  }

  const leaveSection = () => {
    onSectionCleared()
    spawner.releaseUpTargets()
    section = null
    phase = 'travel'
    if (travelToSection(sectionIndex + 1)) return
    // The view turns back to the direction of travel on the way to the rail end.
    railCamera.travelTo(1, ForwardLook, () => {
      phase = 'finished'
    })
  }

  const update = (stepSeconds: number) => {
    if (phase === 'travel') railCamera.update(stepSeconds)
    if (phase !== 'section' || !section) return
    section.update(stepSeconds)
    if (section.isCleared()) leaveSection()
  }

  const registerShot = (sectionTargetIndex: number) => section?.registerShot(sectionTargetIndex) ?? null

  const placeCameraAtSection = () => {
    const sectionConfig = level.sections[sectionIndex]
    if (phase === 'section' && sectionConfig) railCamera.placeAt(sectionConfig.at, getSectionLook(sectionConfig))
  }

  // Every Round starts at the rail start, looking along it, and glides to the first Section.
  railCamera.placeAt(0, ForwardLook)
  travelToSection(0)

  return {
    update,
    registerShot,
    isInSection: () => phase === 'section',
    isFinished: () => phase === 'finished',
    placeCameraAtSection,
  }
}
