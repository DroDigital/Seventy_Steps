/**
 * Where the monuments stand (data/monuments.ts; docs/MONUMENTS.md). A row names a place it would like; the monument finds its own ground
 * when its realm is laid (`planMonuments`, called by world/regionPlan.ts once everything else stands): the nearest place to that one that
 * is dry, level enough, inside the realm, off every site's ground and court, clear of every road, feature and thing built, and apart from
 * the realm's other monuments (world/monumentSite.ts). So however the land is laid, now or after a change to it, no monument stands on a
 * road, in a town or on another place's ground. There the land is levelled (a pad the terrain flattens to from then on: `WorldLayout.lay`),
 * its blueprint is raised (world/monuments/*.ts) facing the nearest road, a path is laid from that road to its front, what the land had on
 * its ground is taken up and the foes posted there moved to its edge keeping their ids, and the realm's own growth and stones are stood
 * again about its rim so it is part of the land it stands in. Nothing laid before it moves. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { createRng } from '../core/rng';
import type { GroundSpec } from '../data/arenaSets';
import { MONUMENTS, type MonumentDef } from '../data/monuments';
import { getRegion, type PropKind, type RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import type { ArenaGround } from './arenaGround';
import type { Living } from './enclosure';
import { landHeight } from './land';
import { dressMonument } from './monumentDress';
import { findSite, roadNear, SOFT, type SiteWorld } from './monumentSite';
import { BLUEPRINTS } from './monuments/index';
import { makeSceneKit, type SceneKit } from './sceneKit';
import { worldLayout } from './placements';
import { colliderReach, propAt, propColliders, type Prop } from './props';
import { segmentDistance } from './roads';
import { circleFootprint, type Pad } from './sitePads';
import { surface } from './terrain';
import { chunkKey, chunkOf, realmAt, toWorld } from './worldMap';

export interface MonumentPlace {
  def: MonumentDef;
  region: string;
  x: number;
  z: number;
  y: number;
  front: XZ;
  radius: number; // metres its level ground reaches
  paved: number; // ...and how far of that is its own floor: beyond it the land's ground and growth come back
  props: Prop[]; // its pieces, and the realm's own things stood again about its rim
  pads: Pad[]; // its level, the floor nothing grows on, then what its blueprint heaps or digs
  posts: XZ[]; // where its guard may stand
  chest: XZ | null;
  flask: XZ | null;
  ground?: GroundSpec;
  path: { a: XZ; b: XZ; width: number } | null; // the way to its front from the nearest road
  living: Living[]; // what it breathes: its fires' smoke, its mists (render/courtLife.ts)
}

export const MONUMENT = {
  blend: 14, // metres the land takes to meet a monument's level
  dry: 1.4, // metres over the sea its level is kept
  clear: 1, // metres past its ground that nothing of the land's own stands
  post: 3, // metres past its ground a foe posted on it is moved to
  paved: 0.7, // the share of its ground that is its own floor, unless its blueprint says
  path: { most: 230, width: 2.6 }, // metres a path is laid to a road, at the most, and how broad
  rim: { each: 0.5, gap: 2.8, way: 30 }, // the land's things stood again about its rim: one for every so many metres of its radius, this far from any piece, none within so many degrees of its front
};

/** A floor's colour leaned toward the land's own, so it reads as that realm's stone and earth. */
export const blendTint = (a: readonly [number, number, number], b: readonly [number, number, number]): [number, number, number] => [a[0] * 0.6 + b[0] * 0.4, a[1] * 0.6 + b[1] * 0.4, a[2] * 0.6 + b[2] * 0.4];

/** A blueprint raised on a site: its kit, with everything it stood. */
function raise(def: MonumentDef, region: RegionDef, x: number, z: number, front: XZ): SceneKit {
  const kit = makeSceneKit({ x, z, y: 0, front }, { ...def.monument, tint: def.monument.tint ?? region.biome.tint }, def.id); // in its realm's stone, unless it has its own
  kit.radius = 18; // (as the monuments' own kit has it)
  BLUEPRINTS[def.monument.form](kit);
  dressMonument(kit, def);
  return kit;
}

/** The realm's own things for a monument's rim, by the biome's weights: what grows and lies there, nothing built. */
function rimKinds(region: RegionDef): PropKind[] {
  const own = (Object.entries(region.biome.props) as [PropKind, number][]).filter(([k]) => SOFT.has(k) && k !== 'ruin' && k !== 'grave' && k !== 'wall' && k !== 'fence');
  return own.flatMap(([k, n]) => Array<PropKind>(Math.max(1, Math.round(n))).fill(k));
}

