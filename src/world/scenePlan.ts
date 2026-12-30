/**
 * Where the secrets' scenes are set (docs/POI_SCENES.md; world/scenes/*.ts). A secret stands where the land has its like (world/poiSpots.ts):
 * its scene is raised there, facing as the spot does, in the stead of what the feature had. `planScenes`, called by world/regionPlan.ts once
 * the monuments stand, levels the ground softly (a pad the terrain flattens to from then on), takes up what the land had on it, stands the
 * scene's pieces, and stands the realm's own growth again about its rim. A scene that says `land` levels nothing: each piece stands at its own
 * foot (a strand, a street). A maze's is set in its passages once those are laid (world/poiPlan.ts). Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import type { GroundSpec } from '../data/arenaSets';
import { poisOf, type PoiDef } from '../data/pois';
import { getRegion, type RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import type { ArenaGround } from './arenaGround';
import type { Living, Pool } from './enclosure';
import { landHeight } from './land';
import { blendTint, dressRim, monumentsOf } from './monumentPlan';
import { SOFT, type SiteWorld } from './monumentSite';
import { worldLayout, type SpawnPoint } from './placements';
import { spots, type Spot } from './poiSpots';
import { reaches, type Prop } from './props';
import { circleFootprint, padDistance, type Pad } from './sitePads';
import { makeSceneKit, type SceneKit } from './sceneKit';
import { SCENES } from './scenes/index';
import { surface } from './terrain';
import { realmAt } from './worldMap';

export interface ScenePlace {
  def: PoiDef;
  region: string;
  x: number;
  z: number;
  y: number; // the level of its ground (the land's at its middle, where nothing was levelled)
  r: number; // metres its influence reaches: its spot's
  front: XZ;
  radius: number; // metres its ground reaches
  paved: number; // ...and how far of that is its own floor
  props: Prop[];
  pads: Pad[];
  posts: XZ[];
  chest: XZ | null;
  flask: XZ | null;
  keep: XZ | null;
  vessel: XZ | null;
  ground?: GroundSpec;
  fx?: { x: number; y: number; z: number; r?: number };
  living: Living[]; // its pools, and what its pieces breathe
}

export const SCENE = {
  blend: [2.5, 9], // metres the land takes to meet its level: as much as it has room for, between these
  dry: 1.2, // metres over the sea its level is kept
  clear: 0.6, // metres past its ground that nothing of the land's own stands
  paved: 0.72, // the share of its ground that is its own floor, unless it says
  off: 1.5, // metres its ground keeps from a road, a site's ground, a monument's
};

const FEATURED: ReadonlySet<Prop['kind']> = new Set(['rock', 'monolith', 'pillar', 'grave', 'cross', 'ruin', 'wall', 'obelisk', 'altar', 'spire', 'tower', 'cone', 'block', 'globe', 'pyramid', 'firepit', 'log', 'stump']); // what a feature is built of, beside its growth

/** A scene raised on a site at height 0: its kit, with everything it stood. */
function raise(def: PoiDef, region: RegionDef, x: number, z: number, front: XZ, cell?: (i: number, j: number) => XZ): SceneKit {
  const kit = makeSceneKit({ x, z, y: 0, front }, { tint: region.biome.tint }, def.id);
  if (cell) kit.cell = (i, j) => { const p = cell(i, j); return kit.frame(p.x, p.z); };
  SCENES[def.id]!(kit);
  return kit;
}

/** Metres from (x, z) to what its level may not reach into: a site's ground or a monument's. */
function room(region: string, x: number, z: number): number {
  let best = Infinity;
  for (const p of worldLayout().pads) best = Math.min(best, padDistance(p, x, z));
  for (const m of monumentsOf(region)) best = Math.min(best, Math.hypot(m.x - x, m.z - z) - m.radius);
  return best;
}

/** A pool of the scene in the world: the sheet of its water (world/enclosure.ts `Pool`). */
function poolOf(kit: SceneKit, p: SceneKit['pools'][number], y: number): Pool {
  const [a0, c0] = p.at;
  const { shape } = p;
  const pts = typeof shape === 'number'
    ? Array.from({ length: 20 }, (_, k) => kit.at(a0 + Math.cos((k / 20) * Math.PI * 2) * shape, c0 + Math.sin((k / 20) * Math.PI * 2) * shape))
    : shape.map(([a, c]) => kit.at(a + a0, c + c0));
  const at = kit.at(a0, c0);
  const [o, f] = [kit.at(0, 0), p.flow && kit.at(p.flow[0], p.flow[1])];
  return { kind: 'pool', x: at.x, z: at.z, pts, y: y - p.under, tint: p.tint, foam: p.foam, bank: p.bank, ...(p.glow && { glow: p.glow }), ...(f && { flow: { x: f.x - o.x, z: f.z - o.z } }) };
}

/** A raised kit as a place at height `y`, its pieces moved up to it (or each to the land under it). */
function placeOf(def: PoiDef, region: RegionDef, spot: Spot, front: XZ, kit: SceneKit, y: number, pads: Pad[]): ScenePlace {
  for (const p of kit.props) p.y += kit.land ? surface(p.x, p.z) : y;
  const paved = Math.min(kit.radius, kit.paved ?? kit.radius * SCENE.paved);
  const at = kit.fxAt && kit.at(kit.fxAt.a, kit.fxAt.c);
  return {
    def, region: region.id, x: spot.x, z: spot.z, y, r: spot.r, front, radius: kit.radius, paved, props: kit.props, pads, posts: kit.posts, chest: kit.chestAt, flask: kit.flaskAt, keep: kit.keepAt, vessel: kit.vesselAt,
    ...(kit.ground && { ground: { ...kit.ground, tint: blendTint(kit.ground.tint ?? region.biome.tint, region.biome.tint) } }),
    ...(at && { fx: { ...at, y: (kit.land ? surface(at.x, at.z) : y) + kit.fxAt!.y, ...(kit.fxAt!.r !== undefined && { r: kit.fxAt!.r }) } }),
    living: [...kit.pools.map((p) => poolOf(kit, p, y)), ...kit.court.emits],
  };
}

