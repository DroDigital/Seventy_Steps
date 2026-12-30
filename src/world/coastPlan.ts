/**
 * What grows and lies on the coast (2026-12-22). A realm's plan ends at its border, and past it the ground lay bare to the water: the wood stopped along a
 * ruler's line with the turf. Here the country goes on as it was, thinning to the brink, where only what stands in the wind stands; and along the strand lie
 * the boulders that have come down and the timber the sea has given back (data/coasts.ts says how many). A chunk at a time, for nothing on it is
 * larger than a tree, and nothing of a realm's own plan stands or moves by it. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { createRng, type Rng } from '../core/rng';
import { LANDLESS, type PropKind, type RegionDef } from '../data/regions';
import { WORLD } from '../data/tuning';
import { coastAt, coastOf } from './coast';
import type { Collider } from './colliders';
import { inHarbourWay } from './piers';
import { worldLayout } from './placements';
import { FILL, FILL_PER_CHUNK, ROOM, strewn, weighted } from './planFill';
import { colliderReach, makeProp, worldColliders, type Prop } from './props';
import { regionPlan } from './regionPlan';
import { padDistance } from './sitePads';
import { standable, strandAt } from './terrain';
import { chunkKey, landChunk, regionOfChunk } from './worldMap';

export interface CoastPlan {
  realm: RegionDef;
  props: Prop[];
  colliders: Collider[];
}

const BRINK = 1.6; // metres from a brink that nothing grows nearer than
const ROUND = Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)] as const);

/** What the land's edge is planted and strewn with in a chunk past the border; null on the land, and out at sea. */
export function coastPlan(cx: number, cz: number): CoastPlan | null {
  const land = landChunk(cx, cz);
  if (!land || regionOfChunk(cx, cz)) return null;
  const realm = regionOfChunk(...land)!;
  const [props, colliders]: [Prop[], Collider[]] = [[], []];
  const plan: CoastPlan = { realm, props, colliders };
  if (LANDLESS.has(realm.id)) return plan;
  const rng = createRng(chunkKey(cx, cz) * 5099 + 61);
  const s = WORLD.chunk;
  const others: Prop[] = []; // what the realm's own plan stands here (a pier), and what stands just across the border
  const kept: (XZ & { r: number })[] = []; // ...and the ground a secret by the sea has: its heart, what lies in it, and where its guard stands
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const [plan, key] = [regionPlan(regionOfChunk(cx + dx, cz + dz) ?? realm), chunkKey(cx + dx, cz + dz)];
    others.push(...(plan.props.get(key) ?? []));
    kept.push(...(plan.spawns.get(key) ?? []).map((p) => ({ ...p.at, r: 0.7 })));
  }
  const pads = worldLayout().chunk(cx, cz).pads; // (once the realm is planned: a secret on its cliff lays its own ground)
  for (const p of regionPlan(realm).pois) if (Math.abs(p.x - (cx + 0.5) * s) < s && Math.abs(p.z - (cz + 0.5) * s) < s) kept.push({ x: p.x, z: p.z, r: 2 }, ...[p.chest, p.flask, p.keep, p.vessel, p.errand].flatMap((q) => (q ? [{ ...q, r: 1.6 }] : [])));
  const spread = (p: Prop): number => Math.max(p.w, p.d, colliderReach(p));
  const clear = (x: number, z: number, room: number): boolean =>
    !pads.some((p) => padDistance(p, x, z) < room) && !inHarbourWay(x, z, room) && !kept.some((o) => Math.hypot(o.x - x, o.z - z) < room + o.r) && ![...others, ...props].some((o) => Math.hypot(o.x - x, o.z - z) < room + spread(o));
  /** Stands a prop there, if all of it lies within the chunk (its collider is looked for in no other). */
  const stand = (kind: PropKind, x: number, z: number, roll: Rng, size?: readonly [number, number, number]): boolean => {
    const p = makeProp(kind, x, z, roll, undefined, size);
    const reach = colliderReach(p) + 0.05;
    if (x - reach < cx * s || x + reach > (cx + 1) * s || z - reach < cz * s || z + reach > (cz + 1) * s) return false;
    props.push(p);
    colliders.push(...worldColliders(p));
    return true;
  };

  // The country as it was, wherever there is ground to stand on with room about it, and less of it toward the brink.
  const fill = FILL[realm.biome.texture];
  const own = Object.entries(realm.biome.props) as [PropKind, number][];
  const many = Math.round(realm.biome.density * (FILL_PER_CHUNK + 0.5));
  for (let k = 0; k < many; k++) {
    const [x, z] = [(cx + rng()) * s, (cz + rng()) * s];
    const f = strewn(x, z);
    const [thin, roll, pick] = [rng(), rng(), rng()];
    if (thin > 0.12 + 0.88 * f) continue;
    const kind = own.length && roll < 0.5 / (FILL_PER_CHUNK + 0.5) ? weighted(own, pick) : weighted(fill.map(([p, w]) => [p, p === 'tree' ? w * (0.3 + 3.4 * f) : p === 'rock' ? w * (1.6 - 1.2 * f) : w] as const), pick);
    if (kind === 'house' || kind === 'tower' || kind === 'spire' || kind === 'pyramid' || kind === 'ruin') continue; // (nothing is built on what the sea is taking)
    const at = strandAt(x, z);
    const c = at && !at.face && !at.foot && at.beach < 0.4 ? coastAt(x, z) : null;
    if (!c || rng() > Math.min(1, (0.3 - c.past / 14) * 1.2)) continue; // (a third as thick within reach of the spray as well back from it)
    const room = ROOM[kind] ?? 1.6;
    if (ROUND.some(([a, b]) => !standable(x + a * BRINK, z + b * BRINK)) || !clear(x, z, room)) continue;
    stand(kind, x, z, rng);
  }

  // The strand: boulders in twos and threes along the water's edge, in it and above it; and driftwood at the height the storms leave it.
  const coast = coastOf(realm.id);
  const boulders = Math.round((coast.boulders * s) / 100);
  for (let k = 0; k < boulders; k++) {
    const [x, z] = [(cx + rng()) * s, (cz + rng()) * s];
    const n = 1 + Math.floor(rng() * 3);
    const at = strandAt(x, z);
    if (!at || at.face || at.foot || at.y > WORLD.seaLevel + 1.7 || at.y < WORLD.seaLevel - 1) continue;
    for (let i = 0; i < n; i++) {
      const [a, d, w] = [rng() * Math.PI * 2, i * (1.2 + rng()), (0.5 + 1.1 * rng() * rng()) * (i ? 0.7 : 1)];
      const [px, pz] = [x + Math.cos(a) * d, z + Math.sin(a) * d];
      const here = strandAt(px, pz);
      if (!here || here.face || here.foot || !clear(px, pz, w * 0.6)) continue;
      stand('rock', px, pz, rng, [w, 0, w * (0.7 + 0.35 * rng())]);
    }
  }
  const trunks = Math.round(coast.timber * 4); // (most of a chunk is sea or turf: a quarter of the throws or fewer come down on a strand)
  for (let k = 0; k < trunks; k++) {
    const [x, z] = [(cx + rng()) * s, (cz + rng()) * s];
    const at = strandAt(x, z);
    if (!at || at.beach < 0.5 || at.face || at.foot || at.y < WORLD.seaLevel + 0.25 || at.y > WORLD.seaLevel + 1.6 || !clear(x, z, 1.4)) continue;
    stand('log', x, z, rng);
  }
  return plan;
}
