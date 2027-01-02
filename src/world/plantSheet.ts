/**
 * The ground a realm's plants are laid by (2027-01-01; docs/FLORA.md, "Planting a realm"): of each metre of a chunk, how high it lies, how deep in the shade of trees, how near to a wall, a road, water; and
 * how high it may be grown over at all (`room`): nothing on a way, the ankle beside it, little about a foe's post, a camp, a sign or a thing to be found. Worked out once as the chunk is made, from the land's
 * own plan, so that whatever is laid on it (world/planting.ts) asks a table and not the world. With it the glades that lie over the chunk. A sliced job. Pure: no Three.js.
 */

import { valueNoise } from '../core/noise';
import { WORLD } from '../data/tuning';
import { liked, measures, PLANTED, PLANTINGS, type Planting } from '../data/plantings';
import { chunkContent } from './chunks';
import { byRoad } from './deadwood';
import { dungeonContactsNear } from './dungeonContacts';
import { gladeSpot, type Glade } from './gladeSpots';
import { contactsOf, edgeDistance, type Contact } from './groundContact';
import { houseHalf } from './houseAddons';
import { standingWater } from './marsh';
import { NO_TRACE, traceAt } from './traces';
import { FAR_OFF, heartOf, offHeart } from './landHeart';
import { worldLayout } from './placements';
import type { Prop } from './props';
import { regionPlan, type RoadSeg } from './regionPlan';
import { segmentDistance } from './roads';
import { scenesOf } from './scenePlan';
import { padBounds, padDistance } from './sitePads';
import { deckAt } from './harbours';
import { inDungeon, strandAt, surface } from './terrain';
import { chunkOf, type Rect } from './worldMap';

const M = PLANTED.margin;
/** Points a side: a metre apart, from `margin` metres before the chunk to as far past it. */
export const SHEET = WORLD.chunk + 2 * M + 1;

/** A place something stands or lies that the growth about it must not hide: no higher than `tall` within `r`, and `past` more for each metre beyond. */
export interface Opening {
  readonly x: number;
  readonly z: number;
  readonly r: number;
  readonly tall: number;
  readonly past: number;
  /** The same for what stands tall by itself or in a company, where that is more: beasts bite down the grass far about, and no yew. */
  readonly wood?: number;
}

export interface PlantSheet {
  readonly cx: number;
  readonly cz: number;
  /** The world's place of its first point. */
  readonly x0: number;
  readonly z0: number;
  readonly planting: Planting;
  /** The height of the ground. */
  readonly y: Float32Array;
  /** Metres of growth there is room for; 0: none. */
  readonly room: Float32Array;
  /** The same for what stands tall by itself or in a company (`Place.tall`, a glade's heart). */
  readonly wood: Float32Array;
  readonly road: Float32Array;
  readonly shade: Float32Array;
  readonly wall: Float32Array;
  readonly over: Float32Array;
  /** Where the realm asks for them (data/plantings.ts `Measure`). */
  readonly hollow: Float32Array | null;
  readonly creek: Float32Array | null;
  readonly trace: Float32Array | null;
  /** Metres from the realm's heart, where it has one. */
  readonly off: Float32Array | null;
  readonly glades: readonly Glade[];
  /** What stands solid, by squares of `BIN` metres. */
  readonly solid: readonly (readonly Contact[] | undefined)[];
}

const BIN = 4;
const BINS = Math.ceil(SHEET / BIN);
/** What stands solid about a point of the sheet. */
export const solidAt = (s: PlantSheet, x: number, z: number): readonly Contact[] | undefined => s.solid[Math.floor((z - s.z0) / BIN) * BINS + Math.floor((x - s.x0) / BIN)];

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** What is built, and is planted about as a wall is. */
const BUILT: ReadonlySet<Prop['kind']> = new Set(['house', 'wall', 'ruin', 'pillar', 'monolith', 'obelisk', 'steeple', 'tower', 'spire', 'pyramid', 'block', 'set', 'altar', 'cross', 'rock', 'fence']);
/** What is low, and has to be seen: a grave is read, a fire is sat at, a thing of a camp or a yard is broken open. */
const LOW_THINGS: ReadonlySet<Prop['kind']> = new Set(['grave', 'firepit', 'altar', 'cross', 'lamp']);

