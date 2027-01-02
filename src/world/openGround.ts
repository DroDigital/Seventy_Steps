/**
 * The open ground between a realm's places, peopled one creature at a time (2026-12-29; the numbers and the why: data/openGround.ts and
 * docs/LEVEL_DESIGN.md, "The open ground"). When everything else of the realm is laid and settled:
 *   1. The groups that stand together with no place to hold are parted: about a camp's fire, in a ruin, a ring of stones or a graveyard a
 *      few stay, and of a pair on the road one; and a greater one by the wayside leaves it. Whoever goes keeps its id and its kind, and is found somewhere else to be.
 *   2. The ground is filled by blue noise: no spot nearer than the realm's `apart` to any other creature, and no hole left that would take
 *      one. First the few greater ones, off the roads and in the open; then the roads' verges; then the ground that some creature of the
 *      realm would rather keep to (data/habitats.ts); then the rest.
 *   3. Who stands there is the realm's own table, weighed by the ground, by who has been met too often already, and by who stands next to it.
 * All of it on a stream of its own, so that nothing planned before it moves. Their ids are the land's, `p:<region>:w<n>`. Pure.
 */

import type { XZ } from '../core/geom';
import { createRng, hash2, type Rng } from '../core/rng';
import { crowdWeight, guardMost } from '../data/crowdTuning';
import { HABITATS, type Habitat } from '../data/habitats';
import { OPEN_GROUND, POSTING, type Doing } from '../data/openGround';
import { VERMIN_PRESS } from '../data/regionPress';
import type { RegionDef } from '../data/regions';
import { getEntity, paramsOf } from '../data/registry';
import type { EntityDef } from '../data/schema';
import { START_SIGN } from '../data/sites';
import { WORLD } from '../data/tuning';
import { ofTheLand } from './crowds';
import type { Feature } from './features';
import { habitatOf, roadBy, type Grounds } from './habitat';
import { worldLayout, type SpawnPoint } from './placements';
import { FIRST_HOUR, gentle, groundOf, radiusOf } from './planSpawns';
import type { Prop } from './props';
import type { Road } from './roads';
import { surface } from './terrain';
import { DIRS, regionRect } from './worldMap';

const SEED = 0x09e7; // its own stream
const CELL = 7; // metres between the spots that are tried
const VERGE = 5; // ...and along a road
const FIT = 3; // how much rather than bare ground a creature must keep to a spot for it to be filled before the rest
const UNSEEN = 18; // metres from one that only a sunken mind sees: it is no company
const TOGETHER = 16; // metres between two who come to one fight (AI.call)
const NEXT = 2.3; // times `apart`: whoever is this near is met next
const AGAIN = [1, 0.2, 0.01]; // how likely one more of a kind is, by how many of it are next to it already
const SHORT = 0.85; // a kind with more than this many times its share of the land's posts waits for the last round
const PACK_AGAIN = [1, 0.8, 0.35]; // ...and of vermin, or a kind that goes about together

/** What the plan has laid that is not to be crowded: a spot, and how far to keep from it. */
export interface Quiet extends XZ {
  clear: number;
}

export interface Laid {
  features: readonly Feature[];
  roads: readonly Road[];
  props: readonly Prop[];
  quiet: readonly Quiet[]; // places, traders, lit doors, the middles of towns, a haven's whole ground
  open: (x: number, z: number) => boolean; // off a site's ground, a court's way and a harbour's
}

/** One of the open ground's own, not of the posts it was peopled round. */
export const isSpread = (s: Pick<SpawnPoint, 'id'>): boolean => /^p:[^:]+:w/.test(s.id);

const apartOf = (a: XZ, b: XZ): number => Math.hypot(a.x - b.x, a.z - b.z);
const isSeen = (s: SpawnPoint): boolean => !getEntity(s.entity)?.hidden;
const isGreat = (id: string): boolean => getEntity(id)?.tier === 'greater';
const hides = (def: EntityDef): boolean => paramsOf(def.behavior).hide !== 'none';

/** Shuffles in place. */
function shuffled<T>(list: T[], rng: Rng): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

/** The dungeons' doors and the horrors' floors of a realm: who stands there holds it. */
function strongholds(region: RegionDef): Quiet[] {
  const w = worldLayout();
  return [
    ...w.dungeons.filter((d) => d.layout.region === region.id).flatMap((d) => d.layout.doors.filter((o) => o.b === null).map((o) => ({ x: o.x + DIRS[o.side].x * 6, z: o.z + DIRS[o.side].z * 6, clear: POSTING.door }))),
    ...w.arenas.filter((a) => a.region === region.id).map((a) => ({ x: a.x, z: a.z, clear: a.radius + POSTING.arena })),
  ];
}

