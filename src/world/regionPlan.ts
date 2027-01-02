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
import { LANDLESS, type RegionDef } from '../data/regions';
import { POSTING } from '../data/openGround';
import { WORLD } from '../data/tuning';
import { reach } from './arenaDecor';
import { clearsFor, clearsRite, nearPath, planWay, wayProps, type WayPlan } from './arenaWay';
import { discoveryProps } from './discoveryPlan';
import { occupancy, type Occupancy } from './occupancy';
import { colliderBounds, type Collider } from './colliders';
import { FEATURE_KINDS, FEATURE_RADIUS, featureProps, type Feature } from './features';
import { worldLayout, type SpawnPoint } from './placements';
import { planSpawns, settleSpawns } from './planSpawns';
import { thinLand } from './crowds';
import { peopleOpenGround, type Quiet } from './openGround';
import { sealWings } from './sealWings';
import { BUILT, clearHouses, propsMeet } from './footprints';
import { harbourProps, harboursOf, inHarbourWay, landingPaths, onPath } from './piers';
import { planPois, type PoiSite } from './poiPlan';
import { planScenes } from './scenePlan';
import { layPaths, planMonuments, setMonumentPlanner } from './monumentPlan';
import { planTraderLamps } from './traderPlan';
import { planShutIns, type ShutInSpot } from './shutInPlan';
import { layStoop } from './stoops';
import type { TraderSpot } from '../data/traders';
import { nearestRoad, placeFillers, roadside, scatterBiome } from './planFill';
import { makeProp, worldColliders, type Prop } from './props';
import { thickets } from './thickets';
import { keepSights, planGroves } from './groves';
import { layTowns } from './townPlan';
import { civicsLaid, type CivicSite } from './civics';
import { MAZE_HALF } from './poiPlan';
import { poisOf } from '../data/pois';
import { hillOver } from './moundHill';
import { deadenHeath } from './deadHeath';
import { layNurseLogs } from './deadwood';
import { apartHouses, apartMarks, clearDoors, clearHills, clearTrunks } from './tidyProps';
import { padDistance } from './sitePads';
import { addedFoes, applyProps, applySpawn } from './edits/editApply';
import { borderPoints, nearestOnStreets, planRoads, segmentDistance, streetEnds, type Road, type RoadTown } from './roads';
import { chunkKey, chunkOf, rectDistance, regionRect, toWorld, type Rect } from './worldMap';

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
  shutIns: ShutInSpot[]; // the houses somebody is shut up in, whose doors are knocked at (world/shutInPlan.ts; 2026-12-27)
  civics: CivicSite[]; // its towns' named buildings and places (world/civics.ts; 2026-11-28)
}

const DEFAULT: RegionLayout = { road: 'mud', width: 3.5, towns: [], groves: 0, graveyards: 0, circles: 0, ruins: 0, outcrops: 0, camps: 0, walls: false, landmarks: 0, copses: 0, waymarks: 0, farms: 0 };

/** How near a planned street a sign or gate must stand to be joined to the town by a short walk and not by a road of its own. */
const IN_TOWN = 14;

/**
 * Where a region's roads must go: its signs, gates, towns and borders. Round 13: no longer every
 * legacy dungeon's door (a road ran up to each, and the dungeons sat at their ends for all to see);
 * a dungeon is found by searching, or by the lead's mark. 2026-11-28: a town with a plan is met at
 * the ends of its streets (one `group`: the streets join them), so no country road cuts across its
 * blocks to its middle; a sign or gate standing by one of its streets is of the town, with a short
 * walk (`spurs`) from the street to it.
 */