/** How deep a tree shades the ground `d` metres from its trunk. */
export function shadeOf(p: Pick<Prop, 'h'>, d: number): number {
  const reach = 1.7 * Math.min(5.5, Math.max(2.5, p.h * 0.5));
  return d >= reach ? 0 : 0.78 * (1 - smooth(d / reach));
}

/** The road pieces that come within a few metres of a chunk. */
export function roadsAbout(cx: number, cz: number): RoadSeg[] {
  const out = new Set<RoadSeg>();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of chunkContent(cx + i, cz + j).roads) out.add(s);
  return [...out];
}

const roadAway = (segs: readonly RoadSeg[], x: number, z: number): number => segs.reduce((least, s) => Math.min(least, segmentDistance(x, z, s.a, s.b) - s.width / 2), Infinity);

/** How far each point lies under the land about it: the mean of the heights ten metres round, less its own. */
function* hollowsOf(x0: number, z0: number, y: Float32Array): Generator<void, Float32Array> {
  const { step, reach } = PLANTED.hollow;
  const n = Math.ceil(SHEET / step) + 1 + 2 * reach;
  const coarse = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) coarse[j * n + i] = surface(x0 + (i - reach) * step, z0 + (j - reach) * step);
    if (j % 6 === 5) yield;
  }
  const inner = n - 2 * reach;
  const mean = new Float32Array(inner * inner);
  for (let j = 0; j < inner; j++) for (let i = 0; i < inner; i++) {
    let [sum, many] = [0, 0];
    for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) {
      if (a * a + b * b > reach * reach + 1) continue;
      sum += coarse[(j + reach + b) * n + i + reach + a]!;
      many++;
    }
    mean[j * inner + i] = sum / many;
  }
  const out = new Float32Array(SHEET * SHEET);
  for (let k = 0; k < out.length; k++) {
    const [u, v] = [(k % SHEET) / step, Math.floor(k / SHEET) / step];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [fx, fz] = [u - i, v - j];
    const a = j * inner + i;
    out[k] = (mean[a]! * (1 - fx) + mean[a + 1]! * fx) * (1 - fz) + (mean[a + inner]! * (1 - fx) + mean[a + inner + 1]! * fx) * fz - y[k]!;
  }
  return out;
}

/** How far each point lies from the nearest runnel: the lines along which a slow noise is half, which wind, and never end; and from these part the lines of a quicker one. */
function* creeksOf(x0: number, z0: number): Generator<void, Float32Array> {
  const { great, small, arm } = PLANTED.creek;
  const away = (x: number, z: number, wide: number, seed: number): number => {
    const at = (a: number, b: number): number => valueNoise(a / wide, b / wide, seed) + 0.28 * valueNoise((a * 2.3) / wide, (b * 2.3) / wide, seed + 1) - 0.64;
    const v = at(x, z);
    return Math.abs(v) / Math.max(0.16 / wide, Math.hypot(at(x + 0.6, z) - v, at(x, z + 0.6) - v) / 0.6);
  };
  const out = new Float32Array(SHEET * SHEET);
  for (let k = 0; k < out.length; k++) {
    const [x, z] = [x0 + (k % SHEET), z0 + Math.floor(k / SHEET)];
    const d = away(x, z, great, 131);
    out[k] = d > arm ? d : Math.min(d, away(x, z, small, 137) + 0.5 + 0.09 * d);
    if (k % (SHEET * 9) === 0) yield;
  }
  return out;
}

const ROWS = 6; // of a sheet's seventy-two, worked out in one step
const spots = new Map<string, Glade | null>();
/** The glade of square (i, j), if there is one: level ground with nothing built on it, clear of ways, sites and posts. */
function gladeOf(planting: Planting, i: number, j: number): Glade | null {
  const key = `${planting.region}:${i},${j}`;
  const known = spots.get(key);
  if (known !== undefined) return known;
  if (spots.size > 4000) spots.clear();
  const g = planting.glades!;
  const fit = (q: Glade): boolean => {
    const [cx, cz] = [chunkOf(q.x), chunkOf(q.z)];
    const c = chunkContent(cx, cz);
    if (c.region?.id !== planting.region || inDungeon(q.x, q.z)) return false;
    const y = surface(q.x, q.z);
    if (y < WORLD.seaLevel + 1) return false;
    if (g.off && liked(g.off, offHeart(planting, q.x, q.z)) < 0.5) return false;
    for (let k = 0; k < 6; k++) if (Math.abs(surface(q.x + Math.cos(k * 1.047) * q.r, q.z + Math.sin(k * 1.047) * q.r) - y) > g.slope * q.r) return false;
    if (roadAway(roadsAbout(cx, cz), q.x, q.z) < q.r + 2.5) return false;
    if (worldLayout().padsNear(q.x, q.z, q.r + 2).some((p) => padDistance(p, q.x, q.z) < q.r + 1.5)) return false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const near = chunkContent(cx + a, cz + b);
      if (near.spawns.some((s) => Math.hypot(s.at.x - q.x, s.at.z - q.z) < q.r + 1)) return false;
      if (contactsOf(near.props).some((s) => edgeDistance(s, q.x, q.z) < q.r * 0.75)) return false;
    }
    return true;
  };
  let out: Glade | null = null;
  for (let n = 0; n < (g.tries ?? 1) && !out; n++) {
    const at = gladeSpot(g, i, j, n);
    if (!at) break;
    if (fit(at)) out = at;
  }
  spots.set(key, out);
  return out;
}

