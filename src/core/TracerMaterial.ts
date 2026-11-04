// The Tracers' material: a flat oval that turns its face to the camera around the
// Shot's direction, with a near-white core, brighter towards the head. Additive, with
// no lights, and it never writes depth, but walls and Targets still hide it.

import { AdditiveBlending, Color, DoubleSide, ShaderMaterial } from 'three'

const TracerColor = 0xffc61a
const TracerCoreColor = 0xfff4c2
/** Metres across the oval at its widest: ~2 px at a wall 10 m away on a 1080p screen. */
const TracerWidth = 0.025

// The quad has position.x in [-0.5, 0.5] across and position.y in [0, 1] from tail to head.
// vStreakUv runs from -1 to 1 both ways, so its length is 1 on the oval's edge at any streak length.
const TracerVertexShader = /* glsl */ `
  attribute vec3 iStart;
  attribute vec3 iDirection;
  attribute vec2 iSpan;
  uniform float uWidth;
  varying vec2 vStreakUv;

  void main() {
    vec3 side = normalize(cross(iDirection, cameraPosition - iStart));
    vec3 axisPoint = iStart + iDirection * mix(iSpan.x, iSpan.y, position.y);
    vec3 worldPosition = axisPoint + side * position.x * uWidth;
    vStreakUv = vec2(position.x * 2.0, position.y * 2.0 - 1.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPosition, 1.0);
  }
`

const TracerFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uCoreColor;
  varying vec2 vStreakUv;

  void main() {
    float ovalDistance = length(vStreakUv);
    float body = 1.0 - smoothstep(0.6, 1.0, ovalDistance);
    float core = 1.0 - smoothstep(0.0, 0.6, ovalDistance);
    float headFade = mix(0.4, 1.0, vStreakUv.y * 0.5 + 0.5);
    gl_FragColor = vec4(mix(uColor, uCoreColor, core), body * headFade);
    #include <colorspace_fragment>
  }
`

export const createTracerMaterial = () =>
  new ShaderMaterial({
    vertexShader: TracerVertexShader,
    fragmentShader: TracerFragmentShader,
    uniforms: {
      uColor: { value: new Color(TracerColor) },
      uCoreColor: { value: new Color(TracerCoreColor) },
      uWidth: { value: TracerWidth },
    },
    blending: AdditiveBlending,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
  })
