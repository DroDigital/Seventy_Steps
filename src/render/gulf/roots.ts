/**
 * The roots of the wood about the last flights (2027-01-02; data/gulf.ts): thick as towers, their upper ends lost in the dark, "the phosphorescence of strange fungi" on them. One sculpture, many sizes. They are
 * seen only from half way down, and are there from the first step: their program is made in the dark before the veil lifts, whether the sculpture has come by then or not. Render only.
 */

import * as THREE from 'three';
import { GULF, shownAt } from '../../data/gulf';
import { ROOT_FRAG, ROOT_VERT } from '../shaders/gulf';
import { sculptGeometry, sculptOf } from '../wonders/sculpts';
import { pointless } from './batch';
import type { GulfFrame, GulfUniforms } from './index';
import type { GulfPlan } from './places';

export function createRoots(group: THREE.Object3D, shared: GulfUniforms, plan: GulfPlan): { update(f: GulfFrame): void } {
  const all = plan.roots.length + 1; // (the first has no size: it is what is drawn of them for the card to have them before they are seen)
  const seen = new THREE.InstancedBufferAttribute(new Float32Array(all), 1);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...shared, uSkin: { value: null as THREE.Texture | null }, uFade: { value: 62 }, uFungi: { value: new THREE.Vector3(...GULF.roots.fungi) } },
    vertexShader: ROOT_VERT, fragmentShader: ROOT_FRAG,
  });
  const mesh = new THREE.InstancedMesh(pointless(), material, all);
  mesh.frustumCulled = false;
  mesh.renderOrder = -25;
  mesh.visible = false;
  group.add(mesh);
  let come = false;

  /** Their sculpture is put on them, once it has been read. */
  function dress(): boolean {
    const sculpt = sculptOf('oak_root');
    if (!sculpt) return false;
    material.uniforms.uSkin!.value = sculpt.skin;
    mesh.geometry = sculptGeometry(sculpt.lods[0]!);
    mesh.geometry.setAttribute('aSeen', seen);
    const [at, turn, place, size, lean] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Euler()];
    mesh.setMatrixAt(0, at.makeScale(0, 0, 0));
    plan.roots.forEach((r, i) => {
      const k = r.size / sculpt.height;
      turn.setFromEuler(lean.set(r.lean, r.yaw, r.lean * 0.7, 'YXZ'));
      mesh.setMatrixAt(i + 1, at.compose(place.set(r.x, r.y, r.z), turn, size.set(k * 0.92, k, k * 0.92)));
    });
    return true;
  }
  return {
    update({ share, wants }) {
      if (!(come ||= dress())) return;
      const there = shownAt(GULF.roots.shown, share), shown = there > 0.01;
      mesh.visible = wants(mesh) || shown;
      mesh.count = shown ? all : 1;
      seen.array.fill(there);
      seen.needsUpdate = true;
    },
  };
}
