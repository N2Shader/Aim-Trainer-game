// Blockout box layout: the Camera rail is split at chosen rail points, and each
// stretch gets one box that wraps it. A box lies along its stretch's chord and
// is wide enough for the whole stretch plus the hallway width, so one box can
// hold a whole bend. Debug only, never in the Level JSON.

import { Vector3 } from 'three'
import type { GameDebugAccess } from '../core/types'

/** Bound to the panel. Sizes in metres. */
export interface BlockoutParams {
  /** Rail points (P numbers, e.g. "2, 6") where one box ends and the next begins. */
  splitPoints: string
  /** Hallway width: the room either side of the rail. */
  width: number
  height: number
  /** Extra length where neighbours meet, half on each box, so they cover the bend's outer corner. */
  overlap: number
  /** Extends the first box behind the rail start. */
  startPadding: number
  /** Extends the last box past the rail end, e.g. to hold the last Section's walls. */
  endPadding: number
}

/** One box in world space, as exported. */
export interface BlockoutBox {
  center: Vector3
  /** Rotation about Y that turns the box's -Z onto its stretch's chord. */
  yaw: number
  width: number
  height: number
  length: number
  /** Rail progress range the box covers. */
  fromProgress: number
  toProgress: number
}

export const DefaultBlockoutParams: BlockoutParams = {
  splitPoints: '2, 6',
  width: 22,
  height: 11,
  overlap: 22,
  startPadding: 14,
  endPadding: 14,
}

/** Rail samples per box, to measure how far a bend bulges. */
const StretchSampleCount = 64
/** Samples to find where a rail point sits on the rail. */
const PointSearchSampleCount = 2000

/** Rail progress of the rail point at `index`: the nearest rail sample to it. */
const findPointProgress = (access: GameDebugAccess, index: number) => {
  const point = new Vector3(...(access.level.rail.points[index] ?? [0, 0, 0]))
  const sample = new Vector3()
  let bestProgress = 0
  let bestDistance = Infinity
  for (let step = 0; step <= PointSearchSampleCount; step++) {
    const progress = step / PointSearchSampleCount
    const distance = access.rail.getPointAt(progress, sample).distanceToSquared(point)
    if (distance >= bestDistance) continue
    bestProgress = progress
    bestDistance = distance
  }
  return bestProgress
}

/** Progress where each stretch starts and ends: 0, the valid split points in rail order, 1. */
const getStretchBreaks = (access: GameDebugAccess, splitPoints: string) => {
  const lastIndex = access.level.rail.points.length - 1
  const splitIndexes = splitPoints
    .split(',')
    .map((label) => Number.parseInt(label.trim(), 10) - 1)
    .filter((index) => index > 0 && index < lastIndex)
  const uniqueIndexes = [...new Set(splitIndexes)].sort((first, second) => first - second)
  return [0, ...uniqueIndexes.map((index) => findPointProgress(access, index)), 1]
}

/** Ground samples of one stretch, plus the padded rail start or end when it has one. */
const sampleStretch = (access: GameDebugAccess, params: BlockoutParams, fromProgress: number, toProgress: number) => {
  const { rail } = access
  const samples = Array.from({ length: StretchSampleCount + 1 }, (_unused, step) =>
    rail.getPointAt(fromProgress + ((toProgress - fromProgress) * step) / StretchSampleCount, new Vector3()).setY(0),
  )
  const first = samples[0]
  const last = samples[samples.length - 1]
  if (fromProgress === 0 && first) samples.push(first.clone().addScaledVector(rail.getForwardAt(0, new Vector3()), -params.startPadding))
  if (toProgress === 1 && last) samples.push(last.clone().addScaledVector(rail.getForwardAt(1, new Vector3()), params.endPadding))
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
const getStretchBox = (
  access: GameDebugAccess,
  params: BlockoutParams,
  fromProgress: number,
  toProgress: number,
): BlockoutBox => {
  const start = access.rail.getPointAt(fromProgress, new Vector3()).setY(0)
  const along = access.rail.getPointAt(toProgress, new Vector3()).setY(0).sub(start)
  if (along.lengthSq() === 0) access.rail.getForwardAt(fromProgress, along)
  along.normalize()
  const across = new Vector3(-along.z, 0, along.x)
  const samples = sampleStretch(access, params, fromProgress, toProgress)
  const extents = measureStretchExtents(samples, start, along, across)
  const minAlong = extents.minAlong - (fromProgress > 0 ? params.overlap / 2 : 0)
  const maxAlong = extents.maxAlong + (toProgress < 1 ? params.overlap / 2 : 0)
  const center = start
    .clone()
    .addScaledVector(along, (minAlong + maxAlong) / 2)
    .addScaledVector(across, (extents.minAcross + extents.maxAcross) / 2)
    .setY(params.height / 2)
  return {
    center,
    yaw: Math.atan2(-along.x, -along.z),
    width: extents.maxAcross - extents.minAcross + params.width,
    height: params.height,
    length: maxAlong - minAlong,
    fromProgress,
    toProgress,
  }
}

/** Boxes in world space for the current rail and params, in rail order. */
export const getBlockoutBoxes = (access: GameDebugAccess, params: BlockoutParams): BlockoutBox[] => {
  const breaks = getStretchBreaks(access, params.splitPoints)
  return breaks.slice(1).map((toProgress, index) => getStretchBox(access, params, breaks[index] ?? 0, toProgress))
}
