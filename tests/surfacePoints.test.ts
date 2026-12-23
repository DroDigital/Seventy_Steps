import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { eachPoint, type Box6 } from '../src/render/surfacePoints';

const pointsOf = (g: THREE.BufferGeometry, step: number, within?: Box6): THREE.Vector3[] => {
  const out: THREE.Vector3[] = [];
  eachPoint(g, step, (at, n) => { for (let i = 0; i < n; i += 3) out.push(new THREE.Vector3(at[i], at[i + 1], at[i + 2])); }, within);
  return out;
};

describe('a geometry walked over (roomLedger.ts, torchWay.ts)', () => {
  it('leaves no place on its faces farther from a point than the step, with an index or without', () => {
    const g = new THREE.BoxGeometry(1.3, 0.4, 0.9);
    for (const of of [g, g.toNonIndexed()]) {
      const points = pointsOf(of, 0.1);
      for (let i = 0; i < 400; i++) { // places all over it
        const [u, v, side] = [((i * 0.754877) % 1) - 0.5, ((i * 0.56984) % 1) - 0.5, i % 6];
        const p = [new THREE.Vector3(1.3 * u, 0.4 * v, 0.45), new THREE.Vector3(1.3 * u, 0.4 * v, -0.45), new THREE.Vector3(0.65, 0.4 * u, 0.9 * v), new THREE.Vector3(-0.65, 0.4 * u, 0.9 * v), new THREE.Vector3(1.3 * u, 0.2, 0.9 * v), new THREE.Vector3(1.3 * u, -0.2, 0.9 * v)][side]!;
        expect(Math.min(...points.map((q) => q.distanceTo(p))), `${p.toArray()}`).toBeLessThan(0.1);
      }
    }
  });

  it('gives a triangle smaller than the step as one point, its middle', () => {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.03, 0, 0, 0, 0.03, 0], 3));
    expect(pointsOf(g, 0.1).map((p) => p.toArray().map((x) => +x.toFixed(4)))).toEqual([[0.01, 0.01, 0]]);
  });

  it('walks no triangle that lies wholly out of the box asked for', () => {
    const [near, far] = [new THREE.PlaneGeometry(1, 1), new THREE.PlaneGeometry(1, 1).translate(5, 0, 0)];
    const box: Box6 = [-1, -1, -1, 1, 1, 1];
    expect(pointsOf(near, 0.1, box)).toEqual(pointsOf(near, 0.1));
    expect(pointsOf(far, 0.1, box)).toEqual([]);
  });

  it('stops when it is told that that is enough', () => {
    const g = new THREE.PlaneGeometry(10, 10);
    let blocks = 0;
    eachPoint(g, 0.05, () => ++blocks === 2);
    expect(blocks).toBe(2);
    expect(pointsOf(g, 0.05).length).toBeGreaterThan(20_000);
  });
});