/** Takes out of `spawns` those who stand in a group with no place to hold, past what may stay; returns them. */
function partGroups(region: RegionDef, laid: Laid, holds: readonly Quiet[], beside: number, spawns: SpawnPoint[], rng: Rng): SpawnPoint[] {
  const most = guardMost(region.id);
  const stay: { s: SpawnPoint; of: Feature | null }[] = [];
  const go: SpawnPoint[] = [];
  for (const s of spawns) {
    if (!ofTheLand(s) || !isSeen(s) || holds.some((h) => apartOf(h, s.at) < h.clear)) continue;
    const of = laid.features.find((f) => apartOf(f, s.at) < Math.max(13, f.r * 0.7 + 2)) ?? null;
    const by = stay.filter((o) => (of ? o.of === of : apartOf(o.s.at, s.at) < TOGETHER));
    const heavy = [s, ...by.map((o) => o.s)].reduce((n, o) => n + crowdWeight(getEntity(o.entity)!), 0);
    const kin = by.length === 1 && by[0]!.s.entity === s.entity && HABITATS[s.entity]?.pack && rng() < beside * 2;
    const across = !of && isGreat(s.entity) && (roadBy(laid.roads.filter((r) => !r.street), s.at.x, s.at.z)?.edge ?? Infinity) < POSTING.greatRoad; // (a greater one by the wayside cannot be gone round)
    if (across) go.push(s);
    else if (by.length === 0 || kin || (of && by.length < (of.kind === 'camp' ? POSTING.camp : POSTING.held) && heavy <= most)) stay.push({ s, of });
    else go.push(s);
  }
  for (const s of go) spawns.splice(spawns.indexOf(s), 1);
  return go;
}

/** How much rather than bare ground (1) a creature keeps to a spot. */
const likes = (h: Habitat | undefined, g: Grounds): number => 1 + Object.entries(h?.on ?? {}).reduce((n, [k, v]) => n + v * g[k as keyof Grounds], 0);

/** A weighted pick. */
function pick<T>(list: readonly T[], weight: (t: T) => number, rng: Rng): T | undefined {
  const weights = list.map(weight);
  let r = rng() * weights.reduce((n, w) => n + w, 0);
  return list.find((_, i) => weights[i]! > 0 && (r -= weights[i]!) < 0);
}