function stops(region: RegionDef, layout: RegionLayout, towns: readonly RoadTown[]): { pts: XZ[]; group: number[]; spurs: Road[] } {
  const out = { pts: [] as XZ[], group: [] as number[], spurs: [] as Road[] };
  if (LANDLESS.has(region.id)) return out; // (round 123: its sign and gate stand on a stair over the dark, not on land a road could reach)
  let lone = towns.length;
  const w = worldLayout();
  for (const p of [...w.signs.filter((s) => s.region === region.id).map((s) => s.rest), ...w.gates.filter((g) => g.region === region.id).map((g) => g.arrive)]) {
    const near = towns.map((t, i) => ({ i, on: nearestOnStreets(t, p.x, p.z) })).filter((n) => n.on && n.on.d < IN_TOWN).sort((a, b) => a.on!.d - b.on!.d)[0];
    out.pts.push(p);
    out.group.push(near ? near.i : lone++);
    if (near && near.on!.d > 1.5) out.spurs.push({ pts: [near.on!.at, { x: p.x, z: p.z }], width: layout.width, street: true });
  }
  towns.forEach((t, i) => {
    for (const p of t.streets ? streetEnds(t) : [{ x: t.x, z: t.z }]) {
      out.pts.push(p);
      out.group.push(i);
    }
  });
  for (const p of borderPoints(region)) {
    out.pts.push(p);
    out.group.push(lone++);
  }
  return out;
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
  for (const def of poisOf(region.id)) if ('near' in def.at && def.at.as === 'clearing') occ.disk(toWorld(region, def.at.near).x, toWorld(region, def.at.near).z, MAZE_HALF * 2, true); // a maze's clearing is kept open for it (2026-11-28: the land grew thicker, and none broad enough was left)
  const towns = layout.towns.map((t) => ({ ...toWorld(region, t.at), radius: t.radius, town: t }));
  const roadTowns: RoadTown[] = towns.map((t) => ({ x: t.x, z: t.z, radius: t.radius, streets: t.town.plan?.streets }));
  const go = stops(region, layout, roadTowns);
  const roads = [...planRoads(go.pts, roadTowns, layout.width, (rng() * 1e9) >>> 0, go.group), ...go.spurs];
  /** Clear of every site's pad by `m` metres (the occupancy's cells are too coarse to keep a lamp off a sign's; round 13). */
  const offSites = (x: number, z: number, m: number): boolean => w.padsNear(x, z, m).every((p) => padDistance(p, x, z) > m);
  const roadClear = (x: number, z: number, m: number): boolean => {
    for (const r of roads) {
      const reach = r.width / 2 + m;
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1], b = r.pts[i];
        if (nearSegment(x, z, a, b, reach) && segmentDistance(x, z, a, b) < reach) return false;
      }
    }
    return true;
  };

  const props: Prop[] = [];
  const put = (p: Prop, r: number): void => {
    props.push(p);
    occ.disk(p.x, p.z, r, true);
  };
  const courts = w.arenas.flatMap((a) => (a.region === region.id && a.house && ARENA_WAYS[a.bosses[0]!] ? [planWay(a, ARENA_WAYS[a.bosses[0]!]!)] : [])); // (as planWays lays them, below: a town keeps its houses off them)
  const offCourts = (x: number, z: number, m: number): boolean => courts.every((c) => !nearPath(c, x, z, m));
  const civics = civicsLaid(region.id, layTowns(towns, { rng, occ, roads, props, roadClear, offSites, offCourts })); // the towns: their named buildings, their houses along the streets, their lamps (townPlan.ts)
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
  const spawns = planSpawns(region, features, roads, towns.map((t) => ({ x: t.x, z: t.z, radius: t.radius, haven: t.town.haven })), props, rng);
  const landings = harboursOf(region.id).flatMap((h) => landingPaths(h, roads));
  const inLanding = (p: Prop): boolean => inHarbourWay(p.x, p.z, 0.6) || landings.some((s) => onPath(p, s));
  for (let i = props.length - 1; i >= 0; i--) if (props[i]!.kind !== 'house' && inLanding(props[i]!)) props.splice(i, 1); // (nothing strewn on the way down to a pier)
  for (const h of harboursOf(region.id)) props.push(...harbourProps(h)); // its harbours (piers.ts), out past its border: none of the fill, and no post, moves by them
  const ways = planWays(region, props, (x, z) => offSites(x, z, 1.5) && spawns.every((s) => Math.hypot(s.at.x - x, s.at.z - z) > 3));
  const open = (x: number, z: number): boolean => offSites(x, z, 3) && !inHarbourWay(x, z, 2) && ways.every((way) => !nearPath(way, x, z, way.width / 2 + 3)); // no secret, nor its guard, chest or walls, on a site's ground or a court's trail
  const monuments = planMonuments(region, { roads, features, ways, props }, props, spawns); // the realm's monuments find their ground and are raised, once all else is laid (monumentPlan.ts)
  const scenes = planScenes(region, { roads, features, ways, props }, props, spawns, open); // and the secrets' scenes, each at its own spot (scenePlan.ts)
  const pois = planPois(region, features, props, spawns, undefined, open); // after everything, on streams of its own: nothing earlier moves
  for (const site of pois.sites) if (site.def.maze) for (let i = props.length - 1; i >= 0; i--) if (Math.abs(props[i]!.x - site.x) < MAZE_HALF + 2 && Math.abs(props[i]!.z - site.z) < MAZE_HALF + 2) props.splice(i, 1); // nothing of the land stands in a maze's passages (2026-11-28: a rock shut one)
  props.push(...pois.props);
  spawns.push(...pois.spawns);
  sealWings(props); // (round 110: a house's wing that shuts a yard in is taken off its house, before the foes are settled about the walls that stand)
  apartHouses(props); // (2026-11-27: no house's wing through its neighbour: tidyProps.ts)
  clearHouses(props); // (2026-11-27: no tree or rock left standing in a house's walls or wing, the wings now known)
  clearTrunks(props); // (2026-11-27: no trunk through a trunk, a headstone, a fence or a hedge)
  apartMarks(props); // (2026-11-28: no lamp a step from another, no mark in a rock: tidyProps.ts)
  const mouths = w.dungeons.flatMap((d) => (d.layout.region === region.id ? d.layout.doors.filter((o) => !o.b) : []));
  clearDoors(props, mouths); // (2026-12-23: nothing the land scattered stands across a dungeon's way in)
  clearHills(props, (x, z) => hillOver(w.dungeons, x, z)); // nor in the flank of the hill over it
  settleSpawns(region, props, spawns); // (round 110: a foe in a wall, a house's wing among them, is moved out, or left out where no place is near)
  const traders = planTraderLamps(region, props, roadClear, (x, z, m) => offSites(x, z, m), spawns); // and the trader's lamps, the very last (2026-11-06)
  thinLand(region, spawns); // (2026-12-25: and where the land's posts crowd each other, or a place's guard, some are left out: nothing else moves)
  const shutIns = planShutIns(region, props, spawns); // (2026-12-27: and the houses somebody is shut up in, their way in cleared and the posts about it given up)
  peopleOpenGround(region, { features, roads, props, open, quiet: quietOf(towns, pois.sites, traders, shutIns, civics) }, spawns); // (2026-12-29: and single creatures over the ground between, on a stream of their own: openGround.ts)
  layNurseLogs(region.id, props, roads, (x, z, m) => open(x, z) && offSites(x, z, m) && spawns.every((s) => Math.hypot(s.at.x - x, s.at.z - z) > m + 2.5) && features.every((f) => f.kind === 'grove' || Math.hypot(f.x - x, f.z - z) > f.r + 2)); // (2027-01-01: great trunks long down, by Vermont's roads)
  const planted = planGroves(region, { props, spawns, roads, sites: pois.sites, doors: mouths, found: [ // (2027-01-01: and a planted realm's groves, last of all, on a stream of their own: nothing else has moved by them)
    ...towns.map((t) => ({ x: t.x, z: t.z, r: t.radius + 3 })), ...features.map((f) => ({ x: f.x, z: f.z, r: f.r + 3 })), ...pois.sites.map((s) => ({ x: s.x, z: s.z, r: Math.min(s.r, 14) + 4 })),
    ...traders.map((t) => ({ x: t.x, z: t.z, r: 7 })), ...shutIns.map((s) => ({ x: s.house.x, z: s.house.z, r: 14 })), ...scenes.map((s) => ({ x: s.x, z: s.z, r: s.radius + 4 })),
    ...monuments.map((m) => ({ x: m.x, z: m.z, r: m.radius + 4 })), ...monuments.flatMap((m) => m.path ?? []).map((s) => ({ x: (s.a.x + s.b.x) / 2, z: (s.a.z + s.b.z) / 2, r: Math.hypot(s.b.x - s.a.x, s.b.z - s.a.z) / 2 + 2 })),
  ], open: (x, z, m) => roadClear(x, z, m) && offSites(x, z, m) && !inHarbourWay(x, z, m) && landings.every((s) => segmentDistance(x, z, s.a, s.b) > s.width / 2 + m) && ways.every((way) => !nearPath(way, x, z, way.width / 2 + m)) && hillOver(w.dungeons, x, z) <= 0 });
  props.push(...planted);
  keepSights(props, planted, pois.sites, shutIns, mouths); // (2027-01-02: none of them before a lit door, a dungeon's way in, or what somebody sends one for: groves.ts)
  deadenHeath(region.id, props); // (2026-12-31: the trees about the Colour's well, those of the groves among them)
  const plan = bucket(layout, roads, features, ways, pois.sites, traders, shutIns);
  layPaths(plan.segs, monuments.flatMap((m) => m.path ?? [])); // the path from the nearest road to each monument's front
  layPaths(plan.segs, landings); // and from a town's street to its harbour
  BASE.set(plan, { region: region.id, props, spawns });
  plan.civics = civics;
  fill(plan);
  return plan;
}

