/**
 * 2026-12-15: a perched critter sits on its prop as it is drawn, not over it (render/perches.ts). Every prop's pieces stand
 * `PROP_DROP` under its plan and its top is shaped, so a crow put at the planned top stood 15 to 40 cm over a headstone, a rock
 * or a cross, sat in a roof, or on the air beside a bough. For a sample of every realm's perches, the drawn prop is built as
 * propMeshes builds it and the critter's feet are found on its top: a face facing up (by its drawn normals) within 2 cm under them,
 * nothing solid of the prop just over them (no seat on an underside or under a bough), and a perching bird up off the ground.
 */

import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { CRITTERS } from '../src/data/fauna';
import { REGIONS } from '../src/data/regions';
import { isStand, STAND_IDS, standDef } from '../src/data/stands';
import { loadFlora } from '../src/render/floraData';
import { housePieces } from '../src/render/houseMesh';
import { loadModels } from '../src/render/modelKit';
import { PERCH, perchOf } from '../src/render/perches';
import { PROP_DROP } from '../src/world/propDrop';
import { propPieces } from '../src/render/propShapes';
import { settleOnLand } from '../src/render/propSettle';
import { chunkContent } from '../src/world/chunks';
import { nestsOf, PERCH_UP, type Nest } from '../src/world/haunts';
import { surface } from '../src/world/terrain';
import { chunkOf, regionRect } from '../src/world/worldMap';

const GREY = [0.5, 0.5, 0.5] as const;

/** What is drawn of `p` straight over and under (x, z): the height of the highest face facing up (by its drawn normals) at or below
 *  `y`, and the lowest solid face of any kind over `y` (leaves aside). */
function drawnAt(n: Nest, region: string, y: number): { seat: number; over: number } {
  const p = n.on!;
  const pieces = p.kind === 'house' ? housePieces(p, GREY, region) : propPieces(p, GREY, region);
  const put = pieces.map((q) => q.geo?.rotateY(p.yaw).translate(p.x, p.y - PROP_DROP, p.z));
  settleOnLand(put, p, surface);
  let [seat, over] = [-Infinity, Infinity];
  const [a, b, c, e1, e2, nor, sum] = Array.from({ length: 7 }, () => new THREE.Vector3());
  put.forEach((g, at) => {
    if (!g) return;
    const leaf = pieces[at].mat === 'leaf' || pieces[at].mat === 'foliage';
    const pos = g.getAttribute('position');
    const normal = g.getAttribute('normal');
    const idx = g.getIndex();
    const count = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const v = [0, 1, 2].map((k) => (idx ? idx.getX(i + k) : i + k));
      a.fromBufferAttribute(pos, v[0]);
      b.fromBufferAttribute(pos, v[1]);
      c.fromBufferAttribute(pos, v[2]);
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(d) < 1e-12) continue;
      const l1 = ((b.z - c.z) * (n.x - c.x) + (c.x - b.x) * (n.z - c.z)) / d;
      const l2 = ((c.z - a.z) * (n.x - c.x) + (a.x - c.x) * (n.z - c.z)) / d;
      const l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      const h = l1 * a.y + l2 * b.y + l3 * c.y;
      nor.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
      if (normal) {
        sum.fromBufferAttribute(normal, v[0]).add(e1.fromBufferAttribute(normal, v[1])).add(e2.fromBufferAttribute(normal, v[2]));
        if (sum.dot(nor) < 0) nor.negate();
      }
      const faces = leaf ? Math.abs(nor.y) : nor.y;
      if (h <= y && faces > 0 && h > seat) seat = h;
      if (!leaf && h > y + 0.02 && h < over) over = h;
    }
  });
  return { seat, over };
}

describe('what was sculpted', () => {
  it('is nobody\'s perch: to the land\'s plan it is a stump or a rock, and it is drawn as neither', () => { // (2027-01-02: two herons of Innsmouth stood in the air beside its cedars)
    let [stood, sitting] = [0, 0];
    for (const id of new Set(STAND_IDS.filter((s) => 'solid' in standDef(s)).map((s) => standDef(s).realm))) {
      const rect = regionRect(REGIONS.find((r) => r.id === id)!);
      for (let cx = chunkOf(rect.x0); cx < chunkOf(rect.x1); cx++) for (let cz = chunkOf(rect.z0); cz < chunkOf(rect.z1); cz++) {
        stood += chunkContent(cx, cz).props.filter((p) => isStand(p.form)).length;
        for (const n of nestsOf(cx, cz)) {
          if (!n.on) continue;
          sitting++;
          expect(isStand(n.on.form), `${n.critter} on ${n.on.form} at ${n.x}, ${n.z}`).toBe(false);
        }
      }
    }
    expect(stood).toBeGreaterThan(300);
    expect(sitting).toBeGreaterThan(300);
  });
});

describe('perched critters sit on what is drawn', () => {
  beforeAll(async () => {
    await Promise.all([loadModels(), loadFlora()]);
  });

  it('every sampled perch stands on its drawn prop', () => {
    const gaps: string[] = [];
    let [seen, bare] = [0, 0];
    for (const r of REGIONS) {
      const rect = regionRect(r);
      let k = 0;
      for (let cx = chunkOf(rect.x0); cx < chunkOf(rect.x1) && k < 30; cx++) {
        for (let cz = chunkOf(rect.z0); cz < chunkOf(rect.z1) && k < 30; cz++) {
          for (const n of nestsOf(cx, cz)) {
            if (!n.on || k >= 30) continue;
            k++;
            const m = perchOf(n, r.id);
            if (!m) { // nothing of it that will bear one: no bird, and none in the air (a pointed stone; 2027-01-01)
              bare++;
              continue;
            }
            const { seat, over } = drawnAt(m, r.id, m.y + 0.005);
            const where = `${r.id} ${n.critter} on ${n.on.kind} at (${m.x.toFixed(1)}, ${m.y.toFixed(2)}, ${m.z.toFixed(1)})`;
            if (!(m.y - seat <= 0.02)) gaps.push(`${where}: ${(m.y - seat).toFixed(2)} m over the top facing up under it`);
            if (over < m.y + PERCH.clear) gaps.push(`${where}: under the prop, ${(over - m.y).toFixed(2)} m over it`);
            if (CRITTERS[n.critter].habit === 'perch' && m.y - surface(m.x, m.z) < PERCH_UP) gaps.push(`${where}: on the ground`);
          }
        }
      }
      seen += k;
    }
    expect(seen).toBeGreaterThan(100);
    expect(bare / seen).toBeLessThan(0.02);
    expect(gaps).toEqual([]);
  }, 120_000);
});
