/**
 * A region's plan (spec §3D): what lies between its sites, laid out once from the world seed. Roads
 * join its Elder Signs, legacy dungeons, gates, towns and borders (roads.ts); towns line their streets
 * with houses and lamps; New England field walls follow the roads; groves, graveyards, stone circles,
 * ruins, outcrops and camps fill open ground (features.ts); copses, wayside stones and farmsteads
 * dot the land between, country roads are lined with things to walk toward, and the biome's props
 * and the ground's own fill lie over the rest (planFill.ts, round 32); and foes are posted around it
 * all (planSpawns.ts). Everything is bucketed by chunk. Pure.
 */

import type { XZ } from '../core/geom';
import { createRng, hash2, type Rng } from '../core/rng';
import { ARENA_WAYS } from '../data/arenaWaysAll';
import { REGION_LAYOUTS, type RegionLayout } from '../data/regionFeatures';
import { LANDLESS, type PropKind, type RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import { reach } from './arenaDecor';
import { clearsFor, clearsRite, nearPath, planWay, wayProps, type WayPlan } from './arenaWay';
import { discoveryProps } from './discoveryPlan';
import { occupancy, type Occupancy } from './occupancy';
import { colliderBounds, type Collider } from './colliders';
import { FEATURE_KINDS, FEATURE_RADIUS, featureProps, type Feature } from './features';
import { worldLayout, type SpawnPoint } from './placements';
import { planSpawns, settleSpawns } from './planSpawns';
import { sealWings } from './sealWings';
import { BUILT, clearHouses, propsMeet } from './footprints';
import { planPois, type PoiSite } from './poiPlan';
import { layPaths, planMonuments, setMonumentPlanner } from './monumentPlan';
import { planTraderLamps } from './traderPlan';
import type { TraderSpot } from '../data/traders';
import { nearestRoad, placeFillers, roadside, scatterBiome } from './planFill';
import { LAMP_APART, makeProp, worldColliders, type Prop } from './props';
import { apartHouses, clearTrunks } from './tidyProps';
import { padDistance } from './sitePads';
import { addedFoes, applyProps, applySpawn } from './edits/editApply';
import { borderPoints, planRoads, segmentDistance, type Road } from './roads';
import { chunkKey, chunkOf, DIRS, rectDistance, regionRect, toWorld, type Rect } from './worldMap';

export interface RoadSeg {
  a: XZ;
  b: XZ;
  width: number;
}

export interface RegionPlan {
  layout: RegionLayout;
  roads: Road[];
  features: Feature[];
  props: Map<number, Prop[]>; // by chunk (the prop's centre)
  colliders: Map<number, Collider[]>; // by every chunk a collider touches
  spawns: Map<number, SpawnPoint[]>;
  segs: Map<number, RoadSeg[]>; // road pieces touching each chunk (for the ground's road texture)
  ways: WayPlan[]; // the trails to the region's open arenas (arenaWay.ts; round 62)
  pois: PoiSite[]; // the region's points of interest (round 61; world/poiPlan.ts), with their guards among `spawns` and their walls among `props`
  traders: TraderSpot[]; // where the trader at the lamps stands in it, his street lamp among `props` (world/traderPlan.ts; 2026-11-06)
}

const DEFAULT: RegionLayout = { road: 'mud', width: 3.5, towns: [], groves: 0, graveyards: 0, circles: 0, ruins: 0, outcrops: 0, camps: 0, walls: false, landmarks: 0, copses: 0, waymarks: 0, farms: 0 };

/**
 * Where a region's roads must go: its signs, gates, towns and borders. Round 13: no longer every
 * legacy dungeon's door (a road ran up to each, and the dungeons sat at their ends for all to see);
 * a dungeon is found by searching, or by the lead's mark.
 */
function stops(region: RegionDef, layout: RegionLayout): XZ[] {
  if (LANDLESS.has(region.id)) return []; // (round 123: its sign and gate stand on a stair over the dark, not on land a road could reach)
  const w = worldLayout();
  const out: XZ[] = [...w.signs.filter((s) => s.region === region.id).map((s) => s.rest), ...w.gates.filter((g) => g.region === region.id).map((g) => g.arrive)];
  out.push(...layout.towns.map((t) => toWorld(region, t.at)), ...borderPoints(region));
  return out;
}

/**
 * A thicket about every dungeon of the region (round 13): two loose rows of the biome's trees and
 * rocks round its heaped walls, leaving the way to its mouth open, so it is come upon, not seen
 * across a field.
 */
function thickets(region: RegionDef, rng: Rng, occ: Occupancy, roadClear: (x: number, z: number, m: number) => boolean, props: Prop[]): void {
  const kinds = (Object.entries(region.biome.props) as [PropKind, number][]).filter(([k]) => k === 'tree' || k === 'rock' || k === 'monolith');
  const pool: [PropKind, number][] = kinds.length ? kinds : [['rock', 1]];
  const total = pool.reduce((s, [, n]) => s + n, 0);
  for (const d of worldLayout().dungeons) {
    const L = d.layout;
    if (L.region !== region.id || L.def.sealed) continue;
    const door = L.doors.find((x) => x.b === null);
    const n = door ? DIRS[door.side] : { x: 0, z: 0 };
    for (const off of [7, 11]) {
      const r = { x0: L.rect.x0 - off, z0: L.rect.z0 - off, x1: L.rect.x1 + off, z1: L.rect.z1 + off };
      const per = 2 * (r.x1 - r.x0 + r.z1 - r.z0);
      for (let t = rng() * 4; t < per; t += 3.5 + rng() * 3) {
        let [x, z] = [0, 0];
        const w = r.x1 - r.x0;
        const h = r.z1 - r.z0;
        if (t < w) [x, z] = [r.x0 + t, r.z0];
        else if (t < w + h) [x, z] = [r.x1, r.z0 + t - w];
        else if (t < 2 * w + h) [x, z] = [r.x1 - (t - w - h), r.z1];
        else [x, z] = [r.x0, r.z1 - (t - 2 * w - h)];
        [x, z] = [x + (rng() - 0.5) * 3, z + (rng() - 0.5) * 3];
        if (door) {
          const [dx, dz] = [x - door.x, z - door.z];
          const ahead = dx * n.x + dz * n.z;
          if (ahead > -2 && Math.abs(dx * n.z - dz * n.x) < 8 + ahead * 0.4) continue; // the way in stays open
        }
        if (!occ.free(x, z) || !roadClear(x, z, 2)) continue;
        let roll = rng() * total;
        const kind = pool.find(([, wt]) => (roll -= wt) < 0)?.[0] ?? pool[0][0];
        props.push(makeProp(kind, x, z, rng));
        occ.disk(x, z, 2, true);
      }
    }
  }
}

function buildPlan(region: RegionDef): RegionPlan {
  const layout = REGION_LAYOUTS[region.id] ?? DEFAULT;
  const rect = regionRect(region);
  const rng = createRng((hash2(rect.x0, rect.z0, WORLD.seed + 77) * 4294967296) >>> 0);
  const occ = occupancy(rect);
  const w = worldLayout();
  for (const p of w.pads) {
    if (p.kind === 'circle' && rectDistance(rect, p.x, p.z) < p.radius + 20) occ.disk(p.x, p.z, p.radius + 4, true);
    if (p.kind === 'rect') occ.rect(p.rect, 5);
    if (p.kind === 'shape' && p.shape.bounds.x1 + 20 > rect.x0 && p.shape.bounds.x0 - 20 < rect.x1 && p.shape.bounds.z1 + 20 > rect.z0 && p.shape.bounds.z0 - 20 < rect.z1) occ.cover(p.shape, 4); // a shape of any outline: the fill keeps off it and a margin
  }
  const towns = layout.towns.map((t) => ({ ...toWorld(region, t.at), radius: t.radius, town: t }));
  const roads = planRoads(stops(region, layout), towns, layout.width, (rng() * 1e9) >>> 0);
  /** Clear of every site's pad by `m` metres (the occupancy's cells are too coarse to keep a lamp off a sign's; round 13). */
  const offSites = (x: number, z: number, m: number): boolean => w.pads.every((p) => padDistance(p, x, z) > m);
  const roadClear = (x: number, z: number, m: number): boolean => roads.every((r) => r.pts.every((p, i) => i === 0 || segmentDistance(x, z, r.pts[i - 1], p) >= r.width / 2 + m));

  const props: Prop[] = [];
  const put = (p: Prop, r: number): void => {
    props.push(p);
    occ.disk(p.x, p.z, r, true);
  };
  /** Whether (x, z) keeps clear of every house's front: its door, step and porch (playtest round 10). */
  const clearOfFronts = (x: number, z: number): boolean =>
    props.every((h) => {
      if (h.kind !== 'house') return true;
      const [dx, dz, c, s] = [x - h.x, z - h.z, Math.cos(h.yaw), Math.sin(h.yaw)];
      const [lx, lz] = [dx * c - dz * s, dx * s + dz * c]; // in the house's frame: its front faces +z
      return Math.abs(lx) > h.w + 0.5 || lz < h.d - 0.2 || lz > h.d + 3.5;
    });
  // Towns: houses face their streets; lamps light them from the kerb between the houses (never
  // before a door: placed once every house stands); decayed towns have ruins among the houses.
  const lamps: { x: number; z: number; town: (typeof towns)[number] }[] = [];
  for (const t of towns) {
    for (const road of roads) {
      let run = 0;
      for (let i = 1; i < road.pts.length; i++) {
        const [a, b] = [road.pts[i - 1], road.pts[i]];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        run += len;
        if (run < 11) continue;
        run = 0;
        const [nx, nz] = [-(b.z - a.z) / len, (b.x - a.x) / len];
        const width: Record<number, number> = {}; // each side's house half-width, where one stands
        for (const side of [1, -1]) {
          const house = makeProp('house', 0, 0, rng, 0, undefined, t.town.style);
          const off = road.width / 2 + 3 + house.d;
          const [x, z] = [(a.x + b.x) / 2 + nx * side * off, (a.z + b.z) / 2 + nz * side * off];
          const reach = Math.max(house.w, house.d) + 1;
          if (Math.hypot(x - t.x, z - t.z) > t.radius || rng() < 0.15 || !occ.disk(x, z, reach, false) || !roadClear(x, z, 1.5 + Math.min(house.w, house.d))) continue;
          const yaw = Math.atan2(-nx * side, -nz * side);
          const ruined = rng() < (t.town.decay ?? 0);
          put(ruined ? makeProp('ruin', x, z, rng, yaw, [house.w, 0.35, 1 + 2 * rng()]) : { ...makeProp('house', x, z, rng, yaw, [house.w, house.d, house.h], t.town.style) }, reach);
          width[side] = house.w;
        }
        if (road.street && rng() < 0.6) {
          const side = rng() < 0.5 ? 1 : -1;
          const along = (rng() < 0.5 ? 1 : -1) * ((width[side] ?? 3) + 1.2); // just past its house's corner
          const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
          const kerb = road.width / 2 + 0.8;
          const [x, z] = [(a.x + b.x) / 2 + nx * side * kerb + ux * along, (a.z + b.z) / 2 + nz * side * kerb + uz * along];
          lamps.push({ x, z, town: t });
        }
      }
    }
  }
  for (const { x, z, town: t } of lamps) {
    const apart = props.every((q) => q.kind !== 'lamp' || Math.hypot(q.x - x, q.z - z) >= LAMP_APART); // (no lamp a step from another, as at a crossing)
    if (Math.hypot(x - t.x, z - t.z) < t.radius && apart && occ.disk(x, z, 0.8, false) && offSites(x, z, 1) && roadClear(x, z, 0.3) && clearOfFronts(x, z)) put(makeProp('lamp', x, z, rng, 0), 0.8);
  }
  // Field walls along the country roads, with gaps.
  if (layout.walls) {
    for (const road of roads) {
      if (road.street) continue;
      const side = rng() < 0.5 ? 1 : -1;
      for (let i = 1; i < road.pts.length; i++) {
        const [a, b] = [road.pts[i - 1], road.pts[i]];
        if (hash2(i, Math.floor(a.x), 5) < 0.45) continue;
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        const [nx, nz] = [-(b.z - a.z) / len, (b.x - a.x) / len];
        const [x, z] = [(a.x + b.x) / 2 + nx * side * (road.width / 2 + 4), (a.z + b.z) / 2 + nz * side * (road.width / 2 + 4)];
        if (towns.some((t) => Math.hypot(x - t.x, z - t.z) < t.radius + 10) || !occ.disk(x, z, 1.5, false) || !roadClear(x, z, 2)) continue;
        put(makeProp('wall', x, z, rng, Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2, [len / 2, 0.3, 0.8 + 0.3 * rng()]), Math.max(1.5, len / 2));
      }
    }
  }
  for (const r of roads) for (let i = 1; i < r.pts.length; i++) occ.disk((r.pts[i - 1].x + r.pts[i].x) / 2, (r.pts[i - 1].z + r.pts[i].z) / 2, r.width / 2 + 3, true);
  thickets(region, rng, occ, roadClear, props);
  const features = placeFeatures(layout, rect, rng, roads, occ, props);
  placeFillers(region, layout, rect, rng, roads, occ, props);
  roadside(region, roads, rng, occ, (x, z) => roadClear(x, z, 0.5) && offSites(x, z, 1), props);
  scatterBiome(region, rect, rng, occ, props);
  const spawns = planSpawns(region, features, roads, towns, props, rng);
  const ways = planWays(region, props, (x, z) => offSites(x, z, 1.5) && spawns.every((s) => Math.hypot(s.at.x - x, s.at.z - z) > 3));
  const open = (x: number, z: number): boolean => offSites(x, z, 3) && ways.every((way) => !nearPath(way, x, z, way.width / 2 + 3)); // no secret, nor its guard, chest or walls, on a site's ground or a court's trail
  const monuments = planMonuments(region, { roads, features, ways, props }, props, spawns); // the realm's monuments find their ground and are raised, once all else is laid (monumentPlan.ts)
  const pois = planPois(region, features, props, spawns, undefined, open); // after everything, on streams of its own: nothing earlier moves
  props.push(...pois.props);
  spawns.push(...pois.spawns);
  sealWings(props); // (round 110: a house's wing that shuts a yard in is taken off its house, before the foes are settled about the walls that stand)
  apartHouses(props); // (2026-11-27: no house's wing through its neighbour: tidyProps.ts)
  clearHouses(props); // (2026-11-27: no tree or rock left standing in a house's walls or wing, the wings now known)
  clearTrunks(props); // (2026-11-27: no trunk through a trunk, a headstone, a fence or a hedge)
  settleSpawns(region, props, spawns); // (round 110: a foe in a wall, a house's wing among them, is moved out, or left out where no place is near)
  const traders = planTraderLamps(region, props, roadClear, (x, z, m) => offSites(x, z, m), spawns); // and the trader's lamps, the very last (2026-11-06)
  const plan = bucket(layout, roads, features, ways, pois.sites, traders);
  layPaths(plan.segs, monuments); // the path from the nearest road to each monument's front
  BASE.set(plan, { region: region.id, props, spawns });
  fill(plan);
  return plan;
}

function placeFeatures(layout: RegionLayout, rect: Rect, rng: Rng, roads: readonly Road[], occ: Occupancy, props: Prop[]): Feature[] {
  const out: Feature[] = [];
  const counts: Record<(typeof FEATURE_KINDS)[number], number> = {
    grove: layout.groves, graveyard: layout.graveyards, circle: layout.circles, ruin: layout.ruins, outcrop: layout.outcrops, camp: layout.camps, landmark: layout.landmarks,
  };
  for (const kind of FEATURE_KINDS) {
    for (let k = 0; k < counts[kind]; k++) {
      for (let tries = 0; tries < 60; tries++) {
        const [lo, hi] = FEATURE_RADIUS[kind];
        const r = lo + (hi - lo) * rng();
        const [x, z] = [rect.x0 + 24 + rng() * (rect.x1 - rect.x0 - 48), rect.z0 + 24 + rng() * (rect.z1 - rect.z0 - 48)];
        if (!occ.disk(x, z, r + 3, false)) continue;
        const road = nearestRoad(roads, x, z);
        const f: Feature = { kind, x, z, r, yaw: road ? Math.atan2(road.x - x, road.z - z) : rng() * 6.28, seed: (rng() * 1e9) >>> 0 };
        props.push(...featureProps(f, { pines: !!layout.pines, free: occ.free, landmark: layout.landmark }));
        occ.disk(x, z, r + 2, true);
        out.push(f);
        break;
      }
    }
  }
  return out;
}

/**
 * The courts before the gates of the region's open arenas (round 62's trails, round 63's courts): what stood in the way of each taken away
 * and its waymarks put where it ran (none on a site's own ground or a foe's post). Planned last, so that the rest of the region is laid
 * as it was.
 */
function planWays(region: RegionDef, props: Prop[], offSites: (x: number, z: number) => boolean): WayPlan[] {
  const out: WayPlan[] = [];
  for (const a of worldLayout().arenas) {
    const way = a.region === region.id && a.house ? ARENA_WAYS[a.bosses[0]] : undefined;
    if (!way) continue;
    const plan = planWay(a, way);
    for (let i = props.length - 1; i >= 0; i--) if (clearsFor(plan, props[i])) props.splice(i, 1);
    const built = props.filter((p) => BUILT.has(p.kind));
    const marks = wayProps(plan, (p) => built.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < reach(p) + reach(q) + 1 && propsMeet(p, q, 0.5))); // (each row ended where it meets a house, a ruin, a wall or a fence: 2026-11-27)
    for (let i = marks.length - 1; i >= 0; i--) if (clearsRite(plan, marks[i]!)) marks.splice(i, 1); // off the way too: each rite's light, and the walk from the court to it
    for (const other of out) for (let i = marks.length - 1; i >= 0; i--) if (clearsFor(other, marks[i]!)) marks.splice(i, 1); // not across a court already laid
    for (let i = marks.length - 1; i >= 0; i--) if (!offSites(marks[i]!.x, marks[i]!.z)) marks.splice(i, 1); // nor on a sign's, a tome's or a door's ground, nor on a foe's post
    const things = discoveryProps(a); // the marks of its vigils and its altars (round 63), with the ground about them cleared
    for (const q of things) {
      for (let i = props.length - 1; i >= 0; i--) if (props[i]!.kind !== 'house' && Math.hypot(props[i]!.x - q.x, props[i]!.z - q.z) < reach(q) + reach(props[i]!) + 1.4) props.splice(i, 1);
      for (let i = marks.length - 1; i >= 0; i--) if (Math.hypot(marks[i]!.x - q.x, marks[i]!.z - q.z) < reach(q) + reach(marks[i]!) + 1.4) marks.splice(i, 1);
    }
    for (const l of a.court?.leaves ?? []) { // and about its pages (a tome is stood on, and read by touch: nothing so big stands over it)
      for (let i = props.length - 1; i >= 0; i--) if (props[i]!.kind !== 'house' && Math.hypot(props[i]!.x - l.x, props[i]!.z - l.z) < reach(props[i]!) + 2.4) props.splice(i, 1);
      for (let i = marks.length - 1; i >= 0; i--) if (Math.hypot(marks[i]!.x - l.x, marks[i]!.z - l.z) < reach(marks[i]!) + 2.4) marks.splice(i, 1);
    }
    props.push(...marks, ...things);
    out.push(plan);
  }
  return out;
}

