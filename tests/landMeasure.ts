/**
 * What the open ground asks of whoever crosses it (2026-12-29; docs/LEVEL_DESIGN.md, "The open ground"): the walks one takes through a realm,
 * along its country roads and straight across country from each place to those next to it, and on each of them how far it is from one
 * meeting to the next, how many stand together there, how much of it lies in sight of anyone, and its longest stretch with nobody. Read from
 * the plan alone: nothing is played (tests/landRuns.ts plays it). Used by tests/openGround.test.ts and tools/land.mjs.
 */

import type { XZ } from '../src/core/geom';
import { HABITATS } from '../src/data/habitats';
import { VERMIN_PRESS } from '../src/data/regionPress';
import { getEntity, paramsOf } from '../src/data/registry';
import type { RegionDef } from '../src/data/regions';
import type { EntityDef } from '../src/data/schema';
import { WORLD } from '../src/data/tuning';
import { worldLayout, type SpawnPoint } from '../src/world/placements';
import { isSpread } from '../src/world/openGround';
import { regionPlan } from '../src/world/regionPlan';
import { padDistance } from '../src/world/sitePads';
import { standable } from '../src/world/terrain';
import { chunkOf, DIRS, regionRect, toWorld } from '../src/world/worldMap';

export const SIGHT = 28; // metres: a body on open ground is seen from here, and sees (the archetypes' `aggro`, 18 to 30)
const MEETS = 20; // ...and one passed this near is met: it notices, or is passed knowing it might
const TOGETHER = 16; // metres between two who come to one fight (AI.call)
const AWAY = 24; // metres from a place, and one is out in the open
const STEP = 2; // metres between two looks along a walk

/** A post anyone may see: the being from beyond is there for a sunken mind alone. */
export const seen = (s: Pick<SpawnPoint, 'entity'>): boolean => !getEntity(s.entity)?.hidden;
const isGreater = (s: Pick<SpawnPoint, 'entity'>): boolean => getEntity(s.entity)?.tier === 'greater';

/** How near one must pass a creature to have met it: what hides is met where it springs, or is brushed by. */
export function meetsAt(def: EntityDef): number {
  const p = paramsOf(def.behavior);
  return p.hide === 'none' ? MEETS : Math.max(p.reveal, p.hearing) + 2;
}

/** Everyone who has a post out of doors in the realm: the land's, and its places' guards (no horror, no friend, nobody in a dungeon). */
export const postsOf = (region: RegionDef): SpawnPoint[] => [...regionPlan(region).spawns.values()].flat();

export interface Walk {
  kind: 'road' | 'country';
  from: string;
  to: string;
  pts: XZ[];
  length: number;
}

const lengthOf = (pts: readonly XZ[]): number => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - pts[i]!.x, p.z - pts[i]!.z), 0);

/** The realm's country roads, each from end to end: a town's streets are no country. */
export function roadWalks(region: RegionDef): Walk[] {
  return regionPlan(region).roads.filter((r) => !r.street).map((r, i) => ({ kind: 'road' as const, from: `road ${i}`, to: '', pts: r.pts, length: lengthOf(r.pts) })).filter((w) => w.length >= 40);
}

/** What one walks to in a realm: its signs, gates, dungeons' doors, courts, places of interest and towns. */
export function placesOfNote(region: RegionDef): (XZ & { id: string })[] {
  const w = worldLayout();
  const plan = regionPlan(region);
  const here = <T extends { region: string }>(list: readonly T[]): T[] => list.filter((p) => p.region === region.id);
  const outside = (x: number, z: number): boolean => w.dungeons.every((d) => x < d.layout.rect.x0 || x > d.layout.rect.x1 || z < d.layout.rect.z0 || z > d.layout.rect.z1);
  const all = [
    ...here(w.signs).filter((s) => outside(s.x, s.z)).map((s) => ({ id: s.id, x: s.rest.x, z: s.rest.z })),
    ...here(w.gates).filter((g) => outside(g.x, g.z)).map((g) => ({ id: g.id, x: g.arrive.x, z: g.arrive.z })),
    ...w.dungeons.filter((d) => d.layout.region === region.id && !d.layout.def.sealed).flatMap((d) => {
      const door = d.layout.doors.find((x) => x.b === null);
      return door ? [{ id: d.layout.def.id, x: door.x + DIRS[door.side].x * 6, z: door.z + DIRS[door.side].z * 6 }] : [];
    }),
    ...here(w.arenas).map((a) => ({ id: a.bosses[0]!, x: a.x + a.front.x * (a.radius + 14), z: a.z + a.front.z * (a.radius + 14) })),
    ...plan.pois.map((p) => ({ id: p.def.id, x: p.x, z: p.z })),
    ...plan.layout.towns.map((t, i) => ({ id: `town ${i}`, ...toWorld(region, t.at) })),
  ];
  return all.filter((p, i) => all.findIndex((q) => Math.hypot(p.x - q.x, p.z - q.z) < 12) === i);
}

