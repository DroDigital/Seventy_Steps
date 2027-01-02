/** The gulf's rock drawn (2027-01-02): the world's edge and the cavern's crag, laid up a little at a time when one first comes on to the stairs. Render only. */

import * as THREE from 'three';
import { STONE_FRAG, STONE_VERT } from '../shaders/gulf';
import { createTexture } from '../worldMaterial';
import { cragGeometry } from './crag';
import { edgeGeometry } from './edge';
import { brightOf } from './grain';
import type { GulfFrame, GulfUniforms } from './index';
import type { GulfPlan } from './places';

export function createStoneView(group: THREE.Object3D, shared: GulfUniforms, plan: GulfPlan): { update(f: GulfFrame): void } {
  const material = new THREE.ShaderMaterial({
    uniforms: { ...shared, uRock: { value: createTexture('rock', 1) }, uRockBy: { value: 1 / brightOf('rock') }, uFade: { value: 150 } },
    vertexShader: STONE_VERT, fragmentShader: STONE_FRAG,
  });
  const making = [cragGeometry(plan), edgeGeometry(plan)];
  return {
    update() {
      const next = making[0];
      if (!next) return;
      const step = next.next();
      if (!step.done) return;
      making.shift();
      const mesh = new THREE.Mesh(step.value, material);
      mesh.renderOrder = -30;
      group.add(mesh);
    },
  };
}
