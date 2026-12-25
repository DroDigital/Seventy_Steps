/**
 * Where a secret stands on the land (data/pois.ts `at`): the feature of the region's plan it belongs at, a town's named building, or a spot
 * found on the land (the strand a stride or two over the water, a cliff's flat brow over a drop, a clearing broad enough for a maze), and
 * the way it looks: to the nearest road, out of its building's door, inland from the water or the drop behind it, out of a maze's mouth.
 * What a scene is raised on (world/scenePlan.ts) and what is planned about it (world/poiPlan.ts) ask it here. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { COAST } from '../data/coasts';
import type { PoiDef } from '../data/pois';
import type { RegionDef } from '../data/regions';
import { POI, WORLD } from '../data/tuning';
import { along, type WayPlan } from './arenaWay';
import { civicsLaid } from './civics';
import { local, type Feature } from './features';
import { monumentsOf } from './monumentPlan';
import { roadNear } from './monumentSite';
import { hillOver } from './moundHill';
import { worldLayout, type SpawnPoint } from './placements';
import { groundOf } from './planSpawns';
import type { Prop } from './props';
import type { Road } from './roads';
import { ground, standable, surface } from './terrain';
import { regionRect, toWorld } from './worldMap';

export interface Spot extends XZ {
  r: number; // metres: how far its influence reaches (its feature's footprint, or a maze's half-width)
  yaw: number; // the way it looks
}

const EIGHT: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]];
export const CELLS = 7; // a maze is this many passages each way
export const MAZE_HALF = (CELLS * POI.cell) / 2;
const OFF_BARROW = 15; // ...and from the hill over a barrow, which stood between it and its drop
const OFF_ROAD = 11; // metres a cliff's secret keeps from a road's edge, and from the lane to a boss's court (2026-12-25: the high house's brow lay across the lane up to it)

/** A place at the water's edge: dry, no more than a stride or two over the sea, the sea within nine metres of it, and room to stand about most of it (2026-12-23: the land goes on past its border into a coast, coast.ts; before, any ground with the sea twenty-two metres off). */
export const shoreAt = (x: number, z: number): boolean => {
  const h = ground(x, z);
  if (h < WORLD.seaLevel + COAST.dry + 0.15 || h > WORLD.seaLevel + 2.3 || !EIGHT.some(([dx, dz]) => surface(x + dx * 9, z + dz * 9) < WORLD.seaLevel - 0.2)) return false;
  return [4.5, 9].reduce((n, d) => n + EIGHT.filter(([dx, dz]) => standable(x + dx * d, z + dz * d)).length, 0) >= 9;
};
/** The flat top of a drop: high ground, level about the feet, and the land falling away by four metres or more within nine. */
export const cliffAt = (x: number, z: number): boolean => {
  const h = ground(x, z);
  return h > WORLD.seaLevel + 3 && EIGHT.every(([dx, dz]) => Math.abs(ground(x + dx * 2.5, z + dz * 2.5) - h) < 1.4) && EIGHT.some(([dx, dz]) => ground(x + dx * 9, z + dz * 9) < h - 4);
};

/** The nearest point to (cx, cz), searched outward, that `ok` accepts and stands within the region (`inset` metres from its edge; less than none, so far past it); null if there is none within 220 m. */
function nearest(region: RegionDef, cx: number, cz: number, ok: (x: number, z: number) => boolean, inset = 30): XZ | null {
  const rect = regionRect(region);
  for (let d = 0; d <= 220; d += 6) {
    const n = d === 0 ? 1 : Math.ceil((2 * Math.PI * d) / 6);
    for (let k = 0; k < n; k++) {
      const [x, z] = [cx + Math.sin((k / n) * 6.2832) * d, cz + Math.cos((k / n) * 6.2832) * d];
      if (x > rect.x0 + inset && x < rect.x1 - inset && z > rect.z0 + inset && z < rect.z1 - inset && ok(x, z)) return { x, z };
    }
  }
  return null;
}

