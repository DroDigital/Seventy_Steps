/**
 * A region's towns laid on the land (2026-11-28; they were a block of regionPlan.ts): each town's named buildings and places first, where
 * its plan puts them (data/townPlans*.ts, world/civics.ts), then houses facing every street on both sides, a lot at a time, with a tree,
 * a bush or a stump behind some; a decayed town has ruins among its houses; lamps light the streets from the kerb between the houses,
 * never before a door (placed once every house stands). Everything keeps to open ground and off the sites. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import type { Rng } from '../core/rng';
import type { Town } from '../data/regionFeatures';
import { CIVIC_REACH, civicProps, type CivicSite } from './civics';
import type { Occupancy } from './occupancy';
import { propsMeet } from './footprints';
import { LAMP_APART, makeProp, type Prop } from './props';
import type { Road } from './roads';

export interface TownSite extends XZ {
  radius: number;
  town: Town;
}

export interface TownGround {
  rng: Rng;
  occ: Occupancy;
  roads: readonly Road[];
  props: Prop[];
  /** Clear of every road by `m` metres past its edge. */
  roadClear(x: number, z: number, m: number): boolean;
  /** Clear of every site's pad by `m` metres. */
  offSites(x: number, z: number, m: number): boolean;
  /** Clear by `m` metres of the middle of every court laid before an open arena's gate (its avenue's rows stand to either side of it). */
  offCourts(x: number, z: number, m: number): boolean;
}

const LOT = 11; // metres between house lots along a street, unless the town's plan says
const YARDS = 0.5; // the share of houses with something growing behind them
const COURT = 9; // metres a building's wall keeps from the middle of a court before an arena's gate: its rows of hedge and stone run out to seven

/** The nearest point of a street to (x, z). */
function nearestStreet(roads: readonly Road[], x: number, z: number): XZ | null {
  let best: [number, XZ | null] = [Infinity, null];
  for (const r of roads) for (const p of r.pts) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < best[0]) best = [d, p];
  }
  return best[1];
}

/** A town's named buildings and places, each stood whole or not at all where its main building has no room (tests/towns.test.ts keeps every one stood). */
function layCivics(t: TownSite, g: TownGround): CivicSite[] {
  const out: CivicSite[] = [];
  for (const def of t.town.plan?.civics ?? []) {
    const [x, z] = [t.x + def.at[0], t.z + def.at[1]];
    const street = nearestStreet(g.roads.filter((r) => r.street), x, z);
    const yaw = def.face !== undefined ? (def.face * Math.PI) / 180 : street ? Math.atan2(street.x - x, street.z - z) : 0;
    const site: CivicSite = { def, x, z, yaw, r: CIVIC_REACH[def.kind], seed: (g.rng() * 1e9) >>> 0 };
    const fits = (p: Prop): boolean => {
      const solid = p.kind === 'house' || p.kind === 'steeple';
      return g.occ.free(p.x, p.z) && g.offSites(p.x, p.z, solid ? Math.max(p.w, p.d) + 0.5 : 0.8) && g.roadClear(p.x, p.z, solid ? Math.min(p.w, p.d) + 0.4 : 0.3) && g.offCourts(p.x, p.z, COURT + Math.max(p.w, p.d));
    };
    const all = civicProps(site, t.town.style);
    const kept = all.filter(fits);
    if (all.some((p) => p.kind === 'house' || p.kind === 'steeple') && !kept.some((p) => p.kind === 'house' || p.kind === 'steeple')) continue;
    g.props.push(...kept);
    g.occ.disk(x, z, Math.max(site.r, ...kept.map((p) => Math.hypot(p.x - x, p.z - z) + (p.kind === 'house' ? Math.max(p.w, p.d) + 2 : 1.4))), true); // the whole of what it stands: no house lot is laid over a fence's corner
    for (const p of kept) g.occ.disk(p.x, p.z, p.kind === 'house' ? Math.max(p.w, p.d) + 1 : 0.8, true);
    out.push(site);
  }
  return out;
}

