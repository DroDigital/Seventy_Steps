import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import { landHeight } from '../src/world/land';
import { worldLayout } from '../src/world/placements';
import { ground, surface } from '../src/world/terrain';
import { regionRect, TILE } from '../src/world/worldMap';

describe('terrain', () => {
  it('is continuous across region borders', () => {
    // hub | arkham at x = 0, hub | vermont at z = TILE, vermont | innsmouth at x = TILE
    // (2026-11-29: the realms' relief climbs steeper than it did, so a tenth of a metre's step is asked to stay under a tenth of a metre)
    for (let t = 8; t < TILE; t += 8) {
      expect(Math.abs(landHeight(-0.05, t) - landHeight(0.05, t))).toBeLessThan(0.1);
      expect(Math.abs(landHeight(t, TILE - 0.05) - landHeight(t, TILE + 0.05))).toBeLessThan(0.1);
      expect(Math.abs(landHeight(TILE - 0.05, TILE + t) - landHeight(TILE + 0.05, TILE + t))).toBeLessThan(0.1);
    }
  });

  it('stays above the sea on land, and sinks to the sea floor off the coast', () => {
    for (const r of REGIONS) {
      const rc = regionRect(r);
      for (let x = rc.x0 + 2; x < rc.x1; x += 16) for (let z = rc.z0 + 2; z < rc.z1; z += 16) expect(surface(x, z), `${r.id} ${x},${z}`).toBeGreaterThan(WORLD.seaLevel + 0.5);
    }
    for (let x = 32; x < 512; x += 16) expect(landHeight(x, -WORLD.chunk + 2), `${x}`).toBeLessThan(WORLD.seaFloor + 0.5); // south of the hub (2026-12-22: past its coast, by the end of the ring about the land)
    expect(landHeight(5000, 5000)).toBe(WORLD.seaFloor);
  });

  it('rises in hills where the realms have them, and keeps the towns level', async () => {
    const { RELIEF } = await import('../src/data/relief');
    const { REGION_LAYOUTS } = await import('../src/data/regionFeatures');
    for (const r of REGIONS) {
      const p = RELIEF[r.id];
      if (!p || p.hills < 10) continue;
      const rc = regionRect(r);
      let [lo, hi] = [Infinity, -Infinity];
      for (let x = rc.x0 + 16; x < rc.x1; x += 16) for (let z = rc.z0 + 16; z < rc.z1; z += 16) {
        const h = landHeight(x, z);
        [lo, hi] = [Math.min(lo, h), Math.max(hi, h)];
      }
      expect(hi - lo, r.id).toBeGreaterThan(p.hills * 0.5);
      for (const t of REGION_LAYOUTS[r.id]?.towns ?? []) {
        const [cx, cz] = [rc.x0 + t.at[0], rc.z0 + t.at[1]];
        const near = [[0, 0], [t.radius * 0.4, 0], [0, t.radius * 0.4], [-t.radius * 0.4, 0], [0, -t.radius * 0.4]].map(([dx, dz]) => landHeight(cx + dx, cz + dz));
        expect(Math.max(...near) - Math.min(...near), `${r.id} town at ${t.at}`).toBeLessThan(r.biome.amp * 2 + p.hills * 0.25);
      }
    }
  });

  it('lies flat under Elder Signs and arenas', () => {
    const w = worldLayout();
    for (const s of w.signs.filter((x) => x.region === 'arkham' && x.id !== 'arkham_witch')) {
      for (const [dx, dz] of [[0, 0], [2, 1], [-3, 2]]) expect(ground(s.x + dx, s.z + dz)).toBeCloseTo(s.y, 5);
    }
    const a = w.arenas.find((x) => x.bosses.includes('cthulhu'))!;
    for (const [dx, dz] of [[0, 0], [30, 10], [-20, -35]]) expect(ground(a.x + dx, a.z + dz)).toBeCloseTo(a.y, 5);
  });
});
