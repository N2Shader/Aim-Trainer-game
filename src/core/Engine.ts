import {
  AgXToneMapping,
  AmbientLight,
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
/** Covers the whole course: the Hallway stays within ±40 m today. */
const GroundSize = 120
const GridDivisions = 120
const BackgroundColor = 0x0b0f14
const GroundColor = 0x11161d
const GridCenterColor = 0x3a7bd5
const GridLineColor = 0x24303d
/**
 * Metres below y 0. The Hallway model's floor sits at ~y 0, but its panel seams dip up to ~0.14 m
 * lower; the ground goes under them, so it never fills them or z-fights with the floor. It only
 * shows beyond the Hallway's open ends.
 */
export const GroundDepth = 0.2
/**
 * Small: the Hallway's ceiling lights and bounce light do most of the lighting. Lights only lit
 * materials (the Hallway model, the Machine gun model, Targets with art); the rest is unlit (MeshBasicMaterial).
 */
const AmbientLightColor = 0xffffff
const AmbientLightIntensity = 0.3
/** Layer of the Machine gun model: only the gun camera draws it, in its own pass over the world. */
export const GunLayer = 1
/** The gun is within ~1 m of the eye; a tiny near plane never cuts the hands, a short far plane keeps depth precise. */
const GunCameraNear = 0.01
const GunCameraFar = 10

export interface Engine {
  scene: Scene
  camera: PerspectiveCamera
  /** Read by loaders that check GPU support (the KTX2 texture loader) and by the bounce light's bake. */
  renderer: WebGLRenderer
  /** A small fill under the Hallway's lights for every PBR material; #debug tunes it. */
  ambientLight: AmbientLight
  /** The floor beyond the Hallway model, just below it; Shots land on it. */
  ground: Mesh
  render: () => void
  /** Renders from another camera (the #debug orbit camera); null goes back to the gameplay camera. */
  setRenderCamera: (camera: Camera | null) => void
  dispose: () => void
}

export const createEngine = (canvas: HTMLCanvasElement, cameraConfig: CameraConfig): Engine => {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  // The clear colour, not `scene.background`: a colour background forces a clear on every
  // render call, even with autoClear off, so the gun pass would wipe the world.
  renderer.setClearColor(BackgroundColor)
  // AgX rolls bright light off instead of clipping it. It applies to every material drawn to the
  // screen, unlit ones too (a ShaderMaterial only if it includes <tonemapping_fragment>: the
  // Hallway ends do, the Tracers don't). Render targets, like the bounce light's bake, stay linear.
  renderer.toneMapping = AgXToneMapping

  const scene = new Scene()

  // Placed by the Camera rail (RailCamera).
  const camera = new PerspectiveCamera(cameraConfig.fov, 1, 0.1, 200)
  let renderCamera: Camera = camera
  // In the scene so camera-attached objects (the gun camera, the Machine gun model) render.
  scene.add(camera)
  // Follows the gameplay camera as its child and sees only the gun layer.
  const gunCamera = new PerspectiveCamera(cameraConfig.fov, 1, GunCameraNear, GunCameraFar)
  gunCamera.layers.set(GunLayer)
  camera.add(gunCamera)

  // Ground: one unlit plane + grid. MeshBasicMaterial ignores the ambient light.
  const groundGeometry = new PlaneGeometry(GroundSize, GroundSize)
  const groundMaterial = new MeshBasicMaterial({ color: GroundColor })
  const ground = new Mesh(groundGeometry, groundMaterial)
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -GroundDepth
  const grid = new GridHelper(GroundSize, GridDivisions, GridCenterColor, GridLineColor)
  grid.position.y = 0.001 - GroundDepth
  const ambientLight = new AmbientLight(AmbientLightColor, AmbientLightIntensity)
  // Lights are filtered by layer too: the gun pass needs it.
  ambientLight.layers.enable(GunLayer)
  scene.add(ground, grid, ambientLight)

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
    gunCamera.fov = camera.fov
    gunCamera.aspect = aspect
    gunCamera.updateProjectionMatrix()
  }

  resizeToCanvas()
  window.addEventListener('resize', resizeToCanvas)

  /** Draws the gun over the world with fresh depth, so walls and the near plane never cut it. */
  const renderGunPass = () => {
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(scene, gunCamera)
    renderer.autoClear = true
  }

  const render = () => {
    renderer.render(scene, renderCamera)
    // The #debug orbit camera shows the world only.
    if (renderCamera === camera) renderGunPass()
  }

  const setRenderCamera = (nextCamera: Camera | null) => {
    renderCamera = nextCamera ?? camera
  }

  const dispose = () => {
    window.removeEventListener('resize', resizeToCanvas)
    camera.remove(gunCamera)
    scene.remove(ground, grid, ambientLight, camera)
    groundGeometry.dispose()
    groundMaterial.dispose()
    grid.dispose()
    renderer.dispose()
    // Release the WebGL context now; restarting a level creates a new one.
    renderer.forceContextLoss()
  }

  return { scene, camera, renderer, ambientLight, ground, render, setRenderCamera, dispose }
}
