/**
 * Ice that shoots up out of the ground about the feet of one who freezes (2027-01-02, docs/AFFLICTION_LOOKS.md §4): a ring of spikes that lean away from them, up in a breath, and there where they stood when they have gone on, until it has melted. One draw for all
 * of it, and none while there is none. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { AIL_ICE } from '../../data/ailLook';
import { CRYSTAL_FRAG, GROUND_ICE_VERT } from '../shaders/ailGrowths';
import { worldUniforms } from '../worldMaterial';
import { clusterShape } from './shapes';

export interface GroundIce {
  /** About `foot`, whose body is `radius` metres thick, `k` times a man's measure. */
  shoot(foot: V3, radius: number, k: number, time: number): void;
  update(time: number): void;
}

export function createGroundIce(parent: THREE.Object3D, ground: (x: number, z: number) => number): GroundIce {
  const room = AIL_ICE.most;
  const geo = new THREE.InstancedBufferGeometry();
  const shape = clusterShape(4);
  geo.setAttribute('aShape', shape.getAttribute('aShape'));
  geo.setIndex(shape.index);
  const [at, when] = [0, 1].map(() => new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4).setUsage(THREE.DynamicDrawUsage)) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  geo.setAttribute('aAt', at);
  geo.setAttribute('aWhen', when);
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, uTime: { value: 0 } }, vertexShader: GROUND_ICE_VERT, fragmentShader: CRYSTAL_FRAG, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.name = 'ail:groundIce';
  parent.add(mesh);
  let next = 0;
  let last = -Infinity; // when the last of it is gone
  return {
    shoot(foot, radius, k, time) {
      const turn = Math.random() * Math.PI * 2;
      for (let i = 0; i < AIL_ICE.spikes; i++) {
        const a = turn + ((i + 0.5 * Math.random()) / AIL_ICE.spikes) * Math.PI * 2;
        const out = radius * (0.85 + 0.5 * Math.random()) + 0.12 * k;
        const [x, z] = [foot.x + Math.sin(a) * out, foot.z + Math.cos(a) * out];
        const life = AIL_ICE.stands * (0.7 + 0.6 * Math.random());
        at.setXYZW(next, x, ground(x, z), z, (AIL_ICE.tall[0] + (AIL_ICE.tall[1] - AIL_ICE.tall[0]) * Math.random() ** 2) * k);
        when.setXYZW(next, time + 0.05 * Math.random(), life, a, Math.random());
        last = Math.max(last, time + life + 0.1);
        next = (next + 1) % room;
        geo.instanceCount = Math.max(geo.instanceCount, next || room);
      }
      at.needsUpdate = when.needsUpdate = true;
    },
    update(time) {
      material.uniforms.uTime!.value = time;
      mesh.visible = time < last;
      if (!mesh.visible) geo.instanceCount = next = 0;
    },
  };
}