/** Lays every town of a region; returns their named places. */
export function layTowns(towns: readonly TownSite[], g: TownGround): CivicSite[] {
  const { rng, occ, roads, props, roadClear, offSites, offCourts } = g;
  const put = (p: Prop, r: number): void => {
    props.push(p);
    occ.disk(p.x, p.z, r, true);
  };
  for (const t of towns) for (const [x0, z0, x1, z1] of t.town.plan?.open ?? []) occ.rect({ x0: t.x + x0, z0: t.z + z0, x1: t.x + x1, z1: t.z + z1 }, 0); // ground a plan keeps open
  const civics = towns.flatMap((t) => layCivics(t, g));
  for (const t of towns) for (const [lx, lz] of t.town.plan?.lamps ?? []) put(makeProp('lamp', t.x + lx, t.z + lz, rng, 0), 0.8); // the lamps a plan fixes
  /** Whether (x, z) keeps clear of every house's front: its door, step and porch (playtest round 10). */
  const clearOfFronts = (x: number, z: number): boolean =>
    props.every((h) => {
      if (h.kind !== 'house') return true;
      const [dx, dz, c, s] = [x - h.x, z - h.z, Math.cos(h.yaw), Math.sin(h.yaw)];
      const [lx, lz] = [dx * c - dz * s, dx * s + dz * c]; // in the house's frame: its front faces +z
      return Math.abs(lx) > h.w + 0.5 || lz < h.d - 0.2 || lz > h.d + 3.5;
    });
  const lamps: { x: number; z: number; town: TownSite }[] = [];
  for (const t of towns) {
    const lot = t.town.plan?.lot ?? LOT;
    const yards = t.town.plan?.yards ?? YARDS;
    for (const road of roads) {
      let run = 0;
      for (let i = 1; i < road.pts.length; i++) {
        const [a, b] = [road.pts[i - 1]!, road.pts[i]!];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        run += len;
        if (run < lot) continue;
        run = 0;
        const [nx, nz] = [-(b.z - a.z) / len, (b.x - a.x) / len];
        const width: Record<number, number> = {}; // each side's house half-width, where one stands
        for (const side of [1, -1]) {
          const house = makeProp('house', 0, 0, rng, 0, undefined, t.town.style);
          const off = road.width / 2 + 3 + house.d;
          const [x, z] = [(a.x + b.x) / 2 + nx * side * off, (a.z + b.z) / 2 + nz * side * off];
          const reach = Math.max(house.w, house.d) + 1;
          if (Math.hypot(x - t.x, z - t.z) > t.radius || rng() < 0.12 || !occ.disk(x, z, reach, false) || !roadClear(x, z, 1.5 + Math.min(house.w, house.d)) || !offCourts(x, z, COURT + Math.hypot(house.w, house.d) * 1.6)) continue; // (a wing may stand as far again to one side)
          const yaw = Math.atan2(-nx * side, -nz * side);
          const ruined = rng() < (t.town.decay ?? 0);
          const built = ruined ? makeProp('ruin', x, z, rng, yaw, [house.w, 0.35, 1 + 2 * rng()]) : makeProp('house', x, z, rng, yaw, [house.w, house.d, house.h], t.town.style);
          if (!ruined && props.some((h) => h.kind === 'house' && Math.hypot(h.x - x, h.z - z) < 30 && propsMeet(built, h, 0.6))) continue; // (the occupancy's cells are coarse: two lots at a corner were let through, one house in the other's wall)
          put(built, reach);
          width[side] = house.w;
          if (rng() < yards) { // behind it: a tree over the roof, a bush by the back door, the stump of one felled
            const back = off + house.d + 2.2 + 2.4 * rng();
            const along = (rng() - 0.5) * house.w * 1.6;
            const [bx, bz] = [(a.x + b.x) / 2 + nx * side * back + ((b.x - a.x) / len) * along, (a.z + b.z) / 2 + nz * side * back + ((b.z - a.z) / len) * along];
            const roll = rng();
            const kind = roll < 0.55 ? 'tree' : roll < 0.85 ? 'bush' : 'stump';
            if (occ.disk(bx, bz, 1.4, false) && roadClear(bx, bz, 1.6) && offSites(bx, bz, 1.5)) put(makeProp(kind, bx, bz, rng), 1.4);
          }
        }
        if (road.street && rng() < 0.6) {
          const side = rng() < 0.5 ? 1 : -1;
          const along = (rng() < 0.5 ? 1 : -1) * ((width[side] ?? 3) + 1.2); // just past its house's corner
          const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
          const kerb = road.width / 2 + 0.8;
          lamps.push({ x: (a.x + b.x) / 2 + nx * side * kerb + ux * along, z: (a.z + b.z) / 2 + nz * side * kerb + uz * along, town: t });
        }
      }
    }
  }
  for (const { x, z, town: t } of lamps) {
    const apart = props.every((q) => q.kind !== 'lamp' || Math.hypot(q.x - x, q.z - z) >= LAMP_APART); // (no lamp a step from another, as at a crossing)
    if (Math.hypot(x - t.x, z - t.z) < t.radius && apart && occ.disk(x, z, 0.8, false) && offSites(x, z, 1) && roadClear(x, z, 0.3) && clearOfFronts(x, z)) put(makeProp('lamp', x, z, rng, 0), 0.8);
  }
  return civics;
}
