// Disposal for loaded glTF models: every mesh's geometry, material and textures.

import type { Material, Mesh, Object3D, Texture } from 'three'

/** Disposes every texture a material holds (colour, normal, occlusion, metal/roughness…), then the material. */
export const disposeMaterialWithTextures = (material: Material) => {
  Object.values(material).forEach((value: unknown) => {
    if ((value as Texture | null)?.isTexture) (value as Texture).dispose()
  })
  material.dispose()
}

export const disposeModelMeshes = (root: Object3D) => {
  root.traverse((object) => {
    const mesh = object as Mesh
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    disposeMaterialWithTextures(mesh.material as Material)
  })
}
