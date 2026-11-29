/**
 * The thickets about the dungeons (round 13; moved out of regionPlan.ts on 2026-11-28, which had grown past its three hundred lines). Pure: no Three.js.
 */

import type { Rng } from '../core/rng';
import type { PropKind, RegionDef } from '../data/regions';
import type { Occupancy } from './occupancy';
import { worldLayout } from './placements';
import { makeProp, type Prop } from './props';
import { DIRS } from './worldMap';

/**
 * A thicket about every dungeon of the region (round 13): two loose rows of the biome's trees and
 * rocks round its heaped walls, leaving the way to its mouth open, so it is come upon, not seen
 * across a field.
 */
export function thickets(region: RegionDef, rng: Rng, occ: Occupancy, roadClear: (x: number, z: number, m: number) => boolean, props: Prop[]): void {
  const kinds = (Object.entries(region.biome.props) as [PropKind, number][]).filter(([k]) => k === 'tree' || k === 'rock' || k === 'monolith');
  const pool: [PropKind, number][] = kinds.length ? kinds : [['rock', 1]];
  const total = pool.reduce((s, [, n]) => s + n, 0);
  for (const d of worldLayout().dungeons) {
    const L = d.layout;
    if (L.region !== region.id || L.def.sealed) continue;
    const door = L.doors.find((x) => x.b === null);
    const n = door ? DIRS[door.side] : { x: 0, z: 0 };
    for (const off of [7, 11]) {
      const r = { x0: L.rect.x0 - off, z0: L.rect.z0 - off, x1: L.rect.x1 + off, z1: L.rect.z1 + off };
      const per = 2 * (r.x1 - r.x0 + r.z1 - r.z0);
      for (let t = rng() * 4; t < per; t += 3.5 + rng() * 3) {
        let [x, z] = [0, 0];
        const w = r.x1 - r.x0;
        const h = r.z1 - r.z0;
        if (t < w) [x, z] = [r.x0 + t, r.z0];
        else if (t < w + h) [x, z] = [r.x1, r.z0 + t - w];
        else if (t < 2 * w + h) [x, z] = [r.x1 - (t - w - h), r.z1];
        else [x, z] = [r.x0, r.z1 - (t - 2 * w - h)];
        [x, z] = [x + (rng() - 0.5) * 3, z + (rng() - 0.5) * 3];
        if (door) {
          const [dx, dz] = [x - door.x, z - door.z];
          const ahead = dx * n.x + dz * n.z;
          if (ahead > -2 && Math.abs(dx * n.z - dz * n.x) < 8 + ahead * 0.4) continue; // the way in stays open
        }
        if (!occ.free(x, z) || !roadClear(x, z, 2)) continue;
        let roll = rng() * total;
        const kind = pool.find(([, wt]) => (roll -= wt) < 0)?.[0] ?? pool[0][0];
        props.push(makeProp(kind, x, z, rng));
        occ.disk(x, z, 2, true);
      }
    }
  }
}