export function gladesOver(planting: Planting, r: Rect): Glade[] {
  const job = gladesJob(planting, r);
  for (;;) {
    const step = job.next();
    if (step.done) return step.value;
  }
}

/** The same, one square of them at a time: to look for a glade's place is work. */
export function* gladesJob(planting: Planting, r: Rect): Generator<void, Glade[]> {
  const g = planting.glades;
  if (!g) return [];
  const out: Glade[] = [];
  for (let i = Math.floor(r.x0 / g.every); i <= Math.floor(r.x1 / g.every); i++) for (let j = Math.floor(r.z0 / g.every); j <= Math.floor(r.z1 / g.every); j++) {
    const known = spots.has(`${planting.region}:${i},${j}`);
    const q = gladeOf(planting, i, j);
    if (q) out.push(q);
    if (!known) yield;
  }
  return out;
}

/** The ground's height at each point of a chunk as it is drawn, if it has been worked out (render/terrainMesh.ts): a metre apart, row by row along z. */
export type Heights = ArrayLike<number>;

/** Ground that is not the land's but a hill's over a dungeon (render/planting/hillGrowth.ts): its bounds, how high it lies, and how high it may be grown over. */
export interface Raised {
  readonly rect: Rect;
  height(x: number, z: number): number;
  room(x: number, z: number): number;
}

/** How high a marsh of the shore lets it grow at (x, z): nothing where the shore is sand there. */
function marshAt(planting: Planting, x: number, z: number): number {
  if (!planting.marsh) return 0;
  const edge = 1 - planting.marsh;
  return 2 * Math.min(1, Math.max(0, (valueNoise(x / 46, z / 46, 131) - edge) * 6 + 0.5));
}

/**
 * Works out a chunk's sheet; null where its realm is not planted. `open`: what else must not be grown over (the living wonders' own beds: render/wonders/). `raised`: the sheet is that of a dungeon's hill, and
 * nothing grows past its bounds.
 */
