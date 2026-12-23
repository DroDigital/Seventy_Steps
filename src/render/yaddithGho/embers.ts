/**
 * The fire under Yaddith-Gho (2026-12-22): what is seen of it down the joints of the floor, a slow churn of rock from black to white heat;
 * and how it burns now, which every stone it lights keeps to (`uEmber`, shaders/emberLight.ts). Render only.
 */

import * as THREE from 'three';
import { CRYPT } from '../../data/yaddithGho';
import { NOISE_GLSL } from '../shaders/common';
import { BURNING } from '../shaders/stoneGaze';
import { worldUniforms } from '../worldMaterial';

/** The colour of rock as hot as `t`: black below 0.1, red, orange, and white from 1.2. */
export const HEAT_GLSL = /* glsl */ `
vec3 heatColour(float t) {
  vec3 c = mix(vec3(0.035, 0.012, 0.014), vec3(0.42, 0.06, 0.02), smoothstep(0.1, 0.34, t));
  c = mix(c, vec3(0.96, 0.3, 0.05), smoothstep(0.32, 0.62, t));
  c = mix(c, vec3(1.0, 0.68, 0.24), smoothstep(0.6, 0.9, t));
  return mix(c, vec3(1.0, 0.94, 0.7), smoothstep(0.92, 1.25, t));
}`;

const VERT = /* glsl */ `
attribute vec2 aHeat; // how hot, and where across the joint (-1..1)
varying vec2 vHeat;
varying vec3 vAt;
void main() {
  vHeat = aHeat;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vAt = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uBurn; // how it burns now: 1 at rest
uniform float uMarkCharacters;
varying vec2 vHeat;
varying vec3 vAt;
${NOISE_GLSL}
${HEAT_GLSL}
void main() {
  vec2 p = vAt.xz;
  float slow = vnoise(p * 1.1 + vec2(uTime * 0.07, -uTime * 0.05));
  float churn = vnoise(p * 3.4 + vec2(-uTime * 0.16, uTime * 0.11) + slow * 2.0);
  float skin = vnoise(p * 9.0 + churn * 1.5 - uTime * 0.05); // a crust that forms on it and parts again
  float t = vHeat.x * (0.62 + 0.5 * slow + 0.34 * churn) * uBurn;
  t *= 1.0 - 0.5 * smoothstep(0.5, 0.75, skin) * (1.0 - smoothstep(0.75, 1.05, t));
  t *= 1.0 - 0.45 * vHeat.y * vHeat.y;
  gl_FragColor = vec4(heatColour(t), uMarkCharacters > 0.5 ? ${BURNING} : 1.0); // (marked: his sight turns no fire to stone)
}`;

let material: THREE.ShaderMaterial | null = null;
const burn = { value: 1 };

/** What the fire itself is drawn with. */
export const emberMaterial = (): THREE.ShaderMaterial => (material ??= new THREE.ShaderMaterial({ uniforms: { uTime: worldUniforms.uTime, uMarkCharacters: worldUniforms.uMarkCharacters, uBurn: burn }, vertexShader: VERT, fragmentShader: FRAG }));

/** Lays how the fire burns now: `fury` 0 at rest, 1 at its height. */
export function burnAt(time: number, fury = 0): void {
  const breath = 1 + 0.07 * Math.sin(time * 0.9) + 0.045 * Math.sin(time * 2.3 + 1) + 0.025 * Math.sin(time * 7.1);
  burn.value = breath * (1 + 0.4 * fury);
  const [r, g, b] = CRYPT.ember.colour;
  const gain = CRYPT.ember.gain * breath * (1 + 0.9 * fury);
  worldUniforms.uEmber.value.set(r * gain, g * gain, b * gain);
}