/** Where nobody of the open ground stands: at a place that is looked at, by a lamp or a lit door, about the middle of a town, and in a haven. */
function quietOf(towns: readonly (XZ & { radius: number; town: { haven?: boolean } })[], pois: readonly PoiSite[], traders: readonly TraderSpot[], shutIns: readonly ShutInSpot[], civics: readonly CivicSite[]): Quiet[] {
  return [
    ...towns.map((t) => ({ x: t.x, z: t.z, clear: t.town.haven ? t.radius + POSTING.lit : POSTING.middle })),
    ...pois.map((p) => ({ x: p.x, z: p.z, clear: p.r + POSTING.place })),
    ...traders.map((t) => ({ x: t.x, z: t.z, clear: POSTING.lit })),
    ...shutIns.map((s) => ({ ...s.step, clear: POSTING.lit })),
    ...civics.map((c) => ({ x: c.x, z: c.z, clear: c.r + 2 })),
  ];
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
    const things = discoveryProps(a); // the marks of its vigils and its altars (round 63; none since they were taken out on 2026-12-08), with the ground about them cleared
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

function bucket(layout: RegionLayout, roads: Road[], features: Feature[], ways: WayPlan[], pois: PoiSite[], traders: TraderSpot[], shutIns: ShutInSpot[]): RegionPlan {
  const plan: RegionPlan = { layout, roads, features, props: new Map(), colliders: new Map(), spawns: new Map(), segs: new Map(), ways, pois, traders, shutIns, civics: [] };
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
  if (!p) {
    plans.set(region.id, (p = buildPlan(region)));
    for (const s of p.shutIns) layStoop(s.house); // (what stands there from now on is a stone's height up: stoops.ts)
  }
  return p;
}

/** How much of the road texture shows at (x, z), 0..1, from the road pieces of its chunk. */
export function roadShare(segs: readonly RoadSeg[] | undefined, x: number, z: number): number {
  if (!segs) return 0;
  let best = 0;
  for (const s of segs) {
    if (!nearSegment(x, z, s.a, s.b, s.width / 2 + 1)) continue;
    const d = segmentDistance(x, z, s.a, s.b);
    const k = 1 - Math.min(1, Math.max(0, (d - s.width / 2 + 1) / 2));
    if (k > best) best = k;
  }
  return best;
}

/** Only nearby road segments can affect placement or contribute to a terrain texel. */
function nearSegment(x: number, z: number, a: XZ, b: XZ, reach: number): boolean {
  return x >= Math.min(a.x, b.x) - reach && x <= Math.max(a.x, b.x) + reach &&
    z >= Math.min(a.z, b.z) - reach && z <= Math.max(a.z, b.z) + reach;
}

/**
 * How far the middle of a road is from (x, z), as a cart road's vertices tell it (2027-01-01; render/shaders/cartRoad.ts): 1 upon it, 0 at `reach` and past it.
 * From a road of another breadth it is so told that the road's edge, `half` from the middle of this realm's own, lies where it does lie.
 */
export function roadWay(segs: readonly RoadSeg[] | undefined, x: number, z: number, half: number, reach: number): number {
  let way = 0;
  for (const s of segs ?? []) {
    const wider = s.width / 2 - half;
    if (!nearSegment(x, z, s.a, s.b, reach + wider)) continue;
    way = Math.max(way, 1 - Math.max(0, segmentDistance(x, z, s.a, s.b) - wider) / reach);
  }
  return Math.min(1, way);
}
