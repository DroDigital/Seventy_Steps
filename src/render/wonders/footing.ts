/**
 * Where a wonder that goes over the ground may go (2026-12-31): how much room there is about a place, asked of the walls and stones the simulation itself has there, and whether the land bears
 * it (no water, no room under a roof, no horror's court, no cliff). It reads the world and writes none of it. Pure: no Three.js.
 */

import { WORLD } from '../../data/tuning';
import { colliderGap, type CollisionWorld } from '../../world/colliders';
import { worldLayout } from '../../world/placements';
import { inDungeon, surface } from '../../world/terrain';
import { regionAt } from '../../world/worldMap';

export type Solids = Pick<CollisionWorld, 'near' | 'colliders' | 'off'>;

export interface Gap {
  /** Metres to the nearest thing that stands there (0: within it), `reach` if nothing is so near. */
  room: number;
  /** The way out from what stands near, the nearest the strongest: no longer than 1. */
  x: number;
  z: number;
}

const gap: Gap = { room: 0, x: 0, z: 0 };
const STEP = 0.35; // metres either side by which the way out is felt for

/** How much room there is at (x, z), looked for `reach` metres about. The answer is one thing, written over at the next asking. */
export function gapAt(w: Solids, x: number, z: number, reach: number): Gap {
  [gap.room, gap.x, gap.z] = [reach, 0, 0];
  const ask = (list: Iterable<Parameters<typeof colliderGap>[0]>): void => {
    for (const c of list) {
      if (w.off.has(c)) continue;
      const d = colliderGap(c, x, z);
      if (d >= reach) continue;
      gap.room = Math.min(gap.room, d);
      const k = 1 - Math.max(0, d) / reach;
      gap.x += k * (colliderGap(c, x + STEP, z) - colliderGap(c, x - STEP, z));
      gap.z += k * (colliderGap(c, x, z + STEP) - colliderGap(c, x, z - STEP));
    }
  };
  if (w.near) ask(w.near(x - reach, z - reach, x + reach, z + reach));
  ask(w.colliders);
  const long = Math.hypot(gap.x, gap.z);
  if (long > 1) [gap.x, gap.z] = [gap.x / long, gap.z / long];
  return gap;
}

/** Whether the land at (x, z) is `region`'s and bears something that walks: dry, open to the sky, not steeper than `steep` metres to a metre, and `court` metres clear of a horror's court. */
export function bears(region: string, x: number, z: number, court: number, steep = 0.55): boolean {
  if (regionAt(x, z)?.id !== region || inDungeon(x, z)) return false;
  const y = surface(x, z);
  if (y < WORLD.seaLevel + 0.3) return false;
  if (Math.max(Math.abs(surface(x + 1, z) - y), Math.abs(surface(x, z + 1) - y)) > steep) return false;
  return !worldLayout().arenas.some((a) => Math.hypot(a.x - x, a.z - z) < a.radius + court);
}
