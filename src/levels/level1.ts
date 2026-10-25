import type { LevelConfig } from './types'

export const Level1: LevelConfig = {
  id: 'level1',
  name: 'Level 1',
  timeLimit: 60,
  spawnInterval: 0.7,
  maxActiveTargets: 4,
  targetSize: 1,
  targetLifetime: 2.5,
  pointsPerHit: 100,
  weapon: {
    fireRate: 10,
  },
  spawnArea: {
    x: { min: -5, max: 5 },
    y: { min: 0.75, max: 4 },
    z: { min: -12, max: -6 },
  },
  camera: {
    position: { x: 0, y: 1.7, z: 4 },
    lookAt: { x: 0, y: 2, z: -8 },
    fov: 60,
  },
}
