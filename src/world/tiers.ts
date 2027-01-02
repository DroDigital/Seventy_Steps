/**
 * The open world's floors over floors, as the collision world tells them (storeys.ts `Tiers`; 2026-12-31): asked of whichever dungeon's plan a point lies in. Pure.
 */

import type { V3 } from '../core/geom';
import { STOREY } from '../data/storeyTuning';
import type { DungeonLayout } from './dungeonKit';
import { worldLayout } from './placements';
import { anyStoreys, storeysOf, type Storeys, type Tiers } from './storeys';
import { surface } from './terrain';
import { chunkOf } from './worldMap';

/** The many-floored dungeon whose plan (x, z) lies in, if any. */
function planAt(x: number, z: number): Storeys | null {
  if (!anyStoreys()) return null;
  for (const d of worldLayout().chunk(chunkOf(x), chunkOf(z)).dungeons) {
    const s = storeysOf(d);
    if (s && x >= d.rect.x0 && x <= d.rect.x1 && z >= d.rect.z0 && z <= d.rect.z1) return s;
  }
  return null;
}

const meets = (d: DungeonLayout, x0: number, z0: number, x1: number, z1: number): boolean => d.rect.x0 <= x1 && d.rect.x1 >= x0 && d.rect.z0 <= z1 && d.rect.z1 >= z0;

/** The underside of what is over a point: a deck, a roof, and over a buried room the land. */
function over(x: number, z: number, y: number): number {
  const s = planAt(x, z);
  if (!s) return Infinity;
  const ceiling = s.ceilingAt(x, z, y);
  if (ceiling < Infinity || s.cut(x, z)) return ceiling;
  const land = surface(x, z);
  return land > y ? land : Infinity;
}

/** Floors at (x, z) that lie between two heights, the land's among them. */
function floorsIn(x: number, z: number, low: number, high: number): number {
  const s = planAt(x, z);
  if (!s) return 0;
  let n = 0;
  for (const f of s.floorsAt(x, z)) if (f > low && f <= high) n++;
  if (!s.cut(x, z)) {
    const land = surface(x, z);
    if (land > low && land <= high) n++;
  }
  return n;
}

export const TIERS: Tiers = {
  at: (x, z) => planAt(x, z) !== null,
  near(x0, z0, x1, z1) {
    if (!anyStoreys()) return false;
    for (let cx = chunkOf(x0); cx <= chunkOf(x1); cx++) {
      for (let cz = chunkOf(z0); cz <= chunkOf(z1); cz++) {
        if (worldLayout().chunk(cx, cz).dungeons.some((d) => storeysOf(d) && meets(d, x0, z0, x1, z1))) return true;
      }
    }
    return false;
  },
  over,
  between(a: V3, b: V3) {
    const [low, high] = a.y <= b.y ? [a, b] : [b, a];
    const head = low.y + STOREY.head;
    if (high.y <= head) return 0;
    const [mine, theirs] = [planAt(low.x, low.z), planAt(high.x, high.z)];
    const [below, above] = [mine?.roomAt(low.x, low.z, low.y), theirs?.roomAt(high.x, high.z, high.y)];
    if (below && below === above) return 0; // one tall chamber: a gallery hears its floor
    // Under a roof that ends beneath the other's feet, or on a floor that begins over the one's head: a floor is between. Else a stair's height joins them.
    if (over(low.x, low.z, low.y) > high.y + STOREY.step && floorsIn(high.x, high.z, head, high.y - STOREY.step) === 0) return above && !below ? 1 : 0;
    const n = Math.max(floorsIn(low.x, low.z, head, high.y + STOREY.step), floorsIn(high.x, high.z, head, high.y + STOREY.step));
    return Math.min(2, Math.max(1, n));
  },
};
