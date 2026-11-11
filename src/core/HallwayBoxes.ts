// The Hallway's layout: the Camera rail is split at chosen rail points, and each
// stretch gets one box that wraps it. A box lies along its stretch's chord and is
// wide enough for the whole stretch plus the hallway width, so one box can hold a
// whole bend. #debug draws and exports them for modelling the world in Blender;
// the game's Hallway is the model built from them (HallwayModel).

import { Vector3 } from 'three'
import type { HallwayConfig, Vec3Tuple } from '../levels/types'
import type { Rail } from './Rail'

/** One box in world space. */
export interface HallwayBox {
  center: Vector3
  /** Rotation about Y that turns the box's -Z onto its stretch's chord. */
  yaw: number
  /** Size along the box's X, across its stretch. */
  width: number
  height: number
  /** Size along the box's Z, along its stretch. */
  length: number
  /** Rail progress range the box covers. */
  fromProgress: number
  toProgress: number
}

/** Rail samples per box, to measure how far a bend bulges. */
const StretchSampleCount = 64
/** Samples to find where a rail point sits on the rail. */
const PointSearchSampleCount = 2000

/** Rail progress of the rail point at `index`: the nearest rail sample to it. */
const findPointProgress = (rail: Rail, railPoints: readonly Vec3Tuple[], index: number) => {
  const point = new Vector3(...(railPoints[index] ?? [0, 0, 0]))
  const sample = new Vector3()
  let bestProgress = 0
  let bestDistance = Infinity
  for (let step = 0; step <= PointSearchSampleCount; step++) {
    const progress = step / PointSearchSampleCount
    const distance = rail.getPointAt(progress, sample).distanceToSquared(point)
    if (distance >= bestDistance) continue
    bestProgress = progress
    bestDistance = distance
  }
  return bestProgress
}

/** Progress where each stretch starts and ends: 0, the valid split points in rail order, 1. */
const getStretchBreaks = (rail: Rail, railPoints: readonly Vec3Tuple[], splitPoints: readonly number[]) => {
  const lastIndex = railPoints.length - 1
  // Split points are P numbers, counted from 1, as the #debug panel labels the rail points.
  const splitIndexes = splitPoints.map((point) => point - 1).filter((index) => index > 0 && index < lastIndex)
  const uniqueIndexes = [...new Set(splitIndexes)].sort((first, second) => first - second)
  return [0, ...uniqueIndexes.map((index) => findPointProgress(rail, railPoints, index)), 1]
}

/** Ground samples of one stretch, plus the padded rail start or end when it has one. */
const sampleStretch = (rail: Rail, hallway: HallwayConfig, fromProgress: number, toProgress: number) => {
  const samples = Array.from({ length: StretchSampleCount + 1 }, (_unused, step) =>
    rail.getPointAt(fromProgress + ((toProgress - fromProgress) * step) / StretchSampleCount, new Vector3()).setY(0),
  )
  const first = samples[0]
  const last = samples[samples.length - 1]
  if (fromProgress === 0 && first) samples.push(first.clone().addScaledVector(rail.getForwardAt(0, new Vector3()), -hallway.startPadding))
  if (toProgress === 1 && last) samples.push(last.clone().addScaledVector(rail.getForwardAt(1, new Vector3()), hallway.endPadding))
  return samples
}

/** How far the samples reach from `start`, along the chord and across it. */
const measureStretchExtents = (samples: readonly Vector3[], start: Vector3, along: Vector3, across: Vector3) => {
  const offset = new Vector3()
  const alongDistances = samples.map((sample) => offset.subVectors(sample, start).dot(along))
  const acrossDistances = samples.map((sample) => offset.subVectors(sample, start).dot(across))
  return {
    minAlong: Math.min(...alongDistances),
    maxAlong: Math.max(...alongDistances),
    minAcross: Math.min(...acrossDistances),
    maxAcross: Math.max(...acrossDistances),
  }
}

/** The box around one stretch, in the frame of its chord (start to end). */
const getStretchBox = (rail: Rail, hallway: HallwayConfig, fromProgress: number, toProgress: number): HallwayBox => {
  const start = rail.getPointAt(fromProgress, new Vector3()).setY(0)
  const along = rail.getPointAt(toProgress, new Vector3()).setY(0).sub(start)
  if (along.lengthSq() === 0) rail.getForwardAt(fromProgress, along)
  along.normalize()
  const across = new Vector3(-along.z, 0, along.x)
  const samples = sampleStretch(rail, hallway, fromProgress, toProgress)
  const extents = measureStretchExtents(samples, start, along, across)
  const minAlong = extents.minAlong - (fromProgress > 0 ? hallway.overlap / 2 : 0)
  const maxAlong = extents.maxAlong + (toProgress < 1 ? hallway.overlap / 2 : 0)
  const center = start
    .clone()
    .addScaledVector(along, (minAlong + maxAlong) / 2)
    .addScaledVector(across, (extents.minAcross + extents.maxAcross) / 2)
    .setY(hallway.height / 2)
  return {
    center,
    yaw: Math.atan2(-along.x, -along.z),
    width: extents.maxAcross - extents.minAcross + hallway.width,
    height: hallway.height,
    length: maxAlong - minAlong,
    fromProgress,
    toProgress,
  }
}

/** Boxes in world space for the current rail and Hallway settings, in rail order. */
export const getHallwayBoxes = (rail: Rail, railPoints: readonly Vec3Tuple[], hallway: HallwayConfig): HallwayBox[] => {
  const breaks = getStretchBreaks(rail, railPoints, hallway.splitPoints)
  return breaks.slice(1).map((toProgress, index) => getStretchBox(rail, hallway, breaks[index] ?? 0, toProgress))
}
