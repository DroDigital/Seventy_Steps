/**
 * A bank of cloud among the far bodies (2026-12-31; docs/HORIZON.md; data/skylines.ts `clouds`): a card at its own distance facing its realm, so that a
 * summit stands out of it and walking along the shore carries it across what is behind it (shaders/farVeil.ts). Render only.
 */

import * as THREE from 'three';
import { GLOWS, type FarCloud } from '../../data/skylines';
import { FAR_VEIL_FRAG, FAR_VEIL_VERT } from '../shaders/farVeil';
import { FAR_ORDER } from './curtain';
import { COVERS_SKY } from './farLights';
import { farShared } from './farShared';

const CARD = new THREE.PlaneGeometry(1, 1, 24, 2); // (bent by the easing of what stands high: shaders/farPlace.ts)

export interface FarVeil { readonly mesh: THREE.Mesh }

/** `at`: the middle of its foot; `middle`: what it faces; `wind`: metres a second (x, z). */
export function farVeil(c: FarCloud, at: readonly [number, number, number], middle: readonly [number, number], wind: readonly [number, number], foot: number, alpha: { value: number }): FarVeil {
  const yaw = Math.atan2(middle[0] - at[0], middle[1] - at[2]);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...farShared, uSize: { value: new THREE.Vector2(c.width, c.height) }, uThick: { value: c.thick }, uSeed: { value: c.seed }, uHeap: { value: new THREE.Vector4(...(c.heaped ? GLOWS[c.heaped] : ([0, 0, 0] as const)), c.heaped ? 1 : 0) }, uAlpha: alpha, uFoot: { value: foot }, uWind: { value: (wind[0] * Math.cos(yaw) - wind[1] * Math.sin(yaw)) * 2.5 + 1.2 } },
    vertexShader: FAR_VEIL_VERT, fragmentShader: FAR_VEIL_FRAG, ...COVERS_SKY, depthTest: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(CARD, material);
  mesh.position.set(at[0], at[1] + c.height / 2, at[2]);
  mesh.rotation.y = yaw;
  mesh.scale.set(c.width, c.height, 1);
  mesh.renderOrder = FAR_ORDER.veil + Math.min(8, 3000 / Math.hypot(middle[0] - at[0], middle[1] - at[2])); // the farther first
  mesh.frustumCulled = false;
  mesh.visible = false;
  return { mesh };
}
