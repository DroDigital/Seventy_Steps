/**
 * The University Library's shelves to the ceiling (render/lore/wakingALibrary.ts `bookWall`): a case has a back. They had none (2026-12-23): the lit panelling of the wall
 * showed between dark books in slivers thinner than a pixel, and the whole wall shimmered as one walked, seen across a room. It is laid on the wall as relief is, a
 * piece of its own (`bookBack`): one that stands a centimetre and a half before a wall of another matter, and is not brought forward, is a fault to tests/rayAudit.ts.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bookBack, bookWall } from '../src/render/lore/wakingALibrary';

describe('a run of shelves', () => {
  it.each([[2.1, 1.68, 0.3], [2, 2, 0.18], [1.6, 5, 0.16], [1.4, 2.85, 0.14]] as const)('%f m wide, %f m high, %f m deep: no wall is seen between its books', (len, high, deep) => {
    const { wood, books } = bookWall(0, len, 1, 1 + high, deep, 7);
    const all = [wood, books, bookBack(0, len, 1, 1 + high)].map((g) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
    const ray = new THREE.Raycaster();
    const through: string[] = [];
    for (let s = -len / 2 + 0.013; s < len / 2; s += 0.037) for (let y = 1.011; y < 1 + high; y += 0.043) {
      ray.set(new THREE.Vector3(s, y, 1), new THREE.Vector3(0, 0, -1));
      ray.far = 1 - 0.002; // (to a hair before the wall itself)
      if (!ray.intersectObjects(all).length) through.push(`${s.toFixed(2)},${y.toFixed(2)}`);
    }
    expect(through).toEqual([]);
  });

  it('its back is behind its books and before the face of the wall, and no face of it lies in one of the shelves', () => {
    const [{ wood, books }, back] = [bookWall(0, 2, 0, 2, 0.16, 3), bookBack(0, 2, 0, 2)];
    for (const g of [books, back, wood]) g.computeBoundingBox();
    const [b, w] = [back.boundingBox!, wood.boundingBox!];
    expect(b.min.z).toBeGreaterThan(0.024); // (before the frame of a niche in the wall behind it, which stands 2.4 cm proud: the catalogue's has them, and the board lay among its mouldings)
    expect(books.boundingBox!.min.z).toBeGreaterThan(b.max.z);
    expect(b.min.y).toBeGreaterThan(w.min.y + 0.005); // (its foot lay in the plane of the lowest shelf's underside, which is seen from below)
    expect(b.min.y).toBeLessThan(w.min.y + 0.035); // ...and ends within that shelf
    expect(books.boundingBox!.max.z).toBeLessThan(0.16); // (no spine stands out past the shelves' edge)
  });
});