/** What a plan was laid as, before the world editor's edits (world/edits; round 110). */
const BASE = new WeakMap<RegionPlan, { region: string; props: Prop[]; spawns: SpawnPoint[] }>();

function bucket(layout: RegionLayout, roads: Road[], features: Feature[], ways: WayPlan[], pois: PoiSite[], traders: TraderSpot[]): RegionPlan {
  const plan: RegionPlan = { layout, roads, features, props: new Map(), colliders: new Map(), spawns: new Map(), segs: new Map(), ways, pois, traders };
  const add = <T>(m: Map<number, T[]>, k: number, v: T): void => void (m.get(k)?.push(v) ?? m.set(k, [v]));
  for (const r of roads) {
    for (let i = 1; i < r.pts.length; i++) {
      const seg = { a: r.pts[i - 1], b: r.pts[i], width: r.width };
      const m = r.width;
      const [x0, x1, z0, z1] = [Math.min(seg.a.x, seg.b.x) - m, Math.max(seg.a.x, seg.b.x) + m, Math.min(seg.a.z, seg.b.z) - m, Math.max(seg.a.z, seg.b.z) + m];
      for (let cx = chunkOf(x0); cx <= chunkOf(x1); cx++) for (let cz = chunkOf(z0); cz <= chunkOf(z1); cz++) add(plan.segs, chunkKey(cx, cz), seg);
    }
  }
  return plan;
}

