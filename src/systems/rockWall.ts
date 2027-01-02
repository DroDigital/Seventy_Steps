/**
 * The rock of the coast as a wall (2026-12-22). Feet follow the ground wherever it goes, up a hillside as along a road; but past the land's border the
 * ground may stand up sheer (world/coast.ts: the flank of a headland beside a beach, a block of it fallen on the strand), and a body that walked at it was
 * lifted up it in a stride. A step that would climb such rock is not taken: the body goes along it instead, as along any wall. Pure: no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import { inDungeon } from '../world/terrain';
import { regionAt } from '../world/worldMap';
import type { Game } from './components';

const AHEAD = 0.35; // metres looked ahead along a step
const CLIMB = 0.62; // metres the ground may rise in that: sixty degrees

/** Takes back what of the step from `was` to `at` would climb the rock. */
export function stopAtRock(g: Game, was: V3, at: V3): void {
  if (regionAt(at.x, at.z) || inDungeon(at.x, at.z, at.y)) return;
  const [dx, dz] = [at.x - was.x, at.z - was.z];
  const climbs = (x: number, z: number): boolean => {
    const n = Math.hypot(x, z);
    if (n < 1e-6) return false;
    const k = Math.max(1, AHEAD / n);
    return g.world.ground(was.x + x * k, was.z + z * k, was.y) - was.y > CLIMB || g.world.ground(was.x + x, was.z + z, was.y) - was.y > CLIMB;
  };
  if (!climbs(dx, dz)) return;
  const to: XZ = !climbs(dx, 0) ? { x: at.x, z: was.z } : !climbs(0, dz) ? { x: was.x, z: at.z } : was;
  [at.x, at.z] = [to.x, to.z];
}