/** The way inland from (x, z): away from the lower ground about it, the water or the drop. */
function inland(x: number, z: number): number {
  let [dx, dz] = [0, 0];
  for (const d of [6, 10, 15]) for (let k = 0; k < 16; k++) {
    const [s, c] = [Math.sin(k * 0.3927), Math.cos(k * 0.3927)];
    const h = surface(x + s * d, z + c * d);
    dx += s * h;
    dz += c * h;
  }
  return Math.atan2(dx, dz);
}

/** Finds a secret's spot in a region's plan as it stands; null where the land has none for it. `open`: whether a point may be built or stood on at all. */
export function spots(region: RegionDef, features: readonly Feature[], props: readonly Prop[], posts: readonly SpawnPoint[], open: (x: number, z: number) => boolean, roads: readonly Road[] = [], ways: readonly WayPlan[] = []): (def: PoiDef) => Spot | null {
  const base = groundOf(region, props);
  return (def) => {
    if ('site' in def.at) return null; // (a monument's ground is its own: world/monumentPlan.ts)
    if ('feature' in def.at) {
      const { feature, nth } = def.at;
      const f = features.filter((x) => x.kind === feature)[nth];
      return f ? { x: f.x, z: f.z, r: f.r, yaw: f.yaw } : null;
    }
    if ('civic' in def.at) { // at a town's named building, before its door (2026-11-28; the realm's, as regionPlan.ts laid them)
      const { civic } = def.at;
      const c = civicsLaid(region.id).find((x) => x.def.id === civic);
      return c ? { ...local(c, 0, c.r * 0.62), r: c.r * 0.8, yaw: c.yaw } : null;
    }
    const { near, as } = def.at;
    const grounds = monumentsOf(region.id); // (a secret found on the land keeps off a monument's ground)
    const offWorks = (px: number, pz: number): boolean => open(px, pz) && grounds.every((m) => Math.hypot(m.x - px, m.z - pz) > m.radius + MAZE_HALF);
    const [cx, cz] = ((p) => [p.x, p.z])(toWorld(region, near));
    if (as === 'clearing') {
      const roomy = (x: number, z: number): boolean => {
        const h = ground(x, z);
        if (posts.some((p) => Math.hypot(p.at.x - x, p.at.z - z) < MAZE_HALF + 4) || !base.clear(x, z)) return false;
        for (let a = -MAZE_HALF - 2; a <= MAZE_HALF + 2; a += 4) for (let b = -MAZE_HALF - 2; b <= MAZE_HALF + 2; b += 4) if (base.solid(x + a, z + b) || !offWorks(x + a, z + b) || Math.abs(ground(x + a, z + b) - h) > 2.2) return false;
        return true;
      };
      const at = nearest(region, cx, cz, roomy);
      return at && { ...at, r: MAZE_HALF, yaw: Math.PI }; // (its mouth is in its south wall)
    }
    const offBarrows = (x: number, z: number): boolean => EIGHT.every(([dx, dz]) => hillOver(worldLayout().dungeons, x + dx * OFF_BARROW, z + dz * OFF_BARROW) === 0);
    const offRoad = (x: number, z: number): boolean => (roadNear(roads, x, z)?.d ?? Infinity) > OFF_ROAD && ways.every((w) => along(w, x, z).dist > OFF_ROAD + w.width / 2);
    const at = as === 'shore' ? nearest(region, cx, cz, (x, z) => shoreAt(x, z) && base.ashore(x, z) && offWorks(x, z), -COAST.head) : nearest(region, cx, cz, (x, z) => cliffAt(x, z) && (base.clear(x, z) || base.ashore(x, z)) && offWorks(x, z) && offRoad(x, z) && offBarrows(x, z), -COAST.head); // (2026-12-25: a realm's brinks over the sea lie past its border, as its strands do)
    return at && { ...at, r: 14, yaw: inland(at.x, at.z) };
  };
}
