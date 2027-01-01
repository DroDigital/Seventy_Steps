/** The solids a chunk's colliders are, as one closed mesh (render/colliderMesh.ts): what a thing broken off comes to rest on (render/debris.ts). */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { colliderMesh, solidOf } from '../src/render/colliderMesh';
import { toBoxFrame, type Collider } from '../src/world/colliders';

const WALL: Collider = { kind: 'box', min: { x: 5, y: 0, z: -1 }, max: { x: 6, y: 3, z: 1 } };
const SLAB: Collider = { kind: 'obox', x: 5.5, z: 0, hx: 0.5, hz: 1, yaw: 0.6, y0: 0, y1: 3 };
const PILLAR: Collider = { kind: 'cylinder', x: 5.5, z: 0, radius: 0.5, y0: 0, y1: 3 };
const SOLIDS: readonly [string, Collider][] = [['a box', WALL], ['a turned box', SLAB], ['a round pillar', PILLAR]];

describe('the colliders\' solids', () => {
  it.each(SOLIDS)('are closed and look outwards, for %s', (_, c) => {
    const { corners, faces } = solidOf(c);
    const mid = [0, 1, 2].map((a) => corners.filter((_, i) => i % 3 === a).reduce((s, v) => s + v, 0) / (corners.length / 3));
    expect(faces.length % 3).toBe(0);
    for (let f = 0; f < faces.length; f += 3) {
      const [a, b, d] = [0, 1, 2].map((k) => new THREE.Vector3(corners[faces[f + k] * 3], corners[faces[f + k] * 3 + 1], corners[faces[f + k] * 3 + 2]));
      const normal = b.clone().sub(a).cross(d.clone().sub(a));
      const out = a.clone().add(b).add(d).divideScalar(3).sub(new THREE.Vector3(...mid));
      expect(normal.dot(out), `triangle ${f / 3}`).toBeGreaterThan(0);
    }
  });

  it('a turned box stands where the collision puts it', () => {
    const { corners } = solidOf(SLAB);
    for (let i = 0; i < corners.length; i += 3) {
      const at = toBoxFrame(SLAB as Extract<Collider, { kind: 'obox' }>, corners[i], corners[i + 2]);
      expect(Math.abs(at.x)).toBeCloseTo(0.5, 5);
      expect(Math.abs(at.z)).toBeCloseTo(1, 5);
    }
  });

  it('are one mesh a chunk, and none where nothing stands', () => {
    expect(colliderMesh([])).toBeNull();
    const mesh = colliderMesh([WALL, SLAB, PILLAR])!;
    expect((mesh.geometry.index?.count ?? 0) / 3).toBe(12 + 12 + 28);
    expect(Math.max(...mesh.geometry.index!.array)).toBeLessThan(mesh.geometry.getAttribute('position').count);
  });
});
