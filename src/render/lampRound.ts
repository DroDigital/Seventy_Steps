/**
 * The round of floor a lamp guards while a light-bound horror is fought (2026-12-28; render only). Its ward is down inside it and nowhere else
 * (`REALITY.lampRadius`, systems/reality.ts), so where it ends has to be seen from any side of the hall. It was a sheet of pale slabs that shone by
 * itself, laid over the hall's own floor. It is light now: the floor that is there, lifted, whatever shadow lies on it, and a thin bright hem
 * where it ends, as the rim of a flame's light is thrown on a floor by the foot of its glass.
 */

import * as THREE from 'three';
import { LAMP_ROUND } from '../data/fxTuning';
import { LIGHTS } from '../data/tuning';
import { NOISE_GLSL, SPACE_GLSL } from './shaders/common';
import { LIGHT_KEEP_GLSL } from './shaders/lightKeep';
import { TONE_GLSL } from './shaders/tone';
import { worldUniforms } from './worldMaterial';

export const ROUND_VERT = /* glsl */ `
${SPACE_GLSL}
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vAt; // metres from the lamp's foot
varying float vFog;
void main() {
  vAt = position.xz;
  vec4 vp = viewMatrix * vec4(displace((modelMatrix * vec4(position, 1.0)).xyz), 1.0);
  gl_Position = projectionMatrix * vp; // (unsnapped, as the floor it lies on is)
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

export const ROUND_FRAG = /* glsl */ `
uniform float uTime;
uniform float uFogAmount;
uniform float uReach; // metres from the lamp's foot to where its light guards no more
uniform vec3 uWarm;
varying vec2 vAt;
varying float vFog;
${NOISE_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
void main() {
  float edge = uReach - length(vAt);
  if (edge <= 0.0) discard;
  float within = smoothstep(0.0, ${LAMP_ROUND.soft.toFixed(3)}, edge);
  float off = (edge - ${LAMP_ROUND.hem.toFixed(3)}) / ${(LAMP_ROUND.hem * 0.62).toFixed(3)};
  float hem = exp(-off * off);
  float burns = (0.75 + 0.5 * vnoise(vAt * 1.3 + uTime * 0.12)) * (0.92 + 0.16 * vnoise(vec2(uTime * 3.1, 7.0))); // no line drawn with a compass, and it breathes with the flame
  float clear = 1.0 - vFog * uFogAmount;
  vec3 warm = uWarm * (${LAMP_ROUND.bright.toFixed(3)} * hem * burns + ${LAMP_ROUND.veil.toFixed(3)} * within) * clear;
  gl_FragColor = vec4(keepWhole(vec3(0.0), warm, 0.0), 1.0 + ${LAMP_ROUND.lift.toFixed(3)} * within * clear); // light laid on the floor, and how much more of the floor is seen by it
}
`;

/** The round a lamp guards, `reach` metres about its foot, lying a hand's breadth over the floor and drawn nearer than it lies, as an inlay is. */
export function lampRound(reach: number): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uReach: { value: reach }, uWarm: { value: new THREE.Vector3(...LIGHTS.kinds.lamp.color) } },
    vertexShader: ROUND_VERT,
    fragmentShader: ROUND_FRAG,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8,
    blending: THREE.CustomBlending, // what is there times its alpha, and its light on top; the picture's own alpha is kept
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.SrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(0.02, reach, 72, 5).rotateX(-Math.PI / 2), material);
  mesh.renderOrder = -1; // under all that is see-through
  mesh.position.y = 0.06;
  return mesh;
}
