import { describe, expect, it } from 'vitest'
import { getSpawnPointsForWalls, WallDepth } from './SpawnPoints'

describe('Spawn points', () => {
  it('spaces Spawn points evenly along the top edge of each wall, behind it', () => {
    const spawnPoints = getSpawnPointsForWalls([{ x: 1, distance: 7, width: 3.2, height: 1.2 }], 1.5)
    expect(spawnPoints.map(({ x }) => x)).toEqual([0.25, 1.75])
    expect(spawnPoints.every(({ topY }) => topY === 1.2)).toBe(true)
    expect(spawnPoints.every(({ z }) => z < -(7 + WallDepth / 2))).toBe(true)
  })

  it('gives a wall narrower than one Target no Spawn point', () => {
    expect(getSpawnPointsForWalls([{ x: 0, distance: 7, width: 1, height: 1 }], 1.5)).toEqual([])
  })
})
