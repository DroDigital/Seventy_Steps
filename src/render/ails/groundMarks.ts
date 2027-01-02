/**
 * What an affliction leaves on the ground where its body stood or went (2027-01-02, docs/AFFLICTION_LOOKS.md §4): rime, soot and bile, as flat marks in one draw that are laid along the slope of the ground, spread, and are gone after their time. (Blood is render/bloodPools.ts's.)
 * None is drawn while there is none. Render only.
 */

import * as THREE from 'three';
import { AIL_GROUND } from '../../data/ailLook';
import { LAYERS } from '../groundLayers';
import { AIL_GROUND_FRAG, AIL_GROUND_VERT } from '../shaders/ailGround';
import { worldUniforms } from '../worldMaterial';

export type AilMark = keyof typeof AIL_GROUND.kinds;
const KINDS = Object.keys(AIL_GROUND.kinds) as AilMark[];

export interface AilMarks {
  /** One at (x, z), `size` metres across when it has spread. */
  lay(kind: AilMark, x: number, z: number, size: number, time: number): void;
  update(time: number): void;
}

const LIFT = 0.018; // metres over the ground

export function createAilMarks(parent: THREE.Object3D, ground: (x: number, z: number) => number): AilMarks {
  const room = AIL_GROUND.most;
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mark = new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const which = new THREE.InstancedBufferAttribute(new Float32Array(room), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aMark', mark);
  geo.setAttribute('aKind', which);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uTime: { value: 0 } }, vertexShader: AIL_GROUND_VERT, fragmentShader: AIL_GROUND_FRAG, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5,
  });
  const mesh = new THREE.InstancedMesh(geo, material, room);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;
  mesh.renderOrder = LAYERS.ailed;
  mesh.name = 'ail:ground';
  parent.add(mesh);
  const ends = new Float32Array(room).fill(-Infinity);
  let next = 0;
  let last = -Infinity; // when the last of them is gone
  const [m4, q, turn, up, Y] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
  const [at, size3] = [new THREE.Vector3(), new THREE.Vector3()];
  return {
    lay(kind, x, z, size, time) {
      const { spreads, lasts } = AIL_GROUND.kinds[kind];
      const e = 0.35 * Math.max(0.3, size); // the slope, read over the mark's own breadth
      up.set(ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)).normalize();
      q.setFromUnitVectors(Y, up).multiply(turn.setFromAxisAngle(Y, Math.random() * Math.PI * 2));
      m4.compose(at.set(x, ground(x, z) + LIFT, z), q, size3.set(size, 1, size));
      mesh.setMatrixAt(next, m4);
      const life = lasts * (0.8 + 0.4 * Math.random());
      mark.setXYZW(next, time, spreads, life, Math.random());
      which.setX(next, KINDS.indexOf(kind));
      ends[next] = time + life;
      last = Math.max(last, ends[next]!);
      next = (next + 1) % room;
      mesh.count = Math.max(mesh.count, next || room);
      mesh.instanceMatrix.needsUpdate = mark.needsUpdate = which.needsUpdate = true;
    },
    update(time) {
      material.uniforms.uTime!.value = time;
      mesh.visible = time < last;
      if (!mesh.visible) mesh.count = next = 0;
    },
  };
}
