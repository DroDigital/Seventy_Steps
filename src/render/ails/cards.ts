/**
 * Upright cards for what an affliction sets in the air about a body (2027-01-02, docs/AFFLICTION_LOOKS.md §4): the thing that squats on a head (squatter.ts), the smoke of one who died of fire (reek.ts). Each kind is one draw of as many as there are this
 * frame, told of by eight numbers each, and none while there are none. The shaders turn them to whoever looks. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { worldUniforms } from '../worldMaterial';

export interface Cards {
  begin(): void;
  /** One at `p`: `size` metres, `much` (0..1) of it there, `seed` its own. */
  add(p: V3, size: number, much: number, seed: number): void;
  finish(): void;
}

export function createCards(parent: THREE.Object3D, name: string, vertexShader: string, fragmentShader: string, how: Pick<THREE.ShaderMaterialParameters, 'depthWrite'> = {}): Cards {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  let room = 8;
  let at!: THREE.InstancedBufferAttribute;
  let of!: THREE.InstancedBufferAttribute;
  const grow = (n: number): void => {
    const old = [at, of];
    [at, of] = [0, 1].map((_, i) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
      if (old[i]) (a.array as Float32Array).set(old[i]!.array as Float32Array);
      return a;
    }) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
    geo.dispose();
    geo.setAttribute('aAt', at);
    geo.setAttribute('aHow', of);
    room = n;
  };
  grow(room);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...worldUniforms }, vertexShader, fragmentShader, side: THREE.DoubleSide, ...how }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.name = name;
  parent.add(mesh);
  let n = 0;
  return {
    begin() { n = 0; },
    add(p, size, much, seed) {
      if (n >= room) grow(room * 2);
      at.setXYZW(n, p.x, p.y, p.z, size);
      of.setXYZW(n, much, seed, 0, 0);
      n++;
    },
    finish() {
      mesh.visible = n > 0;
      geo.instanceCount = n;
      if (n) at.needsUpdate = of.needsUpdate = true;
    },
  };
}