const laid = new Map<string, ScenePlace[]>();

/** Raises the region's scenes at their spots: lays their ground, takes up what the land had on it and stands their pieces. Mutates `props`. */
export function planScenes(region: RegionDef, world: SiteWorld, props: Prop[], posts: readonly SpawnPoint[], open: (x: number, z: number) => boolean): ScenePlace[] {
  const out: ScenePlace[] = [];
  laid.set(region.id, out);
  const spotOf = spots(region, world.features, props, posts, open, world.roads, world.ways);
  const reachOf = reaches();
  const mine = poisOf(region.id).filter((d) => SCENES[d.id] && !d.maze).map((def) => ({ def, spot: spotOf(def) })); // (all found before any is raised: none moves another)
  for (const { def, spot } of mine) {
    if (!spot) continue;
    const front = { x: Math.sin(spot.yaw), z: Math.cos(spot.yaw) };
    const kit = raise(def, region, spot.x, spot.z, front);
    const R = kit.radius;
    let sum = landHeight(spot.x, spot.z);
    for (let k = 0; k < 8; k++) sum += landHeight(spot.x + Math.sin(k * 0.7854) * R * 0.6, spot.z + Math.cos(k * 0.7854) * R * 0.6);
    const y = kit.land ? surface(spot.x, spot.z) : Math.max(WORLD.seaLevel + SCENE.dry, sum / 9);
    const blend = Math.min(SCENE.blend[1]!, Math.max(SCENE.blend[0]!, room(region.id, spot.x, spot.z) - R));
    const own = kit.pads.map((p) => ({ ...p, level: (p as { level: number }).level + y }) as Pad);
    const paved = Math.min(R, kit.paved ?? R * SCENE.paved);
    const pads: Pad[] = kit.land ? own : [
      { kind: 'shape', shape: circleFootprint(spot.x, spot.z, R), blend, level: y, grows: true },
      { kind: 'shape', shape: circleFootprint(spot.x, spot.z, paved * 0.9), blend: 0.01, level: y },
      ...own,
    ];
    const s = placeOf(def, region, spot, front, kit, y, pads);
    if (!kit.land) dressRim(s, region);
    for (const p of pads) worldLayout().lay(p);
    const solids = s.props.filter((p) => !p.set?.walk);
    const featured = 'feature' in def.at && def.at.feature !== 'grove';
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i]!;
      const d = Math.hypot(p.x - spot.x, p.z - spot.z);
      const reach = Math.max(reachOf(p), SOFT.has(p.kind) ? p.w : 0);
      const gone = kit.land
        ? SOFT.has(p.kind) && solids.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < reachOf(q) + reach + 0.4) // (a street, a strand: what stands where its pieces do)
        : (d < R + reach + SCENE.clear && p.kind !== 'house') || (featured && d < spot.r + 1.5 && FEATURED.has(p.kind)); // (and all its feature was built of, however far that ran)
      if (gone) props.splice(i, 1);
      else if (!kit.land && d < R + blend + 2 && p.kind !== 'set' && Math.abs(p.y - landHeight(p.x, p.z)) < 0.3) p.y = surface(p.x, p.z); // what stands on the slope about it stands on the land as it now lies
    }
    props.push(...s.props);
    out.push(s);
  }
  return out;
}

/** What stands in a maze's passages: its scene in the frame its mouth looks out of, `cell` the middle of each passage. */
export function mazeScene(region: RegionDef, def: PoiDef, spot: Pick<Spot, 'x' | 'z' | 'r'>, cell: (i: number, j: number) => XZ): ScenePlace | undefined {
  if (!SCENES[def.id]) return undefined;
  const front = { x: 0, z: -1 };
  const kit = raise(def, region, spot.x, spot.z, front, cell);
  kit.land = true;
  const s = placeOf(def, region, { ...spot, yaw: Math.PI }, front, kit, surface(spot.x, spot.z), []);
  const all = laid.get(region.id);
  all?.splice(0, all.length, ...all.filter((o) => o.def.id !== def.id), s);
  return s;
}

/** A region's scenes: those of its plan, once it is made (monumentsOf makes it, if it was not). */
export function scenesOf(region: string): readonly ScenePlace[] {
  if (!laid.has(region) && getRegion(region)) monumentsOf(region);
  return laid.get(region) ?? [];
}
export const sceneOf = (region: string, id: string): ScenePlace | undefined => scenesOf(region).find((s) => s.def.id === id);

/** The floors of the scenes within reach of (x, z), as `monumentGrounds`. */
export function sceneGrounds(x: number, z: number, within: number): ArenaGround[] {
  const region = realmAt(x, z);
  if (!region) return [];
  return scenesOf(region.id).flatMap((s) => (s.ground && Math.hypot(s.x - x, s.z - z) < s.paved + (s.ground.reach ?? 10) + within ? [{ x: s.x, z: s.z, radius: s.paved, front: s.front, spec: s.ground }] : []));
}