/** Stands the realm's own trees and stones again about a monument's rim (or a secret's scene's: scenePlan.ts), off its floor, its way in and everything it built. */
export function dressRim(m: Pick<MonumentPlace, 'x' | 'z' | 'y' | 'front' | 'radius' | 'paved' | 'props' | 'pads' | 'posts' | 'chest' | 'flask'>, region: RegionDef): void {
  const kinds = rimKinds(region);
  if (!kinds.length) return;
  const rng = createRng((Math.round(m.x) * 73856093) ^ (Math.round(m.z) * 19349663) ^ WORLD.seed);
  const solids = m.props.flatMap((p) => propColliders(p).map((c) => ({ p, c })));
  const facing = Math.atan2(m.front.x, m.front.z);
  const want = Math.round(m.radius * MONUMENT.rim.each);
  for (let k = 0, tries = 0; k < want && tries < want * 14; tries++) {
    const [a, d] = [rng() * Math.PI * 2, m.paved + 2 + rng() * (m.radius + 1 - m.paved - 2)];
    const turn = Math.abs(((a - facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (turn < (MONUMENT.rim.way * Math.PI) / 180) continue; // the way in stays open
    const [x, z] = [m.x + Math.sin(a) * d, m.z + Math.cos(a) * d];
    const near = (q: XZ | null): boolean => !!q && Math.hypot(q.x - x, q.z - z) < MONUMENT.rim.gap;
    if (solids.some(({ p }) => Math.hypot(p.x - x, p.z - z) < colliderReach(p) + MONUMENT.rim.gap) || m.posts.some(near) || near(m.chest) || near(m.flask)) continue;
    if (m.pads.slice(2).some((p) => p.kind === 'shape' && p.shape.dist(x, z) < p.blend + 1)) continue; // not on its stairs, mounds or pits
    const prop = propAt(kinds[Math.floor(rng() * kinds.length)]!, x, m.y, z, rng);
    m.props.push(prop);
    solids.push({ p: prop, c: propColliders(prop)[0]! });
    k++;
  }
}

const laid = new Map<string, MonumentPlace[]>();
let planner: ((region: RegionDef) => unknown) | undefined;
/** world/regionPlan.ts says how a region's plan is made, so a region's monuments can be asked for before its plan was. */
export const setMonumentPlanner = (fn: (region: RegionDef) => unknown): void => void (planner = fn);

/**
 * Finds ground for the region's monuments in the plan as it stands and raises them there: lays their pads, takes up what the land had on
 * their ground (and on the path to each), moves the foes posted there to its edge, and adds their pieces. Mutates `props` and the posts.
 */
export function planMonuments(region: RegionDef, world: SiteWorld, props: Prop[], posts: readonly { at: { x: number; z: number } }[]): MonumentPlace[] {
  const out: MonumentPlace[] = [];
  laid.set(region.id, out);
  for (const def of MONUMENTS) {
    if (def.region !== region.id) continue;
    const [u, v, face] = def.at.site;
    const hint = toWorld(region, [u, v]);
    const radius = raise(def, region, 0, 0, { x: 0, z: 1 }).radius; // (raised once at no place, to learn how broad it is)
    const at = findSite(region, world, hint, radius, MONUMENT.blend, out);
    if (!at) continue; // (no ground in the whole realm: tests/monuments.test.ts holds that there always is)
    const road = roadNear(world.roads, at.x, at.z);
    const toRoad = road && road.d < 400 ? Math.hypot(road.x - at.x, road.z - at.z) : 0;
    const front = toRoad > 1 ? { x: (road!.x - at.x) / toRoad, z: (road!.z - at.z) / toRoad } : { x: Math.sin((face * Math.PI) / 180), z: Math.cos((face * Math.PI) / 180) };
    const kit = raise(def, region, at.x, at.z, front);
    let sum = landHeight(at.x, at.z);
    for (let k = 0; k < 8; k++) sum += landHeight(at.x + Math.sin(k * 0.7854) * radius * 0.6, at.z + Math.cos(k * 0.7854) * radius * 0.6);
    const y = Math.max(WORLD.seaLevel + MONUMENT.dry, sum / 9); // the mean of the land under it: as little cut and heaped as may be
    for (const p of kit.props) p.y += y;
    const paved = Math.min(radius, kit.paved ?? radius * MONUMENT.paved);
    const pads: Pad[] = [
      { kind: 'shape', shape: circleFootprint(at.x, at.z, radius), blend: MONUMENT.blend, level: y, grows: true },
      { kind: 'shape', shape: circleFootprint(at.x, at.z, paved * 0.9), blend: 0.01, level: y },
      ...kit.pads.map((p) => ({ ...p, level: p.level + y })),
    ];
    const edge = { x: at.x + front.x * radius, z: at.z + front.z * radius };
    const path = road && road.d - radius > 1 && road.d - radius < MONUMENT.path.most ? { a: edge, b: { x: road.x, z: road.z }, width: MONUMENT.path.width } : null;
    const m: MonumentPlace = { def, region: region.id, x: at.x, z: at.z, y, front, radius, paved, props: kit.props, pads, posts: kit.posts, chest: kit.chestAt, flask: kit.flaskAt, ground: kit.ground && { ...kit.ground, tint: blendTint(kit.ground.tint ?? region.biome.tint, region.biome.tint) }, path, living: kit.court.emits };
    dressRim(m, region);
    for (const p of pads) worldLayout().lay(p);
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i]!;
      const d = Math.hypot(p.x - at.x, p.z - at.z);
      if (d < radius + Math.max(colliderReach(p), p.w) + MONUMENT.clear || (path && SOFT.has(p.kind) && segmentDistance(p.x, p.z, path.a, path.b) < path.width / 2 + Math.max(colliderReach(p), 0.4))) props.splice(i, 1);
      else if (d < radius + MONUMENT.blend + 2 && p.kind !== 'set' && Math.abs(p.y - landHeight(p.x, p.z)) < 0.3) p.y = surface(p.x, p.z); // what stands on the slope about it stands on the land as it now lies
    }
    for (const s of posts) {
      const d = Math.hypot(s.at.x - at.x, s.at.z - at.z);
      if (d >= radius + MONUMENT.post) continue;
      const [nx, nz] = d > 0.01 ? [(s.at.x - at.x) / d, (s.at.z - at.z) / d] : [-front.x, -front.z];
      s.at.x = at.x + nx * (radius + MONUMENT.post);
      s.at.z = at.z + nz * (radius + MONUMENT.post);
    }
    props.push(...m.props);
    out.push(m);
  }
  return out;
}

/** A region's monuments (its plan is made if it was not). */
export function monumentsOf(region: string): readonly MonumentPlace[] {
  const r = getRegion(region);
  if (!laid.has(region) && r) planner?.(r);
  return laid.get(region) ?? [];
}
/** Every monument of every realm. */
export const monumentPlaces = (): readonly MonumentPlace[] => [...new Set(MONUMENTS.map((d) => d.region))].flatMap((r) => monumentsOf(r));
export const monumentOf = (id: string): MonumentPlace | undefined => {
  const def = MONUMENTS.find((d) => d.id === id);
  return def && monumentsOf(def.region).find((m) => m.def.id === id);
};

/** The paved grounds of the monuments within reach of (x, z): what the terrain lays over the land's as it does an arena's floor (world/arenaGround.ts). */
export function monumentGrounds(x: number, z: number, within: number): ArenaGround[] {
  const region = realmAt(x, z);
  if (!region) return [];
  return monumentsOf(region.id).flatMap((m) => (m.ground && Math.hypot(m.x - x, m.z - z) < m.paved + (m.ground.reach ?? 10) + within ? [{ x: m.x, z: m.z, radius: m.paved, front: m.front, spec: m.ground }] : []));
}

/** Lays paths (a monument's, a harbour's) among the road pieces the ground is drawn with (the plan's `segs`, by chunk). */
export function layPaths(segs: Map<number, { a: XZ; b: XZ; width: number }[]>, paths: readonly { a: XZ; b: XZ; width: number }[]): void {
  for (const path of paths) {
    const { a, b, width } = path;
    for (let cx = chunkOf(Math.min(a.x, b.x) - width); cx <= chunkOf(Math.max(a.x, b.x) + width); cx++) {
      for (let cz = chunkOf(Math.min(a.z, b.z) - width); cz <= chunkOf(Math.max(a.z, b.z) + width); cz++) {
        const k = chunkKey(cx, cz);
        segs.get(k)?.push(path) ?? segs.set(k, [path]);
      }
    }
  }
}