/** Peoples the open ground of a realm. Mutates `spawns`: some of its posts are moved, and new ones are added at its end. */
export function peopleOpenGround(region: RegionDef, laid: Laid, spawns: SpawnPoint[]): void {
  const how = OPEN_GROUND[region.id];
  if (!how) return;
  const rect = regionRect(region);
  const rng = createRng((hash2(rect.x0, rect.z0, WORLD.seed ^ SEED) * 4294967296) >>> 0);
  const w = worldLayout();
  const holds = strongholds(region);
  const owed = shuffled(partGroups(region, laid, holds, how.beside, spawns, rng), rng);
  const map = habitatOf(region, laid.props, laid.roads);
  const { settled } = groundOf(region, laid.props);
  const start = w.signs.find((s) => s.id === START_SIGN);
  const quiet: Quiet[] = [
    ...holds, ...laid.quiet,
    ...w.signs.filter((s) => s.region === region.id).map((s) => ({ ...s.rest, clear: POSTING.sign })),
    ...w.gates.filter((g) => g.region === region.id).map((g) => ({ ...g.arrive, clear: POSTING.sign })),
  ];
  const table = Object.keys(region.spawns.table).filter((id) => !getEntity(id)?.hidden);
  const met = new Map<string, number>(); // how many of each kind the land has
  const count = (id: string): void => void met.set(id, (met.get(id) ?? 0) + 1);
  for (const s of [...spawns, ...owed]) if (ofTheLand(s) && isSeen(s)) count(s.entity);
  const stood = spawns.map((s) => ({ s, x: s.at.x, z: s.at.z, unseen: isSeen(s) ? 0 : ofTheLand(s) ? UNSEEN : POSTING.guard })); // everyone who has a post, for `roomy` to go through fast; `unseen`: how far to keep from one that hardly anyone sees
  const greats = spawns.filter((s) => ofTheLand(s) && isSeen(s) && isGreat(s.entity));
  let next = 0;

  const level = (x: number, z: number): boolean => {
    const y = surface(x, z);
    return [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([a, b]) => Math.abs(surface(x + a!, z + b!) - y) < POSTING.slope * 1.5);
  };
  /** Far enough from everyone but `but` for one more. */
  const roomy = (x: number, z: number, apart: number = how.apart, but?: SpawnPoint): boolean => {
    for (const o of stood) {
      const [dx, dz, m] = [o.x - x, o.z - z, o.unseen || apart];
      if (dx * dx + dz * dz < m * m && o.s !== but) return false;
    }
    return true;
  };
  const calm = (x: number, z: number): boolean =>
    x > rect.x0 + POSTING.border && x < rect.x1 - POSTING.border && z > rect.z0 + POSTING.border && z < rect.z1 - POSTING.border && quiet.every((q) => Math.hypot(q.x - x, q.z - z) >= q.clear);
  const early = (x: number, z: number): boolean => !!start && Math.hypot(start.x - x, start.z - z) < FIRST_HOUR;
  /** What is told of a spot, once: the same one is asked about in every round below. */
  const told = <T>(ask: (at: XZ) => T): ((at: XZ) => T) => {
    const known = new WeakMap<XZ, { is: T }>();
    return (at) => known.get(at)?.is ?? (known.set(at, { is: ask(at) }), known.get(at)!.is);
  };
  const edgeOf = told((at) => roadBy(laid.roads, at.x, at.z)?.edge ?? Infinity); // metres to the nearest road
  const groundsAt = told((at) => map.at(at.x, at.z));
  const takes = told((at) => calm(at.x, at.z) && laid.open(at.x, at.z) && level(at.x, at.z));

  /** How many of a kind are next to a spot already. */
  const beside = (id: string, at: XZ): number => stood.reduce((n, o) => n + (o.s.entity === id && Math.hypot(o.x - at.x, o.z - at.z) < how.apart * NEXT ? 1 : 0), 0);
  const inPacks = (id: string): boolean => !!HABITATS[id]?.pack || VERMIN_PRESS.has(id);
  /** How likely `id` is to be who stands at a spot of ground `g`. */
  const fits = (id: string, at: XZ, g: Grounds, verge: number, owes: boolean): number => {
    if (early(at.x, at.z) && !gentle(id)) return 0;
    const like = likes(HABITATS[id], g);
    if (hides(getEntity(id)!) && !(verge >= POSTING.hidden[0] && verge <= POSTING.hidden[1]) && like < FIT && !owes) return 0; // (one that lies in wait where nobody goes is met by nobody)
    return like ** 1.5 * (inPacks(id) ? PACK_AGAIN : AGAIN)[Math.min(owes ? 1 : 2, beside(id, at))]!;
  };
  /** What it does there, and the way it faces. */
  const busy = (id: string, at: XZ): { yaw: number; does?: Doing } => {
    const [h, def] = [HABITATS[id], getEntity(id)!];
    const does = hides(def) ? undefined : pick(Object.keys(h?.does ?? {}) as Doing[], (d) => h!.does[d]!, rng);
    const road = roadBy(laid.roads, at.x, at.z);
    const to = does === 'feed' ? map.thing(at.x, at.z, h?.on ?? {}) : does !== 'cross' && road && road.edge < 60 ? road.at : null;
    const yaw = to ? Math.atan2(to.x - at.x, to.z - at.z) : rng() * Math.PI * 2;
    return { yaw, ...(does ? { does } : {}) };
  };
  /** Posts `id` there: one of those who were parted from their group, if there is one of its kind, or a new one. */
  const post = (id: string, at: XZ): SpawnPoint => {
    const k = owed.findIndex((s) => s.entity === id);
    const old = k >= 0 ? owed.splice(k, 1)[0]! : null;
    const s: SpawnPoint = { id: old?.id ?? `p:${region.id}:w${next++}`, entity: id, region: region.id, at: { ...at, ...{ yaw: 0 } }, unique: false };
    const { yaw, does } = busy(id, at);
    s.at.yaw = yaw;
    if (does) s.does = does;
    if (!old) count(id);
    spawns.push(s);
    stood.push({ s, x: at.x, z: at.z, unseen: 0 });
    if (isGreat(id)) greats.push(s);
    return s;
  };
  /**
   * Fills one spot, if it will take anyone of those asked for: the greater or the lesser, those parted from their groups (`owed`) or new ones; if
   * `choosy`, only one that is at home there, and that the land is not already full of. `verge`: metres from the nearest road.
   */
  const fill = (at: XZ, ask: { great: boolean; owed: boolean }, choosy: boolean, verge: number): void => {
    if (!roomy(at.x, at.z) || !takes(at)) return;
    const g = groundsAt(at);
    const pool = ask.owed ? [...new Set(owed.map((s) => s.entity))].filter((id) => isGreat(id) === ask.great) : table.filter((id) => isGreat(id) === ask.great);
    const waste = !ask.owed && verge > POSTING.verge[1] && pool.every((id) => likes(HABITATS[id], g) < FIT);
    if (waste && !roomy(at.x, at.z, how.apart * how.bare)) return;
    const [weights, those] = [pool.reduce((n, id) => n + region.spawns.table[id]!, 0), pool.reduce((n, id) => n + (met.get(id) ?? 0), 0)];
    /** How many of a kind the table would have among as many as there are, and one to spare, against how many there are. */
    const due = (id: string): number => (ask.owed ? 1 : ((region.spawns.table[id]! / weights) * those + 1) / ((met.get(id) ?? 0) + 1));
    const who = pool.filter((id) => !choosy || (likes(HABITATS[id], g) >= FIT && due(id) > SHORT && (ask.owed || pool.length < 2 || inPacks(id) || beside(id, at) < 2)));
    const id = pick(who, (k) => fits(k, at, g, verge, ask.owed) * region.spawns.table[k]! * due(k) ** 3, rng);
    if (!id || !settled(at.x, at.z, radiusOf(id))) return;
    const s = post(id, at);
    if (!ask.owed && HABITATS[id]?.pack && !ask.great && rng() < how.beside) pair(s);
  };
  /** Sets another of its kind down beside one. */
  const pair = (s: SpawnPoint): void => {
    for (let k = 0; k < 8; k++) {
      const [a, d] = [rng() * Math.PI * 2, 3 + rng() * 2];
      const at = { x: s.at.x + Math.sin(a) * d, z: s.at.z + Math.cos(a) * d };
      if (!roomy(at.x, at.z, how.apart, s) || !takes(at) || !settled(at.x, at.z, radiusOf(s.entity))) continue;
      const other = post(s.entity, at);
      if (s.does) other.does = s.does;
      return;
    }
  };

  let spots: XZ[] = [];
  for (let x = rect.x0 + POSTING.border; x < rect.x1 - POSTING.border; x += CELL) for (let z = rect.z0 + POSTING.border; z < rect.z1 - POSTING.border; z += CELL) spots.push({ x: x + rng() * CELL, z: z + rng() * CELL });
  spots = shuffled(spots, rng).filter((at) => roomy(at.x, at.z) && calm(at.x, at.z));
  const stillFree = (): XZ[] => (spots = spots.filter((at) => roomy(at.x, at.z))); // (a spot too near someone never comes free again)

  // The greater ones: few, off the roads, out in the open, and none near another
  const great = (owes: boolean, more: () => boolean): void => {
    for (const choosy of [true, false]) for (const at of stillFree()) {
      if (!more()) return;
      if (!roomy(at.x, at.z) || early(at.x, at.z) || edgeOf(at) < POSTING.greatRoad || greats.some((s) => apartOf(s.at, at) < POSTING.greatApart) || groundsAt(at).wood > POSTING.greatSight) continue;
      fill(at, { great: true, owed: owes }, choosy, Infinity);
    }
  };
  great(true, () => owed.some((s) => isGreat(s.entity)));
  for (const s of owed.filter((o) => isGreat(o.entity))) { // (one with nowhere else to be stays where it was)
    owed.splice(owed.indexOf(s), 1);
    spawns.push(s);
    stood.push({ s, x: s.at.x, z: s.at.z, unseen: 0 });
  }
  const lots = greats.length + how.greater;
  great(false, () => greats.length < lots);

  // The verges
  const verges: { at: XZ; d: number }[] = [];
  for (const road of laid.roads) {
    if (road.street) continue;
    for (let i = 1; i < road.pts.length; i++) {
      const [a, b] = [road.pts[i - 1]!, road.pts[i]!];
      const len = apartOf(a, b);
      for (let s = rng() * VERGE; s < len; s += VERGE) {
        const d = POSTING.verge[0] + (POSTING.verge[1] - POSTING.verge[0]) * rng();
        const off = (road.width / 2 + d) * (rng() < 0.5 ? 1 : -1);
        verges.push({ at: { x: a.x + ((b.x - a.x) * s - (b.z - a.z) * off) / len, z: a.z + ((b.z - a.z) * s + (b.x - a.x) * off) / len }, d });
      }
    }
  }
  // The lesser: those parted from their groups before the new ones; the roads' verges, then where somebody would rather be, then the rest
  for (const owes of [true, false]) {
    const ask = { great: false, owed: owes };
    for (const v of shuffled(verges, rng)) if ((!owes || owed.length) && edgeOf(v.at) > POSTING.hidden[0]) fill(v.at, ask, false, v.d);
    for (const choosy of [true, false]) for (const at of stillFree()) if ((!owes || owed.length) && edgeOf(at) > POSTING.verge[0]) fill(at, ask, choosy, edgeOf(at));
  }
  spawns.push(...owed); // (likewise)
}
