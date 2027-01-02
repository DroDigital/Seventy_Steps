/**
 * A film's clear glass (2026-12-26): a lantern's chimney, a pair of spectacles, the pane of a clock. It is there by what it throws back, the room about it (filmAround.ts), most of all where it is seen
 * aslant, and by the dust on it that a flame behind it lights. It keeps no depth and leaves the marks the film's passes read as they were. Render only.
 */

import * as THREE from 'three';
import { LAMP_SLOTS } from '../shaders/common';
import { worldUniforms } from '../worldMaterial';

const VERT = /* glsl */ `
varying vec3 vAt;
varying vec3 vWay;
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  vAt = at.xyz;
  vWay = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * at;
}
`;
const FRAG = /* glsl */ `
uniform samplerCube uAround;
uniform float uDepthOnly;
uniform vec4 uLamps[${LAMP_SLOTS}];
uniform vec3 uLampColors[${LAMP_SLOTS}];
uniform vec2 uGlass; // how much it throws back beyond what clear glass does, and how dusty it is
varying vec3 vAt;
varying vec3 vWay;
void main() {
  if (uDepthOnly != 0.0) discard;
  vec3 to = normalize(cameraPosition - vAt);
  vec3 n = normalize(vWay);
  if (dot(n, to) < 0.0) n = -n;
  float slant = pow(1.0 - clamp(dot(n, to), 0.0, 1.0), 5.0);
  vec3 seen = textureLod(uAround, reflect(-to, n), 0.6).rgb;
  vec3 back = sqrt(0.045 + 0.9 * slant) * seen * uGlass.x;
  vec3 lit = vec3(0.0);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    vec3 way = uLamps[i].xyz - vAt;
    float far = length(way) / max(uLamps[i].w, 0.001);
    if (uLamps[i].w <= 0.0 || far >= 1.0) continue;
    float lets = 1.0 - far * far;
    lit += uLampColors[i] * lets * lets / (1.0 + 3.0 * dot(way, way));
    back += uLampColors[i] * lets * pow(max(dot(reflect(-to, n), normalize(way)), 0.0), 400.0);
  }
  back += lit * uGlass.y * (0.4 + 0.6 * sqrt(slant));
  back = min(back, vec3(1.6));
  gl_FragColor = vec4(back, min(max(max(back.r, back.g), back.b), 0.9)); // (laid over what is behind it as one light over another)
}
`;

let made: THREE.ShaderMaterial | null = null;
export function filmGlass(): THREE.ShaderMaterial {
  if (made) return made;
  const { uAround, uDepthOnly, uLamps, uLampColors } = worldUniforms;
  made = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uAround, uDepthOnly, uLamps, uLampColors, uGlass: { value: new THREE.Vector2(1, 0.05) } },
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  made.userData.kept = true; // (setKit.ts `letGo`)
  return made;
}
