/**
 * What sits on the head of one who is out of their mind (2027-01-02, docs/AFFLICTION_LOOKS.md §4; *Nyarlathotep*: "shadows more grotesque than I can tell came out and squatted on the heads of those who moved"): a hunched dark thing, its knees up and its long fingers
 * about the brow, as the one in Fuseli's picture sits on the sleeper. It is drawn by shaders/squatter.ts, turned to whoever looks. One draw for all of them, and none while nobody is mad. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { SQUATTER_FRAG, SQUATTER_VERT } from '../shaders/squatter';
import { worldUniforms } from '../worldMaterial';

export interface Squatters {
  begin(): void;
  /** One on the head at `at`: `size` metres, `much` (0..1) of it come, `seed` its own. */
  sit(at: V3, size: number, much: number, seed: number): void;
  finish(): void;
}

export function createSquatters(parent: THREE.Object3D): Squatters {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  let room = 8;
  let at!: THREE.InstancedBufferAttribute;
  let how!: THREE.InstancedBufferAttribute;
  const grow = (n: number): void => {
    const old = [at, how];
    [at, how] = [0, 1].map((_, i) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
      if (old[i]) (a.array as Float32Array).set(old[i]!.array as Float32Array);
      return a;
    }) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
    geo.dispose();
    geo.setAttribute('aAt', at);
    geo.setAttribute('aHow', how);
    room = n;
  };
  grow(room);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...worldUniforms }, vertexShader: SQUATTER_VERT, fragmentShader: SQUATTER_FRAG, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.name = 'ail:squatter';
  parent.add(mesh);
  let n = 0;
  return {
    begin() { n = 0; },
    sit(p, size, much, seed) {
      if (n >= room) grow(room * 2);
      at.setXYZW(n, p.x, p.y, p.z, size);
      how.setXYZW(n, much, seed, 0, 0);
      n++;
    },
    finish() {
      mesh.visible = n > 0;
      geo.instanceCount = n;
      if (n) at.needsUpdate = how.needsUpdate = true;
    },
  };
}