/** Straight across country between places that are next to each other (no third nearer to both), where the ground lets one through. */
export function countryWalks(region: RegionDef): Walk[] {
  const places = placesOfNote(region);
  const w = worldLayout();
  const out: Walk[] = [];
  for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) {
    const [a, b] = [places[i]!, places[j]!];
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (d < 50 || places.some((c) => c !== a && c !== b && (c.x - a.x) ** 2 + (c.z - a.z) ** 2 + (c.x - b.x) ** 2 + (c.z - b.z) ** 2 < d * d)) continue; // (Gabriel's graph)
    const n = Math.ceil(d / STEP);
    const pts = Array.from({ length: n + 1 }, (_, k) => ({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }));
    const shut = pts.filter((p) => !standable(p.x, p.z) || w.padsNear(p.x, p.z, 0).some((q) => q.kind === 'rect' && padDistance(q, p.x, p.z) < 0) || w.arenas.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.radius + 6)).length;
    if (shut / pts.length > 0.1) continue; // (through a dungeon's hill, a horror's court or the sea: no walk)
    out.push({ kind: 'country', from: a.id, to: b.id, pts, length: d });
  }
  return out;
}

export interface Meeting {
  s: number; // metres along the walk
  who: SpawnPoint[];
}

export interface Measured {
  walk: Walk;
  meetings: Meeting[];
  sight: number; // the share of it within sight of anyone
  empty: number; // metres: its longest stretch out of everyone's sight
  emptyAt: XZ; // the middle of that
}

/** The point `s` metres along `pts`, for every STEP of it. */
function along(pts: readonly XZ[]): XZ[] {
  const out: XZ[] = [];
  let left = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    let d = left;
    for (; d < len; d += STEP) out.push({ x: a.x + ((b.x - a.x) * d) / len, z: a.z + ((b.z - a.z) * d) / len });
    left = d - len;
  }
  return out;
}

/** One walk, measured against `posts`. */
export function measure(walk: Walk, posts: readonly SpawnPoint[]): Measured {
  const way = along(walk.pts);
  const met: { s: number; who: SpawnPoint }[] = [];
  const watched = new Uint8Array(way.length);
  for (const p of posts) {
    const def = getEntity(p.entity);
    if (!def || def.hidden) continue;
    let [best, at] = [Infinity, 0];
    const hides = paramsOf(def.behavior).hide !== 'none';
    way.forEach((q, i) => {
      const d = Math.hypot(q.x - p.at.x, q.z - p.at.z);
      if (d < best) [best, at] = [d, i];
      if (d < (hides ? meetsAt(def) : SIGHT)) watched[i] = 1;
    });
    if (best <= meetsAt(def)) met.push({ s: at * STEP, who: p });
  }
  met.sort((a, b) => a.s - b.s);
  const meetings: Meeting[] = [];
  for (const m of met) { // those near enough to come together are one meeting
    const last = meetings[meetings.length - 1];
    if (last?.who.some((o) => Math.hypot(o.at.x - m.who.at.x, o.at.z - m.who.at.z) <= TOGETHER)) last.who.push(m.who);
    else meetings.push({ s: m.s, who: [m.who] });
  }
  let [empty, run, end] = [0, 0, 0];
  watched.forEach((w, i) => {
    run = w ? 0 : run + 1;
    if (run > empty) [empty, end] = [run, i];
  });
  const mid = way[Math.max(0, end - (empty >> 1))] ?? walk.pts[0]!;
  return { walk, meetings, sight: watched.reduce((n, w) => n + w, 0) / Math.max(1, way.length), empty: empty * STEP, emptyAt: mid };
}

export interface RegionMeasure {
  region: string;
  metres: { road: number; country: number };
  apart: { road: number; country: number }; // metres of walk to a meeting
  together: number; // who stand at a meeting, on average
  alone: number; // the share of its meetings that are with one
  three: number; // ...and with three or more
  open: number; // the share alone of the meetings out in the open, away from every place, door, court and camp
  row: number; // the share of its meetings that are the third or more in a row with one and the same kind, packs and vermin apart
  sight: number;
  empty: { road: number; country: number }; // the longest stretch with nobody
  bare: number; // the share of the walked metres that lie in stretches of 120 m or more with nobody
  posts: number; // the land's own
  spread: number; // ...of which single creatures of the open ground
  guards: number;
  hidden: number; // of the land's, those nobody of a whole mind sees
  greater: number; // of the land's, the greater
  area: number; // square metres of open ground to each of the land's posts
  loaded: number; // the most creatures any five chunks by five ask for
  loadedAt: XZ;
}

/** Square metres of the realm one may stand on out of doors, sampled every eight metres. */
export function openArea(region: RegionDef): number {
  const r = regionRect(region);
  const w = worldLayout();
  let n = 0;
  for (let x = r.x0 + 4; x < r.x1; x += 8) for (let z = r.z0 + 4; z < r.z1; z += 8) if (standable(x, z) && w.padsNear(x, z, 0).every((p) => padDistance(p, x, z) > 0)) n++;
  return n * 64;
}

