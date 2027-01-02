/**
 * 2027-01-02, the trodden ways through the snow (render/snowTrail.ts): what went along a road and not a field of dents. The same road always has the same marks, all of them on the road, none deeper than
 * the snow; they lie along the way it goes; and long stretches of it are blown full.
 */
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { SNOW } from '../src/data/snowTuning';
import { leftAt, marksOf } from '../src/render/snowTrail';
import type { Press } from '../src/render/snowField';
import { regionPlan } from '../src/world/regionPlan';
import { segmentDistance } from '../src/world/roads';

const roads = SNOW.trails.realms.flatMap((id) => regionPlan(REGIONS.find((r) => r.id === id)!).roads.slice(0, 4));
const middle = (m: Press): { x: number; z: number } => ({ x: (m.x0 + m.x1) / 2, z: (m.z0 + m.z1) / 2 });
/** The marks of a road's first pieces, each with the piece it was made for. */
const along = (road: (typeof roads)[number]): { m: Press; i: number }[] => {
  let from = 0;
  return road.pts.slice(0, 7).flatMap((a, i) => {
    const b = road.pts[i + 1];
    if (!b) return [];
    const made = marksOf(road.pts, i, from, road.width / 2, 0.37);
    from += Math.hypot(b.x - a.x, b.z - a.z);
    return made.map((m) => ({ m, i }));
  });
};

describe('a trodden way', () => {
  it('is the same road whenever it is asked for', () => {
    for (const road of roads) expect(along(road).map(({ m }) => [m.x0, m.z0])).toEqual(along(road).map(({ m }) => [m.x0, m.z0]));
  });

  it('has its marks on the road, and no deeper than snow lies', () => {
    expect(roads.length).toBeGreaterThan(0);
    for (const road of roads) for (const { m, i } of along(road)) {
      const { x, z } = middle(m);
      const near = [i - 1, i, i + 1].filter((k) => road.pts[k] && road.pts[k + 1]).map((k) => segmentDistance(x, z, road.pts[k]!, road.pts[k + 1]!));
      expect(Math.min(...near)).toBeLessThan(road.width / 2 + 0.6); // (a bend is rounded off)
      const deep = typeof m.depth === 'number' ? m.depth : m.depth(x, z);
      expect(deep).toBeGreaterThanOrEqual(0);
      expect(deep).toBeLessThan(0.1);
    }
  });

  it('is blown full in long stretches, and between them is not', () => {
    const road = roads[0]!;
    let [full, open, turns, last] = [0, 0, 0, false];
    for (const [i, a] of road.pts.entries()) {
      const b = road.pts[i + 1];
      if (!b) break;
      const long = Math.hypot(b.x - a.x, b.z - a.z);
      for (let s = 0; s < long; s += 0.5) {
        const left = leftAt(a.x + ((b.x - a.x) * s) / long, a.z + ((b.z - a.z) * s) / long) > 0.3;
        if (left) open++;
        else full++;
        if (left !== last) turns++;
        last = left;
      }
    }
    expect(full).toBeGreaterThan((full + open) * 0.15);
    expect(open).toBeGreaterThan((full + open) * 0.25);
    expect((full + open) / 2 / Math.max(1, turns)).toBeGreaterThan(1); // (metres from one to the other, on the whole: no flicker of prints)
  });
});
