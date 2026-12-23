/**
 * The coast is no trap (2026-12-23, an audit): a body may fall from a headland to the strand below it, and what will not be climbed (systems/rockWall.ts) would hold it
 * there. Every realm's coast is flooded outward from its land in half-metre steps, each taken only if it can be walked back: what the flood does not come to
 * may be a ledge of a few strides over the water, and no more.
 */
import { describe, expect, it } from 'vitest';
import { LANDLESS, REGIONS, type RegionDef } from '../src/data/regions';
import { ground, standable } from '../src/world/terrain';
import { realmAt, regionRect } from '../src/world/worldMap';

const STEP = 0.5;
const RISE = (0.62 / 0.35) * STEP; // what a body climbs in one (rockWall.ts CLIMB over AHEAD)
const OUT = 70; // metres past the border looked at
const LEDGE = 12; // square metres of ground with no way up from it that may stay
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** The pockets of a realm's coast that no step leads up from, each by its area and its middle; and how much coast there is. */
function pockets(r: RegionDef): { coast: number; cut: { area: number; x: number; z: number }[] } {
  const q = regionRect(r);
  const [nx, nz] = [Math.round((q.x1 - q.x0 + 2 * OUT) / STEP), Math.round((q.z1 - q.z0 + 2 * OUT) / STEP)];
  const height = new Float32Array(nx * nz).fill(NaN);
  const [seen, todo]: [Uint8Array, number[]] = [new Uint8Array(nx * nz), []];
  let coast = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const [x, z, k] = [q.x0 - OUT + i * STEP, q.z0 - OUT + j * STEP, j * nx + i];
    const inland = Math.min(x - q.x0, q.x1 - x, z - q.z0, q.z1 - z);
    if (inland >= 0) {
      if (inland > 1) continue;
      height[k] = ground(x, z);
      seen[k] = 1;
      todo.push(k);
    } else if (realmAt(x, z)?.id === r.id && standable(x, z)) {
      height[k] = ground(x, z);
      coast++;
    }
  }
  const beside = (k: number, each: (m: number) => void): void => {
    const [i, j] = [k % nx, Math.floor(k / nx)];
    for (const [a, b] of WAYS) if (i + a >= 0 && j + b >= 0 && i + a < nx && j + b < nz && !Number.isNaN(height[(j + b) * nx + i + a]!)) each((j + b) * nx + i + a);
  };
  while (todo.length) {
    const k = todo.pop()!;
    beside(k, (m) => {
      if (seen[m] || height[k]! - height[m]! > RISE) return;
      seen[m] = 1;
      todo.push(m);
    });
  }
  const cut: { area: number; x: number; z: number }[] = [];
  for (let from = 0; from < height.length; from++) {
    if (Number.isNaN(height[from]!) || seen[from]) continue;
    let [n, sx, sz] = [0, 0, 0];
    const list = [from];
    seen[from] = 1;
    while (list.length) {
      const k = list.pop()!;
      [n, sx, sz] = [n + 1, sx + (k % nx), sz + Math.floor(k / nx)];
      beside(k, (m) => {
        if (seen[m]) return;
        seen[m] = 1;
        list.push(m);
      });
    }
    cut.push({ area: n * STEP * STEP, x: q.x0 - OUT + (sx / n) * STEP, z: q.z0 - OUT + (sz / n) * STEP });
  }
  return { coast: coast * STEP * STEP, cut };
}

describe('every beach has a way back up to the land', () => {
  it.each(REGIONS.filter((r) => !LANDLESS.has(r.id)).map((r) => [r.id, r] as const))('%s', (_, r) => {
    const { coast, cut } = pockets(r);
    expect(coast).toBeGreaterThan(5000);
    expect(cut.filter((p) => p.area > LEDGE).map((p) => `${p.area.toFixed(0)} m² at ${p.x.toFixed(0)},${p.z.toFixed(0)}`)).toEqual([]);
  });
});
