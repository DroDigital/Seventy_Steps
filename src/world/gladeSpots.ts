/**
 * Where a planted realm's glades would be (2027-01-01; docs/FLORA.md, "Planting a realm"; data/plantings.ts `Glades`): one to a square of the land, for some of them. Whether the ground is fit for it is asked
 * afterwards (world/plantSheet.ts); the groves keep off it either way (world/groves.ts). Pure.
 */

import { hash2 } from '../core/rng';
import type { Glades } from '../data/plantings';

export interface Glade {
  readonly x: number;
  readonly z: number;
  readonly r: number;
  /** The way in: the bearing its rim is open on. */
  readonly way: number;
  /** 0..1, its own. */
  readonly seed: number;
}

/** Where square (i, j) of a realm would have its glade, if its ground were fit for one; `n`: where else it is looked for there, the how-manieth time. */
export function gladeSpot(g: Glades, i: number, j: number, n = 0): Glade | null {
  if (hash2(i, j, 611) >= g.share) return null;
  const more = n * 50;
  const r = g.radius[0] + (g.radius[1] - g.radius[0]) * hash2(i, j, 613 + more);
  const room = g.every - 2 * (r + g.deep);
  return { x: i * g.every + r + g.deep + room * hash2(i, j, 617 + more), z: j * g.every + r + g.deep + room * hash2(i, j, 619 + more), r, way: hash2(i, j, 631) * Math.PI * 2, seed: hash2(i, j, 641) };
}
