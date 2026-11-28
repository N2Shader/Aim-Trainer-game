// A Target's material. A type with art is lit (MeshStandardMaterial), so it needs the
// scene's lights; a plain colour type stays unlit.

import { MeshBasicMaterial, MeshStandardMaterial } from 'three'
import type { Color } from 'three'
import type { TargetArt } from './TargetArt'

export type TargetMaterial = MeshBasicMaterial | MeshStandardMaterial

const Black = 0x000000

export const createTargetMaterial = (color: number, art: TargetArt | null): TargetMaterial =>
  art
    ? new MeshStandardMaterial({
        color,
        map: art.map,
        normalMap: art.normalMap,
        aoMap: art.aoMap,
        roughnessMap: art.roughnessMap,
        metalness: art.metalness,
      })
    : new MeshBasicMaterial({ color })

/** On a lit material the flash is emissive over a black base: exactly `color`, whatever the lighting and art. */
export const showTargetFlashColor = (material: TargetMaterial, color: number) => {
  if (material instanceof MeshStandardMaterial) {
    material.color.setHex(Black)
    material.emissive.setHex(color)
    return
  }
  material.color.setHex(color)
}

export const showTargetRestColor = (material: TargetMaterial, restColor: Color) => {
  material.color.copy(restColor)
  if (material instanceof MeshStandardMaterial) material.emissive.setHex(Black)
}
