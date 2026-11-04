// The Shots' Tracers: one InstancedMesh (one draw call) over a fixed pool. Each Tracer
// flies from the muzzle to the point where its Shot's ray ended, never past it, and is
// gone right after touching it, leaving its Impact mark. Purely visual: the Shot resolves
// the moment it fires.

import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, PlaneGeometry, Vector3 } from 'three'
import type { Scene } from 'three'
import type { PreparedImpactMark } from './ImpactMarks'
import { createTracerMaterial } from './TracerMaterial'

/** Metres per second. Level walls are 7–11 m away, so a Tracer lives ~80–120 ms. */
const TracerSpeed = 90
/** Metres. Keep it at least TracerSpeed / 60 (one fixed step), or the streak jumps with gaps. */
const StreakLength = 1.5
/** Far more than can fly at once; when full, the oldest gives way. */
export const TracerPoolSize = 32
/** A shorter flight has no direction to draw. */
const MinFlightDistance = 0.01

interface TracerFlight {
  isFlying: boolean
  /** Metres from the muzzle the head has reached, ignoring the end of the flight. */
  travelled: number
  /** Metres from the muzzle to where the Shot's ray ended. */
  distance: number
  /** Placed on landing; null when the Shot landed on nothing. */
  preparedMark: PreparedImpactMark | null
}

export interface Tracers {
  /** Starts one Tracer. It stops at `endPoint`; both points are world space and read at once. */
  fire: (muzzlePoint: Vector3, endPoint: Vector3, preparedMark: PreparedImpactMark | null) => void
  update: (stepSeconds: number) => void
  dispose: () => void
}

const createInstanceAttribute = (itemSize: number) =>
  new InstancedBufferAttribute(new Float32Array(TracerPoolSize * itemSize), itemSize).setUsage(DynamicDrawUsage)

const createFlight = (): TracerFlight => ({ isFlying: false, travelled: 0, distance: 0, preparedMark: null })

export const createTracers = (scene: Scene, onMarkLanded: (preparedMark: PreparedImpactMark) => void): Tracers => {
  // Tail at y = 0, head at y = 1, as the shader expects.
  const geometry = new PlaneGeometry(1, 1).translate(0, 0.5, 0)
  const startAttribute = createInstanceAttribute(3)
  const directionAttribute = createInstanceAttribute(3)
  // Metres from the start to the tail and the head. Tail = head draws nothing, so idle slots stay at 0, 0.
  const spanAttribute = createInstanceAttribute(2)
  // Any non-zero direction: a zero one would make the shader normalize a zero vector on idle slots.
  directionAttribute.array.fill(1)
  geometry.setAttribute('iStart', startAttribute)
  geometry.setAttribute('iDirection', directionAttribute)
  geometry.setAttribute('iSpan', spanAttribute)

  const material = createTracerMaterial()
  const mesh = new InstancedMesh(geometry, material, TracerPoolSize)
  // The strips are placed in the shader, so three can't work out their bounds.
  mesh.frustumCulled = false
  scene.add(mesh)

  const flights = Array.from({ length: TracerPoolSize }, createFlight)
  const scratchDirection = new Vector3()
  let nextSlot = 0

  const fire = (muzzlePoint: Vector3, endPoint: Vector3, preparedMark: PreparedImpactMark | null) => {
    const distance = scratchDirection.subVectors(endPoint, muzzlePoint).length()
    const flight = flights[nextSlot]
    if (!flight || distance < MinFlightDistance) return
    scratchDirection.divideScalar(distance)
    startAttribute.setXYZ(nextSlot, muzzlePoint.x, muzzlePoint.y, muzzlePoint.z)
    directionAttribute.setXYZ(nextSlot, scratchDirection.x, scratchDirection.y, scratchDirection.z)
    startAttribute.needsUpdate = true
    directionAttribute.needsUpdate = true
    flight.isFlying = true
    flight.travelled = 0
    flight.distance = distance
    flight.preparedMark = preparedMark
    nextSlot = (nextSlot + 1) % TracerPoolSize
  }

  const advanceFlight = (flight: TracerFlight, slot: number, stepSeconds: number) => {
    if (!flight.isFlying) return
    spanAttribute.needsUpdate = true
    // It reached the end last step and was drawn touching it: gone now.
    if (flight.travelled >= flight.distance) {
      flight.isFlying = false
      spanAttribute.setXY(slot, 0, 0)
      return
    }
    flight.travelled += TracerSpeed * stepSeconds
    const head = Math.min(flight.travelled, flight.distance)
    spanAttribute.setXY(slot, Math.max(0, head - StreakLength), head)
    if (flight.travelled >= flight.distance && flight.preparedMark) onMarkLanded(flight.preparedMark)
  }

  const update = (stepSeconds: number) => {
    flights.forEach((flight, slot) => advanceFlight(flight, slot, stepSeconds))
  }

  const dispose = () => {
    scene.remove(mesh)
    mesh.dispose()
    geometry.dispose()
    material.dispose()
  }

  return { fire, update, dispose }
}
