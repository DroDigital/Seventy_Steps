/** Blood on the ground (render/bloodPools.ts): thousands of marks lie, and only those that can still be seen are drawn (docs/IMPACT.md "What a fight costs"). */

import * as THREE from 'three';
import { expect, it } from 'vitest';
import { GORE_FX } from '../src/data/gore';
import { createBloodPools, type BloodMark } from '../src/render/bloodPools';

const mark = (x: number, life: number): BloodMark => ({ x, z: 0, size: 0.1, color: [0.4, 0.05, 0.02], wet: true, kind: 0, yaw: 0, grow: 0.1, life });
const xs = (mesh: THREE.InstancedMesh): number[] => Array.from({ length: mesh.count }, (_, i) => mesh.instanceMatrix.array[i * 16 + 12]);
const pools = (): ReturnType<typeof createBloodPools> => createBloodPools(new THREE.Scene(), () => 0);

it('what has dried away is drawn no more, and its place is taken by what falls next', () => {
  const p = pools();
  for (const [x, life] of [[1, 5], [2, 50], [3, 5], [4, 20], [5, 5]]) p.lay(mark(x, life), 0);
  p.update(4);
  expect(xs(p.mesh)).toEqual([1, 2, 3, 4, 5]);
  p.update(6);
  expect(xs(p.mesh), 'the last has gone from the end of the batch').toEqual([1, 2, 3, 4]);
  for (const x of [6, 7, 8]) p.lay(mark(x, 50), 6);
  p.update(6);
  expect(xs(p.mesh), 'two in the places of what had gone, one after the rest').toEqual([6, 2, 7, 4, 8]);
  p.update(100);
  expect(p.mesh.count, 'and an hour after the fight nothing is').toBe(0);
  p.lay(mark(9, 5), 100);
  expect(xs(p.mesh)).toEqual([9]);
});

it('a mark whose life is over is put outside the picture by its corners, wherever in the batch it is', () => {
  expect((pools().mesh.material as THREE.ShaderMaterial).vertexShader).toMatch(/gl_Position = vAge < 1\.0 \?/);
});

it('when there is no more room the oldest gives way', () => {
  const p = pools();
  for (let i = 0; i < GORE_FX.pools; i++) p.lay(mark(i, 1000), i * 0.001);
  p.lay(mark(-1, 1000), 10);
  p.lay(mark(-2, 1000), 10);
  expect(p.mesh.count).toBe(GORE_FX.pools);
  expect(xs(p.mesh).slice(0, 3)).toEqual([-1, -2, 2]);
});

it('blood taken away with the Gore setting leaves the rings on the water', () => {
  const p = pools();
  p.lay(mark(1, 50), 0);
  p.lay({ ...mark(2, 50), kind: 2, y: 0 }, 0);
  p.lay(mark(3, 50), 0);
  p.clearBlood();
  p.update(1);
  expect(p.mesh.count).toBe(2);
  p.lay(mark(4, 50), 1);
  expect(xs(p.mesh)).toEqual([4, 2]);
});
