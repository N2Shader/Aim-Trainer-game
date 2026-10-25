import {
  Color,
  GridHelper,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
} from 'three'
import type { Camera } from 'three'
import type { CameraConfig } from '../levels/types'

const MaxPixelRatio = 2
/** Aspect the configured FOV is tuned for; narrower screens widen the FOV. */
const ReferenceAspect = 16 / 9
/** Covers the whole course: rail and Section walls stay within ±30 m today. */
const GroundSize = 120
const GridDivisions = 120
const BackgroundColor = 0x0b0f14
const GroundColor = 0x11161d
const GridCenterColor = 0x3a7bd5
const GridLineColor = 0x24303d

export interface Engine {
  scene: Scene
  camera: PerspectiveCamera
  render: () => void
  /** Renders from another camera (the #debug orbit camera); null goes back to the gameplay camera. */
  setRenderCamera: (camera: Camera | null) => void
  dispose: () => void
}

export const createEngine = (canvas: HTMLCanvasElement, cameraConfig: CameraConfig): Engine => {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })

  const scene = new Scene()
  scene.background = new Color(BackgroundColor)

  // Placed by the Camera rail (RailCamera).
  const camera = new PerspectiveCamera(cameraConfig.fov, 1, 0.1, 200)
  let renderCamera: Camera = camera
  // In the scene so camera-attached objects (the muzzle flash) render.
  scene.add(camera)

  // Ground: one unlit plane + grid. MeshBasicMaterial needs no lights.
  const groundGeometry = new PlaneGeometry(GroundSize, GroundSize)
  const groundMaterial = new MeshBasicMaterial({ color: GroundColor })
  const ground = new Mesh(groundGeometry, groundMaterial)
  ground.rotation.x = -Math.PI / 2
  const grid = new GridHelper(GroundSize, GridDivisions, GridCenterColor, GridLineColor)
  grid.position.y = 0.001
  scene.add(ground, grid)

  const baseHalfFovTan = Math.tan(MathUtils.degToRad(cameraConfig.fov) / 2)

  const resizeToCanvas = () => {
    const width = Math.max(1, canvas.clientWidth)
    const height = Math.max(1, canvas.clientHeight)
    const aspect = width / height
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MaxPixelRatio))
    renderer.setSize(width, height, false)
    // Keep the Section's width on screen in portrait / narrow viewports.
    const halfFovTan = aspect < ReferenceAspect ? (baseHalfFovTan * ReferenceAspect) / aspect : baseHalfFovTan
    camera.fov = MathUtils.radToDeg(2 * Math.atan(halfFovTan))
    camera.aspect = aspect
    camera.updateProjectionMatrix()
  }

  resizeToCanvas()
  window.addEventListener('resize', resizeToCanvas)

  const render = () => {
    renderer.render(scene, renderCamera)
  }

  const setRenderCamera = (nextCamera: Camera | null) => {
    renderCamera = nextCamera ?? camera
  }

  const dispose = () => {
    window.removeEventListener('resize', resizeToCanvas)
    scene.remove(ground, grid, camera)
    groundGeometry.dispose()
    groundMaterial.dispose()
    grid.dispose()
    renderer.dispose()
    // Release the WebGL context now; restarting a level creates a new one.
    renderer.forceContextLoss()
  }

  return { scene, camera, render, setRenderCamera, dispose }
}
