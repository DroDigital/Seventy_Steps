/**
 * Where the points of interest stand (round 61; data/pois.ts, planned in world/poiPlan.ts as part of each region's plan): by region,
 * by id, and the nearest to a point. The plans are pure and built once, as the map's art and the named places already build them.
 */

import { poiDef } from '../data/pois';
import { REGIONS } from '../data/regions';
import { regionPlan } from './regionPlan';
import type { XZ } from '../core/geom';
import type { PoiSite } from './poiPlan';

export type { PoiSite } from './poiPlan';

const NONE: readonly PoiSite[] = [];

/** The points of interest of a region, resolved on its land. */
export function poiSitesOf(region: string): readonly PoiSite[] {
  const def = REGIONS.find((r) => r.id === region);
  return def ? regionPlan(def).pois : NONE;
}

/** One of them, by its id. */
export function poiSite(id: string): PoiSite | undefined {
  const def = poiDef(id);
  return def && poiSitesOf(def.region).find((s) => s.def.id === id);
}

/** Every point of interest of the given regions (all of them by default). */
export const allPoiSites = (regions?: readonly string[]): PoiSite[] => REGIONS.filter((r) => !regions || regions.includes(r.id)).flatMap((r) => poiSitesOf(r.id));

/** A spot of a place, given in its own frame (metres out of its front, metres to its left), and the way the place looks. */
export function placeSpot(poi: string, [out, left]: readonly [out: number, left: number]): (XZ & { yaw: number }) | undefined {
  const site = poiSite(poi);
  if (!site) return undefined;
  const [sin, cos] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  return { x: site.x + sin * out - cos * left, z: site.z + cos * out + sin * left, yaw: site.yaw };
}
