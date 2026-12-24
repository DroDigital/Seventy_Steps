/**
 * Which realms a point's ground is made of, and how much of each: a realm whole within its own land and fading over `WORLD.blend` metres either side of
 * a border, so that no height leaps there. Read by the bare land (land.ts) and by its edge (coast.ts). Pure.
 */

import { REGIONS, type RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import { chunkKey, regionRect, regionsNearChunk, type Rect } from './worldMap';

export const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface Near {
  region: RegionDef;
  rect: Rect;
  seed: number;
}

const near = new Map<number, readonly Near[]>();

/** Regions whose terrain reaches into this chunk, cached per chunk. */
export function nearOf(cx: number, cz: number): readonly Near[] {
  const key = chunkKey(cx, cz);
  let list = near.get(key);
  if (!list) {
    list = regionsNearChunk(cx, cz, WORLD.blend).map((region) => ({ region, rect: regionRect(region), seed: WORLD.seed + REGIONS.indexOf(region) * 101 }));
    near.set(key, list);
  }
  return list;
}

/** How much a region owns (x, z): 1 inside, 0.5 on its border, fading over WORLD.blend either side. */
export function shareOf(r: Rect, x: number, z: number): number {
  const b = WORLD.blend;
  const s = (d: number): number => smoothstep(-b, b, d);
  return s(x - r.x0) * s(r.x1 - x) * s(z - r.z0) * s(r.z1 - z);
}