export function* plantSheetJob(cx: number, cz: number, open: readonly Opening[] = [], heights?: Heights, raised?: Raised): Generator<void, PlantSheet | null> {
  const content = chunkContent(cx, cz);
  const realm = content.region ?? content.coast;
  const planting = realm && PLANTINGS[realm.id];
  if (!realm || !planting) return null;
  const S = SHEET;
  const [x0, z0] = [cx * WORLD.chunk - M, cz * WORLD.chunk - M];
  const size = S * S;
  const y = new Float32Array(size);
  const room = new Float32Array(size).fill(5);
  const [road, shade, wall, over] = [new Float32Array(size).fill(99), new Float32Array(size), new Float32Array(size), new Float32Array(size)];
  const past = !content.region;
  const inner = WORLD.chunk + 1;
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const k = j * S + i;
      const [x, z] = [x0 + i, z0 + j];
      const [a, b] = [i - M, j - M];
      const st = past || a < 0 || b < 0 || a >= inner || b >= inner ? strandAt(x, z) : null;
      if (st) {
        y[k] = st.y;
        if (st.face || st.foot) room[k] = 0;
        else if (st.beach > 0.1) room[k] = Math.max(0, 1.4 * (1 - st.beach * 1.5), marshAt(planting, x, z)); // (what grows thins out into the sand, or goes down into the shallows)
      } else y[k] = heights && a >= 0 && b >= 0 && a < inner && b < inner ? heights[b * inner + a]! : surface(x, z);
      over[k] = y[k]! - WORLD.seaLevel;
    }
    if (j % 6 === 5) yield;
  }
  if (raised) for (let k = 0; k < size; k++) {
    const [x, z] = [x0 + (k % S), z0 + Math.floor(k / S)];
    const { rect: q } = raised;
    const on = x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1;
    if (on) y[k] = raised.height(x, z);
    room[k] = on ? raised.room(x, z) : 0;
  }
  /** Every point of the sheet within `reach` metres of a box. */
  const about = (bx0: number, bz0: number, bx1: number, bz1: number, reach: number, see: (k: number, x: number, z: number) => void): void => {
    const [i0, i1] = [Math.max(0, Math.ceil(bx0 - reach - x0)), Math.min(S - 1, Math.floor(bx1 + reach - x0))];
    const [j0, j1] = [Math.max(0, Math.ceil(bz0 - reach - z0)), Math.min(S - 1, Math.floor(bz1 + reach - z0))];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) see(j * S + i, x0 + i, z0 + j);
  };
  const cap = (k: number, most: number): void => {
    if (most < room[k]!) room[k] = Math.max(0, most);
  };
  const R = PLANTED.room;
  const opening = (o: Opening): void => about(o.x, o.z, o.x, o.z, o.r + 5 / Math.max(0.1, o.past), (k, x, z) => cap(k, o.tall + o.past * Math.max(0, Math.hypot(x - o.x, z - o.z) - o.r)));

  // The ways: a road, a court's trail, what leads to a monument.
  for (const s of roadsAbout(cx, cz)) {
    about(Math.min(s.a.x, s.b.x), Math.min(s.a.z, s.b.z), Math.max(s.a.x, s.b.x), Math.max(s.a.z, s.b.z), PLANTED.road + s.width / 2, (k, x, z) => {
      const d = segmentDistance(x, z, s.a, s.b) - s.width / 2;
      if (d < road[k]!) road[k] = d;
    });
  }
  for (let k = 0; k < size; k++) if (road[k]! < 90) cap(k, road[k]! < 0.1 ? 0 : R.road[0] + R.road[1] * road[k]!);
  yield;
  const plan = regionPlan(realm);
  for (const way of plan.ways) for (let i = 1; i < way.path.length; i++) {
    const [a, b] = [way.path[i - 1]!, way.path[i]!];
    about(Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z), way.width / 2 + 8, (k, x, z) => cap(k, R.road[0] + R.road[1] * (segmentDistance(x, z, a, b) - way.width / 2)));
  }
  // The sites: what has ground of its own.
  const [mx, mz] = [x0 + S / 2, z0 + S / 2];
  const near = raised ? [] : worldLayout().padsNear(mx, mz, S * 0.75 + 8).filter((p) => !p.grows);
  const courts = raised ? [] : worldLayout().arenas.filter((a) => a.house && Math.hypot(a.x - mx, a.z - mz) < S + 150);
  for (const p of near) {
    const b = padBounds(p, 8);
    const court = courts.find((a) => padDistance(p, a.x, a.z) < 0);
    const seen = (k: number, x: number, z: number): void => {
      if (room[k]! <= 0) return;
      const d = padDistance(p, x, z);
      if (d >= 8) return;
      if (court) cap(k, R.court.past * (court.house!.gap({ x, z }) - R.court.clear)); // (the level ground is thirty metres wider than its wall: the land comes back to the wall's foot)
      else cap(k, d < 0.8 ? 0 : R.pad[0] + R.pad[1] * (d - 0.8));
    };
    const end = Math.min(b.z1, z0 + S);
    for (let z = Math.max(Math.ceil(b.z0), z0); z <= end; z += ROWS) { // (a court's wall is asked for its distance at every point: some rows of them at a time)
      about(b.x0, z, b.x1, Math.min(end, z + ROWS - 1), 0, seen);
      if (court) yield;
    }
  }
  for (const a of courts) { // the way up to its gate
    const { gate, front } = a.house!;
    about(gate.x, gate.z, gate.x, gate.z, R.court.way + 6, (k, x, z) => {
      const [dx, dz] = [x - gate.x, z - gate.z];
      const out = dx * front.x + dz * front.z;
      if (out <= 0) return;
      const across = Math.abs(dx * front.z - dz * front.x);
      const [least, most] = R.court.wander;
      const edge = R.court.half + least + (most - least) * (0.65 * valueNoise(x / 4.6, z / 4.6, WORLD.seed + 411) + 0.35 * valueNoise(x / 2.1, z / 2.1, WORLD.seed + 412));
      const island = planting.trodden ? planting.trodden * smooth((valueNoise(x / 2.9, z / 2.9, WORLD.seed + 413) - 0.5) / 0.14) * smooth((across - 1.3) / 1.1) : 0;
      cap(k, Math.max(R.court.past * (across - edge), 0.3 * (out - R.court.way), island));
    });
  }
  yield;
  if (!raised) for (const d of worldLayout().dungeons) {
    const r = d.layout.rect;
    about(r.x0, r.z0, r.x1, r.z1, 1, (k) => cap(k, 0)); // (its hill and its yards are grown over by themselves: render/planting/hillGrowth.ts)
  }
  // The foes' posts and camps, and what is to be found.
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of chunkContent(cx + i, cz + j).spawns) opening({ x: s.at.x, z: s.at.z, r: R.post.radius, tall: R.post.tall, past: R.post.past });
  for (const f of plan.features) if (f.kind === 'camp' || f.kind === 'graveyard') opening({ x: f.x, z: f.z, r: f.r, tall: R.camp.tall, past: R.camp.past });
  const thing = (p: { x: number; z: number } | null | undefined): void => void (p && opening({ x: p.x, z: p.z, r: R.thing.radius, tall: R.thing.tall, past: R.thing.past }));
  for (const t of worldLayout().tomes) if (Math.abs(t.at.x - mx) < S && Math.abs(t.at.z - mz) < S) thing(t.at);
  for (const s of worldLayout().signs) {
    thing(s.rest);
    const [sin, cos, v] = [Math.sin(s.rest.yaw), Math.cos(s.rest.yaw), R.view]; // (the land it has been his way to look at since he first rose there: two clipped yews stood before the whole village)
    about(s.rest.x, s.rest.z, s.rest.x, s.rest.z, v.long, (k, x, z) => {
      const [dx, dz] = [x - s.rest.x, z - s.rest.z];
      const out = dx * sin + dz * cos;
      if (out > 0 && out < v.long) cap(k, v.tall[0] + v.tall[1] * out + v.past * Math.max(0, Math.abs(dx * cos - dz * sin) - v.half - v.wide * out));
    });
  }
  for (const g of worldLayout().gates) thing(g.arrive);
  for (const s of [...plan.pois, ...scenesOf(realm.id)]) for (const p of [s.chest, s.flask, 'keep' in s ? s.keep : null, 'vessel' in s ? s.vessel : null, 'errand' in s ? s.errand : null]) thing(p);
  for (const t of plan.traders) thing(t);
  for (const t of plan.shutIns) thing(t.step);
  for (const o of open) if (o.wood === undefined) opening(o);
  yield;
  // What stands.
  const solid: (Contact[] | undefined)[] = new Array(BINS * BINS);
  const hold = (c: Contact): void => {
    const r = Math.hypot(c.hx, c.hz);
    const bin = (v: number, o: number): number => Math.min(BINS - 1, Math.max(0, Math.floor((v - o) / BIN)));
    if (c.x + r < x0 || c.x - r > x0 + S || c.z + r < z0 || c.z - r > z0 + S) return;
    for (let j = bin(c.z - r - 0.3, z0); j <= bin(c.z + r + 0.3, z0); j++) for (let i = bin(c.x - r - 0.3, x0); i <= bin(c.x + r + 0.3, x0); i++) (solid[j * BINS + i] ??= []).push(c);
  };
  const byWall = (c: Contact): void => about(c.x, c.z, c.x, c.z, Math.hypot(c.hx, c.hz) + PLANTED.wall, (k, x, z) => {
    const d = edgeDistance(c, x, z);
    const w = 1 - Math.max(0, d) / PLANTED.wall;
    if (w > wall[k]!) wall[k] = w;
  });
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const p of chunkContent(cx + i, cz + j).props) {
      const far = 12 + Math.max(p.w, p.d);
      if (p.x < x0 - far || p.x > x0 + S + far || p.z < z0 - far || p.z > z0 + S + far) continue;
      if (p.kind === 'tree' || p.kind === 'pine') about(p.x, p.z, p.x, p.z, 9.4, (k, x, z) => void (shade[k] = Math.min(1, shade[k]! + shadeOf(p, Math.hypot(x - p.x, z - p.z)))));
      for (const c of contactsOf([p])) {
        hold(c);
        if (BUILT.has(p.kind)) byWall(c);
      }
      if (LOW_THINGS.has(p.kind) || (p.kind === 'set' && p.h < 1.6)) opening({ x: p.x, z: p.z, r: 0.9 + Math.min(1.5, Math.max(p.w, p.d)), tall: 0.28, past: 0.55 });
      if (p.kind === 'stump' || p.kind === 'log') opening({ x: p.x, z: p.z, r: R.wood.radius + Math.max(p.w, p.d) / 2, tall: R.wood.tall, past: R.wood.past });
      if (byRoad(p)) { // its face to the road, and what grows between the two lower than the lights on it
        const [s, c, t] = [Math.sin(p.yaw), Math.cos(p.yaw), R.trunk];
        about(p.x, p.z, p.x, p.z, t.deep + 2, (k, x, z) => {
          const [dx, dz] = [x - p.x, z - p.z];
          const [side, out] = [Math.abs(dx * c - dz * s), dx * s + dz * c];
          if (out > -0.3 && out < t.deep) cap(k, t.tall + t.past * Math.max(0, side - t.half - t.wider * out));
        });
      }
      if (p.kind === 'house') { // its door is come to by a bare strip, and its windows look out over what grows under them
        const [s, c, deep] = [Math.sin(p.yaw), Math.cos(p.yaw), houseHalf(p)[1]];
        about(p.x, p.z, p.x, p.z, p.w + p.d + R.door.deep, (k, x, z) => {
          const [dx, dz] = [x - p.x, z - p.z];
          const [side, out] = [Math.abs(dx * c - dz * s), dx * s + dz * c - deep];
          if (out > -0.5 && out < R.door.deep + 2 && side < R.door.half + 2) cap(k, R.door.tall + 0.45 * Math.max(0, out - R.door.deep, side - R.door.half));
          else if (out > -0.5 && out < 2.5) cap(k, 0.95);
        });
      }
    }
    yield;
  }
  for (const c of dungeonContactsNear(cx, cz)) {
    hold(c);
    byWall(c);
  }
  for (const a of courts) for (const c of contactsOf(a.decor)) if (Math.abs(c.x - mx) < S && Math.abs(c.z - mz) < S) { // a court's wall and towers, and what lies about them
    hold(c);
    if (a.house!.gap(c) > -2) byWall(c);
  }
  // Water that stands on the land, and its banks.
  const wet: number[] = [];
  for (let k = 0; k < size; k++) {
    const level = standingWater(x0 + (k % S), z0 + Math.floor(k / S));
    if (level !== null && y[k]! < level + 0.1) wet.push(k, level);
  }
  for (let w = 0; w < wet.length; w += 2) {
    const [k, level] = [wet[w]!, wet[w + 1]!];
    const [wx, wz] = [x0 + (k % S), z0 + Math.floor(k / S)];
    about(wx, wz, wx, wz, 3, (q, x, z) => void (over[q] = Math.min(over[q]!, Math.max(y[q]! - level, 0.3 * Math.hypot(x - wx, z - wz) - 0.1))));
    over[k] = Math.min(over[k]!, y[k]! - level);
  }
  for (let k = 0; k < size; k++) {
    if (over[k]! < -0.35) room[k] = 0;
    if (past && room[k]! > 0 && deckAt(x0 + (k % S), z0 + Math.floor(k / S)) !== null) room[k] = 0;
  }
  const hollow = measures(planting, 'hollow') ? yield* hollowsOf(x0, z0, y) : null;
  const creek = measures(planting, 'creek') ? yield* creeksOf(x0, z0) : null;
  const trace = planting.traces && measures(planting, 'trace') ? new Float32Array(size) : null;
  if (trace) for (let k = 0; k < size; k++) {
    trace[k] = traceAt(planting.traces!, x0 + (k % S), z0 + Math.floor(k / S)).away;
    if (k % (S * 9) === 0) yield;
  }
  const off = heartOf(planting) ? new Float32Array(size) : null;
  if (off) for (let k = 0; k < size; k++) off[k] = offHeart(planting, x0 + (k % S), z0 + Math.floor(k / S));
  yield;
  const glades = yield* gladesJob(planting, { x0: x0 - 14, z0: z0 - 14, x1: x0 + S + 14, z1: z0 + S + 14 });
  // Last, since they part the two: where beasts feed what is low lies in a wide shallow bowl, and what is tall keeps a little off.
  const lawns = open.filter((o) => o.wood !== undefined);
  const wood = lawns.length ? room.slice() : room;
  for (const o of lawns) {
    about(o.x, o.z, o.x, o.z, o.r + 5 / Math.max(0.1, o.past), (k, x, z) => {
      const out = Math.max(0, Math.hypot(x - o.x, z - o.z) - o.r);
      wood[k] = Math.min(wood[k]!, o.tall + o.wood! * out);
      cap(k, o.tall + o.past * out);
    });
  }
  return { cx, cz, x0, z0, planting, y, room, wood, road, shade, wall, over, hollow, creek, trace, off, solid, glades };
}

