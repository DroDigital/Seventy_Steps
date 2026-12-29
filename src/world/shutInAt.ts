/**
 * Where the people shut in are once the world is made (2026-12-27): the house their region's plan gave each (world/shutInPlan.ts).
 * Pure: no Three.js.
 */

import { REGIONS, type RegionDef } from '../data/regions';
import { shutIn } from '../data/shutIns';
import { houseHalf } from './houseAddons';
import { regionPlan } from './regionPlan';
import type { ShutInSpot } from './shutInPlan';

export type { ShutInSpot };

/** The house `id` is shut up in, or undefined for anyone else. */
export function shutInSpot(id: string): ShutInSpot | undefined {
  const who = shutIn(id);
  const region = who && REGIONS.find((r) => r.id === who.region);
  return region ? regionPlan(region).shutIns.find((s) => s.id === id) : undefined;
}

/** The ground feet have worn bare before such a house, in metres: along its front to either side of the door, as far out as the step reaches; and on from there the way that leads up to it. And about a thing one of them sends for: past its ring of chalk, where the stranger who drew that went round it (render/errandFigures.ts). */
const TRODDEN = { front: 2.5, deep: 1.3, way: 1.1, long: 5, ring: 1.4 } as const;
/** ...and about whoever waits at a place and has not gone from the spot for a long while (2026-12-29: weeds grew through the seat Alice keeps free, and before her lantern). */
const WORN = 1.25;

/** Whether (x, z) is on the bare ground before a lit door of `region`, or round somebody who waits there, or about a thing sent for, or within `margin` of it: nothing has grown there that would hide the sign, the lantern or the light under the door, or a thing no taller than the grass (render/groundCover.ts, nearGrass.ts). */
export function trodden(region: RegionDef, x: number, z: number, margin = 0): boolean {
  const { shutIns, people, pois } = regionPlan(region);
  if (people.some((p) => Math.hypot(x - p.x, z - p.z) < WORN + margin)) return true;
  if (pois.some(({ errand }) => errand && Math.hypot(x - errand.x, z - errand.z) < TRODDEN.ring + margin)) return true;
  return shutIns.some(({ house }) => {
    const [dx, dz] = [x - house.x, z - house.z];
    if (Math.abs(dx) > 20 || Math.abs(dz) > 20) return false;
    const [s, k] = [Math.sin(house.yaw), Math.cos(house.yaw)];
    const [along, out] = [Math.abs(dx * k - dz * s), dx * s + dz * k - houseHalf(house)[1]];
    return out > -0.5 && ((along < TRODDEN.front + margin && out < TRODDEN.deep + margin) || (along < TRODDEN.way + margin && out < TRODDEN.long + margin));
  });
}
