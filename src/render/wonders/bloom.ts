/**
 * The sculpted flower's head (2027-01-01; tools/wonders/bake.py; shaders/lampFlower.ts), which two wonders wear: upon a stalk it is a lamp-flower's (lampFlowers.ts), and broadened and doubled, lying
 * on the sea, it is a lotos (lotos.ts). And the batch they are drawn in. Render only.
 */

import * as THREE from 'three';
import { LAMP_BLOOM_FRAG, LAMP_BLOOM_VERT, PETALS_MOST } from '../shaders/lampFlower';
import { worldUniforms } from '../worldMaterial';
import type { Sculpt } from './sculpts';

/** What is drawn of them: a geometry, and what is told of each flower: where it stands and its size; its turn, how far it is open, how it leans; its lamp, its chance, how brightly it burns, how far it is up. */
export interface BloomBatch {
  put(at: readonly [number, number, number, number], way: readonly [number, number, number, number], tint: readonly [number, number, number, number]): void;
  begin(): void;
  end(): void;
}

export function bloomBatch(scene: THREE.Object3D, geo: THREE.InstancedBufferGeometry, skin: THREE.ShaderMaterial, capacity: number): BloomBatch {
  const told = ['aAt', 'aWay', 'aTint'].map((name) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  }) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  geo.instanceCount = 0;
  const mesh = new THREE.Mesh(geo, skin);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  let count = 0;
  return {
    begin: () => void (count = 0),
    put(at, way, tint) {
      if (count >= capacity) return;
      told[0].setXYZW(count, ...at);
      told[1].setXYZW(count, ...way);
      told[2].setXYZW(count, ...tint);
      count++;
    },
    end() {
      geo.instanceCount = count;
      mesh.visible = count > 0;
      if (count) for (const a of told) a.needsUpdate = true;
    },
  };
}

/** Its skin, and its petals laid out as the baker told of them: the longest is `petal` of the flower's size. `broad`: how much wider they are than they were sculpted; `afloat`: it lies on the water, with no stalk. */
export function bloomMaterial(from: Sculpt, uTints: THREE.IUniform, { petal, broad = 1, afloat = false }: { petal: number; broad?: number; afloat?: boolean }): THREE.ShaderMaterial {
  const petals = from.told.petals ?? [];
  const long = Math.max(...petals.map((p) => p.long));
  const of = (k: number): (typeof petals)[number] => petals[k] ?? petals[0]!;
  return new THREE.ShaderMaterial({
    defines: afloat ? { AFLOAT: 1 } : {},
    uniforms: {
      ...worldUniforms, uTints, uPicture: { value: from.skin },
      uPetals: { value: Array.from({ length: PETALS_MOST }, (_, k) => new THREE.Vector4(of(k).turn, of(k).long, of(k).rise[1], of(k).rise[2])) },
      uFeet: { value: Array.from({ length: PETALS_MOST }, (_, k) => new THREE.Vector2(of(k).ring, of(k).rise[0])) },
      uHead: { value: new THREE.Vector4(petal / long, afloat ? 0 : (0.07 * petal) / long, from.told.foot ?? 0.04, broad) },
    },
    vertexShader: LAMP_BLOOM_VERT, fragmentShader: LAMP_BLOOM_FRAG, side: THREE.DoubleSide,
  });
}
