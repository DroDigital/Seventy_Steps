/**
 * 2026-12-15: a perched critter sits on its prop as it is drawn, not over it (render/perches.ts). Every prop's pieces stand
 * `PROP_DROP` under its plan and its top is shaped, so a crow put at the planned top stood 15 to 40 cm over a headstone, a rock
 * or a cross, sat in a roof, or on the air beside a bough. For a sample of every realm's perches, the drawn prop is built as
 * propMeshes builds it and the critter's feet are found on its top: nothing of it under them more than 2 cm down, none over them.
 */

import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { loadFlora } from '../src/render/floraData';
import { housePieces } from '../src/render/houseMesh';
import { loadModels } from '../src/render/modelKit';
import { perchOf } from '../src/render/perches';
import { PROP_DROP } from '../src/render/propMeshes';
import { propPieces } from '../src/render/propShapes';
import { settleOnLand } from '../src/render/propSettle';
import { nestsOf, type Nest } from '../src/world/haunts';
import { surface } from '../src/world/terrain';
import { chunkOf, regionRect } from '../src/world/worldMap';

const GREY = [0.5, 0.5, 0.5] as const;

/** The highest drawn face of `p` straight under (x, z), at or below `y`; -Infinity if none. */
function drawnUnder(n: Nest, region: string, y: number): number {
  const p = n.on!;
  const pieces = p.kind === 'house' ? housePieces(p, GREY, region) : propPieces(p, GREY, region);
  const put = pieces.map((q) => q.geo?.rotateY(p.yaw).translate(p.x, p.y - PROP_DROP, p.z));
  settleOnLand(put, p, surface);
  let best = -Infinity;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const g of put) {
    if (!g) continue;
    const pos = g.getAttribute('position');
    const idx = g.getIndex();
    const count = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const [i0, i1, i2] = idx ? [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)] : [i, i + 1, i + 2];
      [a, b, c].forEach((v, k) => v.fromBufferAttribute(pos, [i0, i1, i2][k]));
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(d) < 1e-12) continue;
      const l1 = ((b.z - c.z) * (n.x - c.x) + (c.x - b.x) * (n.z - c.z)) / d;
      const l2 = ((c.z - a.z) * (n.x - c.x) + (a.x - c.x) * (n.z - c.z)) / d;
      const l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      const h = l1 * a.y + l2 * b.y + l3 * c.y;
      if (h <= y && h > best) best = h;
    }
  }
  return best;
}

describe('perched critters sit on what is drawn', () => {
  beforeAll(async () => {
    await Promise.all([loadModels(), loadFlora()]);
  });

  it('every sampled perch stands on its drawn prop', () => {
    const gaps: string[] = [];
    let seen = 0;
    for (const r of REGIONS) {
      const rect = regionRect(r);
      let k = 0;
      for (let cx = chunkOf(rect.x0); cx < chunkOf(rect.x1) && k < 30; cx++) {
        for (let cz = chunkOf(rect.z0); cz < chunkOf(rect.z1) && k < 30; cz++) {
          for (const n of nestsOf(cx, cz)) {
            if (!n.on || k >= 30) continue;
            k++;
            const m = perchOf(n, r.id);
            const gap = m.y - drawnUnder(m, r.id, m.y + 0.005);
            if (!(gap <= 0.02)) gaps.push(`${r.id} ${n.critter} on ${n.on.kind} at (${m.x.toFixed(1)}, ${m.z.toFixed(1)}): ${gap.toFixed(2)} m`);
          }
        }
      }
      seen += k;
    }
    expect(seen).toBeGreaterThan(100);
    expect(gaps).toEqual([]);
  }, 120_000);
});