/** What a sheet says of a point (written over by each asking: `sampleSheet`). */
export interface Sample {
  y: number;
  /** How the ground rises along x and along z. */
  gx: number;
  gz: number;
  slope: number;
  room: number;
  wood: number;
  road: number;
  shade: number;
  wall: number;
  over: number;
  high: number;
  hollow: number;
  creek: number;
  trace: number;
  off: number;
}
export const sample = (): Sample => ({ y: 0, gx: 0, gz: 0, slope: 0, room: 0, wood: 0, road: 99, shade: 0, wall: 0, over: 0, high: 0, hollow: 0, creek: 99, trace: NO_TRACE, off: FAR_OFF });

/** Reads a sheet at (x, z) into `out`: the ground as its two triangles to a square metre lie (render/terrainMesh.ts), the rest between its four points. */
export function sampleSheet(s: PlantSheet, x: number, z: number, out: Sample): Sample {
  const [u, v] = [Math.min(SHEET - 1.001, Math.max(0, x - s.x0)), Math.min(SHEET - 1.001, Math.max(0, z - s.z0))];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [fx, fz] = [u - i, v - j];
  const a = j * SHEET + i;
  const [b, c, d] = [a + 1, a + SHEET, a + SHEET + 1];
  const [ya, yb, yc, yd] = [s.y[a]!, s.y[b]!, s.y[c]!, s.y[d]!];
  if (fx + fz <= 1) {
    out.gx = yb - ya;
    out.gz = yc - ya;
    out.y = ya + out.gx * fx + out.gz * fz;
  } else {
    out.gx = yd - yc;
    out.gz = yd - yb;
    out.y = yd - out.gx * (1 - fx) - out.gz * (1 - fz);
  }
  out.slope = Math.hypot(out.gx, out.gz);
  out.high = out.y - WORLD.seaLevel;
  const [wa, wb, wc, wd] = [(1 - fx) * (1 - fz), fx * (1 - fz), (1 - fx) * fz, fx * fz];
  out.room = s.room[a]! * wa + s.room[b]! * wb + s.room[c]! * wc + s.room[d]! * wd;
  out.wood = s.wood === s.room ? out.room : s.wood[a]! * wa + s.wood[b]! * wb + s.wood[c]! * wc + s.wood[d]! * wd;
  out.road = s.road[a]! * wa + s.road[b]! * wb + s.road[c]! * wc + s.road[d]! * wd;
  out.shade = s.shade[a]! * wa + s.shade[b]! * wb + s.shade[c]! * wc + s.shade[d]! * wd;
  out.wall = s.wall[a]! * wa + s.wall[b]! * wb + s.wall[c]! * wc + s.wall[d]! * wd;
  out.over = s.over[a]! * wa + s.over[b]! * wb + s.over[c]! * wc + s.over[d]! * wd;
  if (s.hollow) out.hollow = s.hollow[a]! * wa + s.hollow[b]! * wb + s.hollow[c]! * wc + s.hollow[d]! * wd;
  if (s.creek) out.creek = s.creek[a]! * wa + s.creek[b]! * wb + s.creek[c]! * wc + s.creek[d]! * wd;
  if (s.trace) out.trace = s.trace[a]! * wa + s.trace[b]! * wb + s.trace[c]! * wc + s.trace[d]! * wd;
  out.off = s.off ? s.off[a]! * wa + s.off[b]! * wb + s.off[c]! * wc + s.off[d]! * wd : FAR_OFF;
  return out;
}
