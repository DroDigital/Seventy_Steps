/**
 * Where the monuments stand (data/monuments.ts): each on its site, the land levelled about it (a pad the terrain flattens to, with
 * whatever earth its blueprint heaps or digs), its blueprint's pieces raised (world/monuments/*.ts), its guard's posts, its chest and
 * the paving of its ground. The pads go to the terrain alone, not among the sites the region's plan keeps off (world/placements.ts): a
 * monument is raised last of all in its region (`raiseMonuments`, from world/regionPlan.ts), what stood on its ground taken away and
 * the foes posted there moved to its edge, so nothing laid before it moves, nor any id. Resolved once. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import type { GroundSpec } from '../data/arenaSets';
import { MONUMENTS, type MonumentDef } from '../data/monuments';
import { getRegion } from '../data/regions';
import { WORLD } from '../data/tuning';
import type { ArenaGround } from './arenaGround';
import { landHeight } from './land';
import { makeKit } from './monumentKit';
import { BLUEPRINTS } from './monuments/index';
import { colliderReach, type Prop } from './props';
import { circleFootprint, type Pad } from './sitePads';
import { toWorld } from './worldMap';

export interface MonumentPlace {
  def: MonumentDef;
  region: string;
  x: number;
  z: number;
  y: number;
  front: XZ;
  radius: number; // metres its level ground reaches
  props: Prop[];
  pads: Pad[]; // its level, then what its blueprint heaps or digs
  posts: XZ[]; // where its guard may stand
  chest: XZ | null;
  flask: XZ | null;
  ground?: GroundSpec;
}

export const MONUMENT = {
  blend: 14, // metres the land takes to meet a monument's level
  dry: 1.4, // metres over the sea its level is kept
  clear: 1, // metres past its ground that nothing of the land's own stands
  post: 3, // metres past its ground a foe posted on it is moved to
};

function place(def: MonumentDef): MonumentPlace | null {
  const region = getRegion(def.region);
  if (!region) return null; // (the demo's build keeps only its own realms)
  const [u, v, face] = def.at.site;
  const { x, z } = toWorld(region, [u, v]);
  const front = { x: Math.sin((face * Math.PI) / 180), z: Math.cos((face * Math.PI) / 180) };
  const kit = makeKit({ x, z, y: 0, front }, { ...def.monument, tint: def.monument.tint ?? region.biome.tint }, def.id); // in its realm's stone, unless it has its own
  BLUEPRINTS[def.monument.form](kit);
  let sum = landHeight(x, z);
  for (let k = 0; k < 8; k++) sum += landHeight(x + Math.sin(k * 0.7854) * kit.radius * 0.6, z + Math.cos(k * 0.7854) * kit.radius * 0.6);
  const y = Math.max(WORLD.seaLevel + MONUMENT.dry, sum / 9); // the mean of the land under it: as little cut and heaped as may be
  for (const p of kit.props) p.y += y;
  const pads: Pad[] = [{ kind: 'shape', shape: circleFootprint(x, z, kit.radius), blend: MONUMENT.blend, level: y }, ...kit.pads.map((p) => ({ ...p, level: p.level + y }))];
  return { def, region: region.id, x, z, y, front, radius: kit.radius, props: kit.props, pads, posts: kit.posts, chest: kit.chestAt, flask: kit.flaskAt, ground: kit.ground };
}

let cached: MonumentPlace[] | undefined;

/** Every monument, resolved once. */
export const monumentPlaces = (): readonly MonumentPlace[] => (cached ??= MONUMENTS.flatMap((d) => place(d) ?? []));
export const monumentOf = (id: string): MonumentPlace | undefined => monumentPlaces().find((m) => m.def.id === id);
export const monumentsOf = (region: string): MonumentPlace[] => monumentPlaces().filter((m) => m.region === region);

/** The paved grounds of the monuments within reach of (x, z): what the terrain lays over the land's as it does an arena's floor (world/arenaGround.ts). */
export function monumentGrounds(x: number, z: number, within: number): ArenaGround[] {
  return monumentPlaces().flatMap((m) => (m.ground && Math.hypot(m.x - x, m.z - z) < m.radius + (m.ground.reach ?? 10) + within ? [{ x: m.x, z: m.z, radius: m.radius, front: m.front, spec: m.ground }] : []));
}

/**
 * Raises a region's monuments on the plan as it stands: whatever of the land's own stood on a monument's ground is taken up, a foe posted
 * there is moved out to its edge (keeping its id), and the monument's pieces are added. Mutates `props` and the posts.
 */
export function raiseMonuments(region: string, props: Prop[], posts: readonly { at: { x: number; z: number } }[]): void {
  for (const m of monumentsOf(region)) {
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i]!;
      if (Math.hypot(p.x - m.x, p.z - m.z) < m.radius + Math.max(colliderReach(p), p.w) + MONUMENT.clear) props.splice(i, 1);
    }
    for (const s of posts) {
      const d = Math.hypot(s.at.x - m.x, s.at.z - m.z);
      if (d >= m.radius + MONUMENT.post) continue;
      const [nx, nz] = d > 0.01 ? [(s.at.x - m.x) / d, (s.at.z - m.z) / d] : [m.front.x, m.front.z];
      s.at.x = m.x + nx * (m.radius + MONUMENT.post);
      s.at.z = m.z + nz * (m.radius + MONUMENT.post);
    }
    props.push(...m.props);
  }
}
