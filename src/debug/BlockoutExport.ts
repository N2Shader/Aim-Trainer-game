// Exports the blockout boxes as a binary glTF (.glb) for Blender: one object
// per box, real-size geometry (scale 1, metres), named in rail order, with its
// size and rail progress range as custom properties. Blender's glTF importer
// turns three's Y-up into Z-up, so sizes and positions come in as they are.

import { BoxGeometry, Mesh, MeshStandardMaterial, Scene } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import type { HallwayBox } from '../core/HallwayBoxes'

const ExportColor = 0x7c4dff
const DecimalFactor = 1000
const RevokeUrlDelayMs = 1000

const roundForExport = (value: number) => Math.round(value * DecimalFactor) / DecimalFactor

const getBoxName = (index: number) => `Blockout_${String(index + 1).padStart(2, '0')}`

const createExportScene = (boxes: readonly HallwayBox[], material: MeshStandardMaterial) => {
  const scene = new Scene()
  boxes.forEach((box, index) => {
    const mesh = new Mesh(new BoxGeometry(box.width, box.height, box.length), material)
    mesh.name = getBoxName(index)
    mesh.position.copy(box.center)
    mesh.rotation.set(0, box.yaw, 0)
    mesh.userData = {
      width: roundForExport(box.width),
      height: roundForExport(box.height),
      length: roundForExport(box.length),
      fromProgress: roundForExport(box.fromProgress),
      toProgress: roundForExport(box.toProgress),
    }
    scene.add(mesh)
  })
  return scene
}

const disposeExportScene = (scene: Scene) =>
  scene.traverse((object) => {
    if (object instanceof Mesh) object.geometry.dispose()
  })

const downloadFile = (data: ArrayBuffer, fileName: string) => {
  const url = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // Revoked later so the download has started reading the blob.
  window.setTimeout(() => URL.revokeObjectURL(url), RevokeUrlDelayMs)
}

/** Downloads `<levelId>-blockout.glb`. */
export const exportBlockoutGlb = async (boxes: readonly HallwayBox[], levelId: string) => {
  const material = new MeshStandardMaterial({ color: ExportColor, roughness: 1, name: 'Blockout' })
  const scene = createExportScene(boxes, material)
  try {
    const data = await new GLTFExporter().parseAsync(scene, { binary: true })
    if (data instanceof ArrayBuffer) downloadFile(data, `${levelId}-blockout.glb`)
  } finally {
    disposeExportScene(scene)
    material.dispose()
  }
}
