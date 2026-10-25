import type { LevelConfig } from './types'

export const Level1: LevelConfig = {
  id: 'level1',
  name: 'Level 1',
  timeLimit: 60,
  spawnInterval: 0.7,
  maxActiveTargets: 4,
  standardTarget: {
    size: 1,
    // 0.3 s of fire at 10 Shots/s.
    resistance: 3,
    points: 100,
  },
  weapon: {
    fireRate: 10,
  },
  // Placeholder walls: two low walls in front, a mid wall, two pillars behind.
  walls: [
    { center: { x: -3.5, y: 0.6, z: -7 }, size: { x: 3, y: 1.2, z: 0.4 } },
    { center: { x: 3.5, y: 0.6, z: -7 }, size: { x: 3, y: 1.2, z: 0.4 } },
    { center: { x: 0, y: 1, z: -10 }, size: { x: 4, y: 2, z: 0.4 } },
    { center: { x: -2, y: 2, z: -11 }, size: { x: 1.2, y: 4, z: 0.4 } },
    { center: { x: 2, y: 2, z: -11 }, size: { x: 1.2, y: 4, z: 0.4 } },
  ],
  // Targets rise from behind the low and mid walls, and slide out sideways from behind the pillars.
  spawnPoints: [
    { position: { x: -3.5, y: 1.8, z: -7 }, emergeOffset: { x: 0, y: -1.3, z: 0 } },
    { position: { x: 3.5, y: 1.8, z: -7 }, emergeOffset: { x: 0, y: -1.3, z: 0 } },
    { position: { x: 0, y: 2.7, z: -10 }, emergeOffset: { x: 0, y: -1.5, z: 0 } },
    { position: { x: -3.4, y: 3, z: -11.4 }, emergeOffset: { x: 1.4, y: 0, z: 0 } },
    { position: { x: 3.4, y: 3, z: -11.4 }, emergeOffset: { x: -1.4, y: 0, z: 0 } },
  ],
  section: {
    targets: [
      { spawnPoint: 0 },
      { spawnPoint: 1 },
      { spawnPoint: 2 },
      { spawnPoint: 3 },
      { spawnPoint: 4 },
      { spawnPoint: 0 },
      { spawnPoint: 2 },
      { spawnPoint: 1 },
      { spawnPoint: 4 },
      { spawnPoint: 3 },
    ],
  },
  camera: {
    position: { x: 0, y: 1.7, z: 4 },
    lookAt: { x: 0, y: 2, z: -8 },
    fov: 60,
  },
}
