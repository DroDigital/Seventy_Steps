/** The gulf's rock drawn (2027-01-02): the world's edge and the cavern's crag, laid up a little at a time when one first comes on to the stairs. Render only. */

import * as THREE from 'three';
import { STONE_FRAG, STONE_VERT } from '../shaders/gulf';
import { createTexture } from '../worldMaterial';
import { beforeSeen } from './arrival';
import { pointless } from './batch';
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
  const all = [cragGeometry(plan), edgeGeometry(plan)].map((job) => { // (each is there from the first, with nothing in it, so that its program is made in the dark before the veil lifts)
    const mesh = new THREE.Mesh(pointless(), material);
    mesh.renderOrder = -30;
    mesh.visible = false;
    group.add(mesh);
    return { job, mesh };
  });
  /** The next step of it; false when all of it stands. */
  function lay(): boolean {
    const next = all.find(({ mesh }) => !mesh.visible);
    if (!next) return false;
    const step = next.job.next();
    if (step.done) {
      next.mesh.geometry = step.value;
      next.mesh.visible = true;
    }
    return true;
  }
  beforeSeen(() => { // what is left of it is laid in the dark, all at once: a page that is put away draws no frames, and it would have come up in sight when one came back to it
    while (lay());
  });
  return {
    update({ wants }) {
      for (const { mesh } of all) if (mesh.visible) mesh.frustumCulled = !wants(mesh); // (drawn once wherever one looks, or its hundred thousand points would go to the card as one turns to it)
      lay();
    },
  };
}
