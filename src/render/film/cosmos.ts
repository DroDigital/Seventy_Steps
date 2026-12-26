/** What the films' places beyond the world have for a sky (2026-12-26): a dome drawn before everything, that keeps no depth. The deep on the other side of the Gate (shaders/filmCosmos.ts), and the sun over the Court (shaders/filmVoid.ts). Render only. */

import * as THREE from 'three';
import { COSMOS_FRAG, COSMOS_VERT } from '../shaders/filmCosmos';
import { VOID_FRAG } from '../shaders/filmVoid';

function dome<U extends Record<string, THREE.IUniform>>(fragmentShader: string, uniforms: U): { mesh: THREE.Mesh; uniforms: U; dispose(): void } {
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: COSMOS_VERT, fragmentShader, side: THREE.BackSide, depthWrite: false, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return {
    mesh, uniforms,
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}

type Way = readonly [x: number, y: number, z: number, wide: number];

/** `gate`: the way to the light at the road's end, and its radius in radians. `uSwell`: how far it has opened. */
export const cosmos = (gate: Way) => dome(COSMOS_FRAG, { uTime: { value: 0 }, uSwell: { value: 0 }, uGate: { value: new THREE.Vector4(...gate) } });

/** `hole`: the way to it, and its radius in radians; `axis`: what its disc goes round. `uTime`: seconds from the scene's beginning, for the disc winds up as it turns. */
export const voidSun = (hole: Way, axis: readonly [number, number, number]) => dome(VOID_FRAG, { uTime: { value: 0 }, uHole: { value: new THREE.Vector4(...hole) }, uAxis: { value: new THREE.Vector3(...axis) } });
