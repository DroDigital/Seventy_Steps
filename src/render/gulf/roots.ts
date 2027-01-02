/** The roots of the wood about the last flights (2027-01-02; data/gulf.ts): thick as towers, their upper ends lost in the dark, "the phosphorescence of strange fungi" on them. One sculpture, many sizes. Render only. */

import * as THREE from 'three';
import { GULF, shownAt } from '../../data/gulf';
import { ROOT_FRAG, ROOT_VERT } from '../shaders/gulf';
import { sculptGeometry, sculptOf } from '../wonders/sculpts';
import type { GulfFrame, GulfUniforms } from './index';
import type { GulfPlan } from './places';

export function createRoots(group: THREE.Object3D, shared: GulfUniforms, plan: GulfPlan): { update(f: GulfFrame): void } {
  let meshes: THREE.InstancedMesh[] | null = null;
  const seen = new THREE.InstancedBufferAttribute(new Float32Array(plan.roots.length), 1);
  function make(): THREE.InstancedMesh[] | null {
    const sculpt = sculptOf('oak_root');
    if (!sculpt) return null;
    const material = new THREE.ShaderMaterial({
      uniforms: { ...shared, uSkin: { value: sculpt.skin }, uFade: { value: 62 }, uFungi: { value: new THREE.Vector3(...GULF.roots.fungi) } },
      vertexShader: ROOT_VERT, fragmentShader: ROOT_FRAG,
    });
    const geo = sculptGeometry(sculpt.lods[0]!);
    geo.setAttribute('aSeen', seen);
    const mesh = new THREE.InstancedMesh(geo, material, plan.roots.length);
    const [at, turn, place, size, lean] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Euler()];
    plan.roots.forEach((r, i) => {
      const k = r.size / sculpt.height;
      turn.setFromEuler(lean.set(r.lean, r.yaw, r.lean * 0.7, 'YXZ'));
      mesh.setMatrixAt(i, at.compose(place.set(r.x, r.y, r.z), turn, size.set(k * 0.92, k, k * 0.92)));
    });
    mesh.frustumCulled = false;
    mesh.renderOrder = -25;
    group.add(mesh);
    return [mesh];
  }
  return {
    update({ share }) {
      const there = shownAt(GULF.roots.shown, share);
      if (there > 0) meshes ??= make();
      if (!meshes) return;
      for (const m of meshes) m.visible = there > 0.01;
      plan.roots.forEach((_, i) => seen.setX(i, there));
      seen.needsUpdate = true;
    },
  };
}
