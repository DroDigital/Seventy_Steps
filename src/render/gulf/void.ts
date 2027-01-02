/** The emptiness about the stair: its slow billowing, the crumbling moon over the world's edge, and the rift that opens before one (2027-01-02; shaders/gulf.ts, data/gulf.ts). Drawn behind all else. Render only. */

import * as THREE from 'three';
import { GULF, riftOpen } from '../../data/gulf';
import { VOID_FRAG, VOID_VERT } from '../shaders/gulf';
import type { GulfFrame, GulfUniforms } from './index';
import type { GulfPlan } from './places';

export function createVoid(group: THREE.Object3D, shared: GulfUniforms, plan: GulfPlan): { update(f: GulfFrame): void } {
  const { rift, moon, dark } = GULF;
  const [mx, my, mz] = moon.at;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uBillow: { value: dark.billow },
      uMoonWide: { value: new THREE.Vector2(moon.size / Math.hypot(mx, my, mz), 1) },
      uRift: { value: new THREE.Vector4(plan.gate.x, plan.gate.z - plan.gate.half - rift.beyond, plan.gate.level + 8, 0) },
      uRiftForm: { value: new THREE.Vector4(rift.wide, rift.down, rift.up, plan.gate.level) },
      uRiftSky: { value: new THREE.Vector3(...rift.sky) }, uRiftLow: { value: new THREE.Vector3(...rift.low) }, uRiftHills: { value: new THREE.Vector3(...rift.hills) },
    },
    vertexShader: VOID_VERT, fragmentShader: VOID_FRAG, side: THREE.BackSide, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2, 6, 6, 6), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -50;
  group.add(mesh);
  let open = 0;
  return {
    update({ share, dt }) {
      const want = riftOpen(share);
      open = dt === 0 ? want : open + (want - open) * Math.min(1, dt * 0.6);
      (material.uniforms.uRift!.value as THREE.Vector4).w = open;
    },
  };
}
