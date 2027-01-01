/**
 * Where the growing wonders stand (2026-12-31; data/wonders.ts BedDef): the lamp-flowers in the meadows, the shining fungi at the feet of the oaks. Worked out from the land's own plan, a chunk
 * at a time and always the same: on ground that is neither road nor floor nor water, not too steep, clear of whatever stands there and of a horror's court. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { createRng } from '../../core/rng';
import { WORLD } from '../../data/tuning';
import type { BedDef } from '../../data/wonders';
import { standingWater } from '../../world/marsh';
import { chunkContent } from '../../world/chunks';
import { contactsOf, edgeDistance } from '../../world/groundContact';
import { worldLayout } from '../../world/placements';
import { roadShare } from '../../world/regionPlan';
import { padDistance } from '../../world/sitePads';
import { inDungeon, surface } from '../../world/terrain';
import { chunkOf, regionAt } from '../../world/worldMap';

export interface Spot extends V3 {
  yaw: number;
  size: number;
  seed: number; // 0..1
  bed: number; // which of its chunk's beds it is of
  out: number; // from the foot of what it grows by (its trunk), the way it faces, radians; and `r`, that foot's radius
  r: number;
  foot: { x: number; z: number }; // the middle of its bed, or of that trunk
}

const between = (r: number, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * r;
/** The number of a chunk, for its own chances. */
const chanceOf = (cx: number, cz: number, salt: number): number => ((cx + 2048) * 4096 + (cz + 2048)) ^ salt;

/** What stands in chunk (cx, cz) of a kind of growing thing; `salt` tells one kind from another. */
export function spotsOf(def: BedDef, cx: number, cz: number, salt: number): readonly Spot[] {
  const [x0, z0, size] = [cx * WORLD.chunk, cz * WORLD.chunk, WORLD.chunk];
  if (regionAt(x0 + size / 2, z0 + size / 2)?.id !== def.region) return [];
  const rng = createRng(chanceOf(cx, cz, salt));
  rng();
  const content = chunkContent(cx, cz);
  const solid = contactsOf(content.props);
  const pads = worldLayout().chunk(cx, cz).pads.filter((p) => !p.grows);
  const courts = worldLayout().arenas.filter((a) => Math.hypot(a.x - x0, a.z - z0) < a.radius + size * 2);
  const free = (x: number, z: number, room: number): boolean => {
    if (chunkOf(x) !== cx || chunkOf(z) !== cz || inDungeon(x, z)) return false;
    const y = surface(x, z);
    if (y < WORLD.seaLevel + 0.35 || Math.max(Math.abs(surface(x + 0.7, z) - y), Math.abs(surface(x, z + 0.7) - y)) > 0.42) return false;
    if (y < (standingWater(x, z) ?? -Infinity) + 0.06) return false; // (nor in a pool)
    if (roadShare(content.roads, x, z) > 0.02) return false;
    if (pads.some((p) => padDistance(p, x, z) < room)) return false;
    if (courts.some((a) => Math.hypot(a.x - x, a.z - z) < a.radius + 2)) return false;
    return solid.every((c) => edgeDistance(c, x, z) > room);
  };
  const out: Spot[] = [];
  const stand = (x: number, z: number, s: number, bed: number, a: number, m: { x: number; z: number; r: number }): void => void out.push({ x, y: surface(x, z) - 0.03, z, yaw: rng() * Math.PI * 2, size: s, seed: rng(), bed, out: a, r: m.r, foot: m });
  const middles: { x: number; z: number; r: number }[] = [];
  if (def.at === 'open') {
    for (let n = Math.floor(def.beds + rng()), k = 0; k < n; k++) middles.push({ x: x0 + rng() * size, z: z0 + rng() * size, r: 0 });
  } else {
    for (const p of content.props) if ((p.kind === 'tree' || p.kind === 'pine') && p.h > 3 && rng() < def.beds) middles.push({ x: p.x, z: p.z, r: Math.max(0.2, solid.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < 0.05)?.hx ?? 0.3) });
  }
  middles.forEach((m, bed) => {
    const many = Math.round(between(rng(), def.count));
    const turn = rng() * Math.PI * 2;
    for (let k = 0; k < many; k++) {
      // (a troop at a tree's foot keeps to one side of it)
      const a = def.troop && def.at === 'trunk' ? turn + (k % 2 ? 1 : -1) * (0.15 + 0.3 * k) * (0.7 + 0.6 * rng()) : turn + k * 2.39996;
      const r = def.at === 'open' ? def.spread * Math.sqrt((k + (def.troop ? 0 : 0.4)) / many) * (0.8 + 0.4 * rng()) : m.r + 0.12 + def.spread * rng() * rng();
      const [x, z] = [m.x + Math.cos(a) * r, m.z + Math.sin(a) * r];
      const s = def.troop ? between(Math.pow(1 - k / many, 1.4) * (0.75 + 0.25 * rng()), def.size) : between(rng(), def.size) * (def.at === 'open' ? 1 - (0.25 * k) / many : 1);
      if (free(x, z, def.at === 'open' ? 0.45 : 0.04)) stand(x, z, s, bed, a, m);
    }
  });
  return out;
}

/** The chunks within `near` metres of (x, z). */
export function chunksWithin(x: number, z: number, near: number): readonly (readonly [number, number])[] {
  const out: (readonly [number, number])[] = [];
  for (let cx = chunkOf(x - near); cx <= chunkOf(x + near); cx++) for (let cz = chunkOf(z - near); cz <= chunkOf(z + near); cz++) out.push([cx, cz]);
  return out;
}
