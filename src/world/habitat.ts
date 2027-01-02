/**
 * What kind of ground a spot of a realm is (2026-12-29; data/habitats.ts has who keeps to which): how much of a wood, a burying ground, a ruin,
 * a ring of stones or a street it is, whether a road runs by, whether the sea is near, and whether it lies high or low; each from 0 to 1.
 * Read off what the plan has laid. Pure.
 */

import type { XZ } from '../core/geom';
import { GROUNDS, type Ground, type Habitat } from '../data/habitats';
import type { RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import type { Prop } from './props';
import type { Road } from './roads';
import { standable, surface } from './terrain';
import { regionAt } from './worldMap';

/** What each thing that stands on the land tells of the ground about it, within how many metres, and how many of them make it wholly that. */
const TELLS: Partial<Record<Prop['kind'], { ground: Ground; within: number; of: number }>> = {
  tree: { ground: 'wood', within: 15, of: 7 }, pine: { ground: 'wood', within: 15, of: 7 }, stump: { ground: 'wood', within: 15, of: 14 },
  grave: { ground: 'graves', within: 14, of: 4 }, cross: { ground: 'graves', within: 14, of: 4 },
  ruin: { ground: 'ruins', within: 14, of: 3 }, pillar: { ground: 'ruins', within: 14, of: 4 }, wall: { ground: 'ruins', within: 10, of: 3 }, block: { ground: 'ruins', within: 16, of: 2 },
  monolith: { ground: 'stones', within: 16, of: 3 }, obelisk: { ground: 'stones', within: 16, of: 1 }, altar: { ground: 'stones', within: 16, of: 1 }, rock: { ground: 'stones', within: 10, of: 8 },
  spire: { ground: 'stones', within: 18, of: 1 }, tower: { ground: 'stones', within: 18, of: 1 }, cone: { ground: 'stones', within: 18, of: 1 }, pyramid: { ground: 'stones', within: 18, of: 1 }, globe: { ground: 'stones', within: 18, of: 1 },
  house: { ground: 'houses', within: 22, of: 2 }, steeple: { ground: 'houses', within: 22, of: 1 },
};
const CELL = 24; // metres: wider than any of them tells
const ROAD = 13; // metres from a road's edge that are still its verge
const SEA = 34; // metres from the water that are still its shore
const HILL = { about: 36, rise: 3.5 } as const; // a spot this many metres over the ground so far about it is wholly high; as far under it, wholly low
const AROUND = Array.from({ length: 8 }, (_, k) => ({ x: Math.sin((k * Math.PI) / 4), z: Math.cos((k * Math.PI) / 4) }));

export type Grounds = Record<Ground, number>;

interface RoadBy {
  at: XZ; // the nearest point of a road
  edge: number; // metres to its edge (less than nothing: on the road)
}

/** The nearest point of any of `roads` to (x, z). */
export function roadBy(roads: readonly Road[], x: number, z: number): RoadBy | null {
  let [edge, px, pz] = [Infinity, 0, 0];
  for (const r of roads) for (let i = 1; i < r.pts.length; i++) {
    const [a, b, half] = [r.pts[i - 1]!, r.pts[i]!, r.width / 2];
    const far = edge + half;
    if ((x < a.x - far && x < b.x - far) || (x > a.x + far && x > b.x + far) || (z < a.z - far && z < b.z - far) || (z > a.z + far && z > b.z + far)) continue;
    const [ux, uz] = [b.x - a.x, b.z - a.z];
    const t = Math.max(0, Math.min(1, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz || 1)));
    const [qx, qz] = [a.x + ux * t, a.z + uz * t];
    const d = Math.hypot(qx - x, qz - z) - half;
    if (d < edge) [edge, px, pz] = [d, qx, qz];
  }
  return edge < Infinity ? { at: { x: px, z: pz }, edge } : null;
}

export interface HabitatMap {
  /** The kinds of ground (x, z) is. */
  at(x: number, z: number): Grounds;
  /** The nearest thing there that makes it one of `kinds`, to be turned to. */
  thing(x: number, z: number, kinds: Habitat['on']): XZ | null;
}

export function habitatOf(region: RegionDef, props: readonly Prop[], roads: readonly Road[]): HabitatMap {
  const cells = new Map<string, Prop[]>();
  for (const p of props) {
    if (!TELLS[p.kind]) continue;
    const k = `${Math.floor(p.x / CELL)},${Math.floor(p.z / CELL)}`;
    cells.get(k)?.push(p) ?? cells.set(k, [p]);
  }
  /** Each thing that tells of (x, z). */
  const each = (x: number, z: number, see: (p: Prop, tell: NonNullable<(typeof TELLS)['tree']>, d: number) => void): void => {
    const [i, j] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of cells.get(`${i + a},${j + b}`) ?? []) {
      const tell = TELLS[p.kind]!;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < tell.within) see(p, tell, d);
    }
  };
  return {
    at(x, z) {
      const g = Object.fromEntries(GROUNDS.map((k) => [k, 0])) as Grounds;
      each(x, z, (_, tell) => (g[tell.ground] = Math.min(1, g[tell.ground] + 1 / tell.of)));
      g.road = Math.max(0, Math.min(1, 1.4 - (roadBy(roads, x, z)?.edge ?? Infinity) / ROAD));
      const y = surface(x, z);
      const about = AROUND.map((a) => ({ x: x + a.x * HILL.about, z: z + a.z * HILL.about })).filter((p) => regionAt(p.x, p.z)?.id === region.id);
      if (about.length) {
        const over = (y - about.reduce((n, p) => n + surface(p.x, p.z), 0) / about.length) / HILL.rise;
        g.high = Math.max(0, Math.min(1, over));
        g.low = Math.max(0, Math.min(1, -over));
      }
      const wet = AROUND.filter((a) => !standable(x + a.x * SEA, z + a.z * SEA) || surface(x + a.x * SEA, z + a.z * SEA) < WORLD.seaLevel).length;
      g.shore = Math.min(1, wet / 2);
      g.open = Math.max(0, 1 - Math.max(g.wood, g.houses, g.ruins, g.graves));
      return g;
    },
    thing(x, z, kinds) {
      let [best, at]: [number, XZ | null] = [Infinity, null];
      each(x, z, (p, tell, d) => {
        if (kinds[tell.ground] && d < best) [best, at] = [d, { x: p.x, z: p.z }];
      });
      return at;
    },
  };
}
