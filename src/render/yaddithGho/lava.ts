/**
 * The lava that runs out of Yaddith-Gho (2026-12-22): what his lines of fire and his vents leave on the floor, drawn with the fire that
 * burns under it (embers.ts). A crust that parts over white heat, its front the hottest, going black as it is spent. It is lit by itself
 * alone: burning ground took the lantern's light as well, and on the pale flags about the investigator it was beige and not fire.
 * Render only.
 */

import * as THREE from 'three';
import { CRYPT } from '../../data/yaddithGho';
import type { Entity } from '../../core/ecs';
import type { Game } from '../../systems/components';
import { creatureOf } from '../../systems/creatures';
import { NOISE_GLSL } from '../shaders/common';
import { BURNING } from '../shaders/stoneGaze';
import { worldUniforms } from '../worldMaterial';
import { HEAT_GLSL } from './embers';

const VERT = /* glsl */ `
varying float vOut; // from its middle, 1 at its edge
varying float vLeft; // how much of its heat is left: carried by how tall it is, which a flat thing is not drawn by
varying vec2 vAt;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vOut = length(position.xz);
  vLeft = length(modelMatrix[1].xyz);
  vAt = w.xz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uMarkCharacters;
varying float vOut;
varying float vLeft;
varying vec2 vAt;
${NOISE_GLSL}
${HEAT_GLSL}
void main() {
  float rim = vOut + 0.2 * (vnoise(vAt * 2.1) - 0.5) + 0.08 * (vnoise(vAt * 6.3) - 0.5); // no lava stops at a circle
  if (rim > mix(0.45, 0.97, smoothstep(0.0, 0.3, vLeft))) discard;
  vec2 drift = vec2(vnoise(vAt * 1.6 + uTime * 0.07), vnoise(vAt * 1.6 + 9.0 - uTime * 0.05));
  float wide = abs(2.0 * vnoise(vAt * 1.9 + drift * 1.5) - 1.0);
  float fine = abs(2.0 * vnoise(vAt * 4.6 + drift) - 1.0);
  float parted = clamp(max(1.0 - 3.6 * wide, 0.7 - 3.2 * fine), 0.0, 1.0); // where the crust is open
  float t = 0.33 + 0.6 * parted + 0.18 * vnoise(vAt * 1.1 - uTime * 0.1);
  t += 0.24 * smoothstep(0.64, 0.86, rim) * (1.0 - smoothstep(0.88, 0.97, rim)); // its front, still running
  gl_FragColor = vec4(heatColour(t * (0.3 + 0.7 * smoothstep(0.0, 0.7, vLeft))), uMarkCharacters > 0.5 ? ${BURNING} : 1.0); // (marked: his sight turns no fire to stone)
}`;

let material: THREE.ShaderMaterial | null = null;
const lavaMaterial = (): THREE.ShaderMaterial => (material ??= new THREE.ShaderMaterial({ uniforms: { uTime: worldUniforms.uTime, uMarkCharacters: worldUniforms.uMarkCharacters }, vertexShader: VERT, fragmentShader: FRAG }));

/** Whether what `owner` leaves burning on the ground is lava. */
export const leavesLava = (g: Game, owner: Entity): boolean => creatureOf(g, owner)?.id === CRYPT.lava.of;

/** A spill of it, `radius` metres across from its middle. */
export function lavaPool(radius: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), lavaMaterial());
  mesh.scale.set(radius * CRYPT.lava.spread, 1, radius * CRYPT.lava.spread);
  mesh.name = 'lava';
  return mesh;
}

/** Lets it cool: `left` of its life, from 1 to 0. */
export const coolLava = (mesh: THREE.Object3D, left: number): void => void (mesh.scale.y = Math.max(0.01, Math.min(1, left / CRYPT.lava.cools)));