/** Buckets a plan's props, their colliders and its foes' posts by chunk, with the edits in force (refilled in place: what holds the maps sees the change). */
function fill(plan: RegionPlan): void {
  const base = BASE.get(plan)!;
  for (const m of [plan.props, plan.colliders, plan.spawns]) m.clear();
  const add = <T>(m: Map<number, T[]>, k: number, v: T): void => void (m.get(k)?.push(v) ?? m.set(k, [v]));
  for (const p of applyProps(`region:${base.region}`, base.props, base.region)) {
    add(plan.props, chunkKey(chunkOf(p.x), chunkOf(p.z)), p);
    for (const c of worldColliders(p)) {
      const b = colliderBounds(c);
      for (let cx = chunkOf(b.x0); cx <= chunkOf(b.x1); cx++) for (let cz = chunkOf(b.z0); cz <= chunkOf(b.z1); cz++) add(plan.colliders, chunkKey(cx, cz), c);
    }
  }
  for (const s of [...base.spawns, ...addedFoes(base.region)]) {
    const t = applySpawn(s);
    if (t) add(plan.spawns, chunkKey(chunkOf(t.at.x), chunkOf(t.at.z)), t);
  }
}

/** Lays the edits in force over the plans already built (the world editor, as it edits). */
export function refreshPlans(): void {
  for (const p of plans.values()) fill(p);
}

/** The props a region's plan laid, before any edit (the world editor names them by these). */
export const basePropsOf = (region: RegionDef): readonly Prop[] => BASE.get(regionPlan(region))!.props;

const plans = new Map<string, RegionPlan>();
setMonumentPlanner((region) => regionPlan(region));

/** A region's plan, built on first use. */
export function regionPlan(region: RegionDef): RegionPlan {
  let p = plans.get(region.id);
  if (!p) plans.set(region.id, (p = buildPlan(region)));
  return p;
}

/** How much of the road texture shows at (x, z), 0..1, from the road pieces of its chunk. */
export function roadShare(segs: readonly RoadSeg[] | undefined, x: number, z: number): number {
  if (!segs) return 0;
  let best = 0;
  for (const s of segs) {
    const d = segmentDistance(x, z, s.a, s.b);
    const k = 1 - Math.min(1, Math.max(0, (d - s.width / 2 + 1) / 2));
    if (k > best) best = k;
  }
  return best;
}
