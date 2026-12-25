import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { memberGeometry } from '../src/render/vaults/member';
import type { Rib } from '../src/render/vaults/shape';

/**
 * A member of a raised roof is seen from below, from beside and from the far side of the hall, and its material draws one side of a face
 * (2026-12-25: the flanges of the iron ones looked inward, and one saw through them). Every face of a straight one must be met by its
 * front by a ray that comes at it from outside.
 */
describe('the members of a raised roof', () => {
  const kinds: Rib['of'][] = ['stone', 'timber', 'iron'];
  it.each(kinds)('%s: is a closed body whose faces all look outward', (of) => {
    const lines: Rib[] = [
      { pts: [[-3, 0, 8], [3, 0, 8]], wide: 0.6, deep: 0.5, of },
      { pts: [[2, 5, 6], [2, 5, 11]], wide: 0.4, deep: 0.6, of },
      { pts: [[0, -4, 7], [0, 0, 11], [0, 4, 7]], wide: 0.3, deep: 0.4, of },
    ];
    for (const rib of lines) {
      const mesh = new THREE.Mesh(memberGeometry(rib), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      const mid = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
      let met = 0;
      for (let i = 0; i < 400; i++) {
        const [t, y] = [i * 2.399963, 1 - (2 * (i + 0.5)) / 400]; // from all round it, evenly
        const eye = new THREE.Vector3(Math.cos(t) * Math.sqrt(1 - y * y), y, Math.sin(t) * Math.sqrt(1 - y * y)).multiplyScalar(20).add(mid);
        const to = new THREE.Vector3((Math.sin(i * 7.13) * 1.4), Math.sin(i * 3.7) * 1.4, Math.cos(i * 5.31) * 1.4).add(mid);
        const dir = to.sub(eye).normalize();
        const hit = new THREE.Raycaster(eye, dir).intersectObject(mesh)[0];
        if (!hit) continue;
        met++;
        expect(hit.face!.normal.dot(dir), `${of}, face at ${hit.point.toArray().map((v) => v.toFixed(2)).join(',')}`).toBeLessThan(1e-6);
      }
      expect(met).toBeGreaterThan(20);
    }
  });
});
