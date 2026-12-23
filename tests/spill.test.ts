import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { layers, pool, trail } from '../src/render/spill';

/** The faces of a geometry: their upward normals and areas. */
function faces(g: THREE.BufferGeometry): { up: number; area: number }[] {
  const [p, i] = [g.getAttribute('position'), g.getIndex()!];
  const at = (k: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(p, i.getX(k));
  return Array.from({ length: i.count / 3 }, (_, t) => {
    const n = at(t * 3 + 1).sub(at(t * 3)).cross(at(t * 3 + 2).sub(at(t * 3)));
    return { up: n.y / (n.length() || 1), area: n.length() / 2 };
  });
}

describe('what is spilt on a floor (2026-12-22: discs laid through one another fought for one plane)', () => {
  it('a pool is one skin: it faces up all over, reaches the end of each runnel, and runs out to the floor', () => {
    const lobes = [{ x: 1.2, z: 0.2, r: 0.6 }, { x: -0.4, z: -0.8, r: 0.5 }];
    const g = pool(1.4, 1, lobes, 0.05);
    for (const f of faces(g)) if (f.area > 1e-9) expect(f.up).toBeGreaterThan(0);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    expect(max.x).toBeCloseTo(1.8, 1);
    expect(min.z).toBeCloseTo(-1.3, 1);
    expect(min.y).toBe(0);
    expect(max.y).toBeCloseTo(0.05);
  });

  it('a trail is one ribbon, facing up, its ends at the floor', () => {
    const g = trail([[0, 0, 0.2], [1, 0.3, 0.8], [2, 0.1, 0.6], [3, 0, 0.1]], 0.04);
    for (const f of faces(g)) if (f.area > 1e-9) expect(f.up).toBeGreaterThan(0);
    g.computeBoundingBox();
    expect(g.boundingBox!.max.y).toBeCloseTo(0.04);
    expect(g.boundingBox!.min.y).toBe(0);
  });

  it('a leaf lies on as many as were let fall under it', () => {
    expect(layers([{ x: 0, z: 0, r: 0.2 }, { x: 0.3, z: 0, r: 0.2 }, { x: 5, z: 0, r: 0.2 }, { x: 0.1, z: 0.1, r: 0.2 }])).toEqual([0, 1, 0, 2]);
  });
});
