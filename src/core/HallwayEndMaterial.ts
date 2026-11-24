// A Hallway end's shader: interior mapping. The plane has no geometry behind it; each fragment casts
// the view ray into a box the plane is the open front of (width × height × depth, in metres) and
// draws whichever face it meets: a side wall, the floor, the ceiling or the door at the back. The
// result moves with the view like a real corridor. Unlit (the Hallway's lights can't reach faces
// that don't exist): its shading is painted in, darkening with depth and into the box's corners.
// Technique after https://lab.jaimetorrealba.com/interiorplane (from emirhanyener/three-interior-plane).

import { ShaderMaterial, Vector3 } from 'three'
import type { HallwayEndArt } from './HallwayEndArt'
import { ModuleLength } from './HallwayEndArt'

const VertexShader = /* glsl */ `
varying vec3 vLocalPosition;
varying vec3 vViewDirection;

void main() {
  vLocalPosition = position;
  // From the camera to this vertex, in the plane's own frame (the box is built in it).
  vViewDirection = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const FragmentShader = /* glsl */ `
uniform vec3 uRoomSize;
uniform float uModuleLength;
uniform sampler2D uWallMap;
uniform sampler2D uCeilingMap;
uniform sampler2D uFloorMap;
uniform sampler2D uDoorMap;
uniform float uBrightness;
uniform float uFarShade;
uniform float uCornerShade;
uniform float uCornerWidth;

varying vec3 vLocalPosition;
varying vec3 vViewDirection;

void main() {
  vec3 direction = normalize(vViewDirection);
  // The plane is the box's front (z 0); the box lies behind it, on -Z.
  vec3 roomMin = vec3(-0.5 * uRoomSize.x, 0.0, -uRoomSize.z);
  vec3 roomMax = vec3(0.5 * uRoomSize.x, uRoomSize.y, 0.0);
  vec3 tFar = max((roomMin - vLocalPosition) / direction, (roomMax - vLocalPosition) / direction);
  float t = min(min(tFar.x, tFar.y), tFar.z);
  vec3 hit = vLocalPosition + direction * t;

  float along = -hit.z;
  float across = (hit.x - roomMin.x) / uRoomSize.x;
  float up = hit.y / uRoomSize.y;
  float toSide = min(hit.x - roomMin.x, roomMax.x - hit.x);
  float toFloorOrCeiling = min(hit.y, uRoomSize.y - hit.y);
  float toDoor = uRoomSize.z - along;

  // Every map is sampled, outside any branch: a lookup in a branch has no reliable mip level on
  // some GPUs. The face the ray met picks one after.
  // The wall is mirrored on the right, so both walls run the same way from the plane.
  float wallU = (hit.x > 0.0 ? -along : along) / uModuleLength;
  vec2 flatUv = vec2(across, along / uModuleLength);
  vec3 doorColor = texture2D(uDoorMap, vec2(across, up)).rgb;
  vec3 wallColor = texture2D(uWallMap, vec2(wallU, up)).rgb;
  vec3 ceilingColor = texture2D(uCeilingMap, flatUv).rgb;
  vec3 floorColor = texture2D(uFloorMap, flatUv).rgb;

  vec3 color;
  float toCorner;
  if (t == tFar.z) {
    color = doorColor;
    toCorner = min(toSide, toFloorOrCeiling);
  } else if (t == tFar.x) {
    color = wallColor;
    toCorner = min(toFloorOrCeiling, toDoor);
  } else {
    color = direction.y > 0.0 ? ceilingColor : floorColor;
    toCorner = min(toSide, toDoor);
  }

  float cornerShade = mix(uCornerShade, 1.0, smoothstep(0.0, uCornerWidth, toCorner));
  float depthShade = mix(1.0, uFarShade, along / uRoomSize.z);
  gl_FragColor = vec4(color * uBrightness * cornerShade * depthShade, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

/** The look shared by every Hallway end; #debug tunes it. */
export interface HallwayEndLook {
  /** Multiplies the painted colours, to match the lit Hallway around the plane. */
  brightness: number
  /** 0..1: how bright the door end is, the plane's edge being 1. */
  farShade: number
  /** 0..1: how bright the box's corners are, its open faces being 1. */
  cornerShade: number
}

export const DefaultHallwayEndLook: Readonly<HallwayEndLook> = { brightness: 1, farShade: 0.45, cornerShade: 0.35 }
/** Metres the corner darkening reaches into each face. */
const CornerWidth = 1.2

/** The fake corridor's box, in metres. */
export interface HallwayEndRoomSize {
  width: number
  height: number
  depth: number
}

export interface HallwayEndMaterial {
  material: ShaderMaterial
  /** Sets the box's size and the shared look. */
  applyRoomAndLook: (size: Readonly<HallwayEndRoomSize>, look: Readonly<HallwayEndLook>) => void
}

export const createHallwayEndMaterial = (art: HallwayEndArt): HallwayEndMaterial => {
  const uniforms = {
    uRoomSize: { value: new Vector3(1, 1, 1) },
    uModuleLength: { value: ModuleLength },
    uWallMap: { value: art.wallMap },
    uCeilingMap: { value: art.ceilingMap },
    uFloorMap: { value: art.floorMap },
    uDoorMap: { value: art.doorMap },
    uBrightness: { value: DefaultHallwayEndLook.brightness },
    uFarShade: { value: DefaultHallwayEndLook.farShade },
    uCornerShade: { value: DefaultHallwayEndLook.cornerShade },
    uCornerWidth: { value: CornerWidth },
  }
  const material = new ShaderMaterial({ vertexShader: VertexShader, fragmentShader: FragmentShader, uniforms })

  const applyRoomAndLook = (size: Readonly<HallwayEndRoomSize>, look: Readonly<HallwayEndLook>) => {
    uniforms.uRoomSize.value.set(size.width, size.height, size.depth)
    uniforms.uBrightness.value = look.brightness
    uniforms.uFarShade.value = look.farShade
    uniforms.uCornerShade.value = look.cornerShade
  }

  return { material, applyRoomAndLook }
}