/** The most posts of any kind that the chunks about one spot of the realm ask for at once (systems/population.ts), and where. */
export function mostLoaded(region: RegionDef, all: readonly SpawnPoint[]): { n: number; at: XZ } {
  const by = new Map<string, number>();
  for (const s of all) {
    const k = `${chunkOf(s.at.x)},${chunkOf(s.at.z)}`;
    by.set(k, (by.get(k) ?? 0) + 1);
  }
  const r = regionRect(region);
  let [n, at]: [number, XZ] = [0, { x: r.x0, z: r.z0 }];
  for (let cx = chunkOf(r.x0); cx < chunkOf(r.x1); cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) {
    let sum = 0;
    for (let a = -WORLD.load; a <= WORLD.load; a++) for (let b = -WORLD.load; b <= WORLD.load; b++) sum += by.get(`${cx + a},${cz + b}`) ?? 0;
    if (sum > n) [n, at] = [sum, { x: (cx + 0.5) * WORLD.chunk, z: (cz + 0.5) * WORLD.chunk }];
  }
  return { n, at };
}

/** How many of a walk's meetings bring a third or later one of a kind in a row that is of no pack. */
function inARow(meetings: readonly Meeting[]): number {
  let [run, n, last] = [0, 0, ''];
  for (const m of meetings) {
    const id = new Set(m.who.map((s) => s.entity)).size === 1 ? m.who[0]!.entity : '';
    run = id && id === last ? run + 1 : 1;
    last = id;
    if (run > 2 && !HABITATS[id]?.pack && !VERMIN_PRESS.has(id)) n++;
  }
  return n;
}


/** A realm, measured over all its walks. `everyone`: every post of the world, for what is loaded at once across a border. */
export function measureRegion(region: RegionDef, everyone: readonly SpawnPoint[], keep: (s: SpawnPoint) => boolean = () => true): { sum: RegionMeasure; walks: Measured[] } {
  const near = regionRect(region);
  const about = everyone.filter((s) => keep(s) && !/^(room|boss|ally|npc)/.test(s.id) && s.at.x > near.x0 - 40 && s.at.x < near.x1 + 40 && s.at.z > near.z0 - 40 && s.at.z < near.z1 + 40);
  const walks = [...roadWalks(region), ...countryWalks(region)].map((w) => measure(w, about));
  const of = (kind: Walk['kind']): Measured[] => walks.filter((m) => m.walk.kind === kind);
  const metres = (list: Measured[]): number => list.reduce((n, m) => n + m.walk.length, 0);
  const meetings = walks.flatMap((m) => m.meetings);
  const apart = (list: Measured[]): number => metres(list) / Math.max(1, list.reduce((n, m) => n + m.meetings.length, 0));
  const all = metres(walks);
  const held = [...placesOfNote(region), ...regionPlan(region).features];
  const inOpen = meetings.filter((m) => m.who.every((s) => s.id.startsWith('p:') && held.every((p) => Math.hypot(p.x - s.at.x, p.z - s.at.z) > AWAY)));
  const land = postsOf(region).filter((s) => s.id.startsWith('p:') && keep(s));
  const most = mostLoaded(region, everyone.filter(keep));
  return {
    walks,
    sum: {
      region: region.id,
      metres: { road: metres(of('road')), country: metres(of('country')) },
      apart: { road: apart(of('road')), country: apart(of('country')) },
      together: meetings.reduce((n, m) => n + m.who.length, 0) / Math.max(1, meetings.length),
      alone: meetings.filter((m) => m.who.length === 1).length / Math.max(1, meetings.length),
      three: meetings.filter((m) => m.who.length > 2).length / Math.max(1, meetings.length),
      open: inOpen.filter((m) => m.who.length === 1).length / Math.max(1, inOpen.length),
      row: walks.reduce((n, m) => n + inARow(m.meetings), 0) / Math.max(1, meetings.length),
      sight: walks.reduce((n, m) => n + m.sight * m.walk.length, 0) / Math.max(1, all),
      empty: { road: Math.max(0, ...of('road').map((m) => m.empty)), country: Math.max(0, ...of('country').map((m) => m.empty)) },
      bare: walks.reduce((n, m) => n + (m.empty >= 120 ? m.empty : 0), 0) / Math.max(1, all),
      posts: land.length,
      spread: land.filter(isSpread).length,
      guards: postsOf(region).filter((s) => s.id.startsWith('poi:')).length,
      hidden: land.filter((s) => !seen(s)).length,
      greater: land.filter((s) => seen(s) && isGreater(s)).length,
      area: openArea(region) / Math.max(1, land.length),
      loaded: most.n,
      loadedAt: most.at,
    },
  };
}

/** Every post of the world as it is laid: the land's, the places', the dungeons', the horrors' and the friends'. */
export const everyPost = (regions: readonly RegionDef[]): SpawnPoint[] => [...worldLayout().spawns, ...regions.flatMap(postsOf)];
