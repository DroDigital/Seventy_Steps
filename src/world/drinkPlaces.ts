/**
 * Where the beasts drink that come out of a wood to it (2027-01-01; data/drinkers.ts, docs/FAUNA_REALMS.md): for a pool of the land's own (world/marsh.ts) a piece of its shore
 * where a great beast can go down on its knees and have its lip at the water, a place among the trees near by where it is at home, and a way between them that it can go
 * without passing through anything. The same every time. What grows on the way is trodden down (`troddenJob`). Pure: no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import { hash2 } from '../core/rng';
import { drain, keepFirst } from '../core/slicer';
import { DRINKERS, type DrinkerRule } from '../data/drinkers';
import { LIFE_MODELS } from '../data/lifeModels';
import { WORLD } from '../data/tuning';
import { chunkContent } from './chunks';
import { waterOver } from './herds';
import { marshIn, marshJob, type MarshPool } from './marsh';
import { roadsAbout, type Opening } from './plantSheet';
import { segmentDistance } from './roads';
import { standable, surface } from './terrain';
import { wayClear } from './wayClear';
import { chunkOf } from './worldMap';

/** A place to drink at: where the beast stands, and which way it looks over the water. */
export interface Brink extends V3 {
  readonly face: number;
}

export interface DrinkPlace extends XZ {
  readonly rule: DrinkerRule;
  readonly region: string;
  readonly seed: number;
  readonly brink: Brink;
  /** ...and where its young one does beside it, if it has one. */
  readonly beside: Brink | null;
  /** Its way from the brink (first) home into the wood (last): points half a metre apart. */
  readonly way: readonly V3[];
  /** How far along that the wood begins. */
  readonly eaves: number;
}

const BEARINGS = 20; // ways round a pool that are looked at for a shore to kneel on
const GRID = 1.5; // metres from one point of the land to the next as its way is looked for
const RISE = 0.5; // the steepest its way may be, metres up to a metre along
const STEP = 0.5; // metres between the points of the way

/** Where a beast of size `scale` stands that looks along `face` from (x, z), its lip just in the water; none, if the shore is not fit for it. */
function kneelsAt(x: number, z: number, face: number, rule: DrinkerRule, scale: number): (Brink & { off: number }) | null {
  const [s, c] = [Math.sin(face), Math.cos(face)];
  const ahead = rule.lip[0] * scale;
  for (let d = 0; d < 9; d += 0.25) {
    if (waterOver(x + s * d, z + c * d) < 0.035) continue;
    const [bx, bz] = [x + s * (d - ahead), z + c * (d - ahead)];
    if (!standable(bx, bz) || waterOver(bx, bz) > -0.05 || waterOver(bx + s * ahead * 0.4, bz + c * ahead * 0.4) > 0.02) return null; // (its knees are on the ground)
    const y = surface(bx, bz);
    const slope = (surface(bx + s, bz + c) - surface(bx - s, bz - c)) / 2;
    const lip = y + slope * ahead - rule.lip[1] * scale; // where that comes to, the whole of it pitched as the ground is...
    const water = surface(x + s * d, z + c * d) + waterOver(x + s * d, z + c * d); // ...and where it should
    if (Math.abs(slope) > 0.3 || !wayClear(bx, bz, bx + 0.01, bz, rule.body * scale) || !wayClear(bx, bz, x + s * (d - 0.3), z + c * (d - 0.3), rule.body * scale)) return null;
    return { x: bx, y, z: bz, face, off: Math.abs(lip - water) };
  }
  return null;
}

const BESIDE = [2.8, 7.5] as const; // metres from the water its young one goes beside her own way, and where it has come into it
const CLEAR = 1.4; // metres from the middle of the one to the middle of the other, at the least
/** How far aside of her way its young one's own runs, so many metres from the water: 1, as far as they drink from one another. */
export const besideWay = (along: number): number => {
  const t = Math.max(0, Math.min(1, (BESIDE[1] - along) / (BESIDE[1] - BESIDE[0])));
  return t * t * (3 - 2 * t);
};

/** All about a pool that its place is looked for among: what stands there, who keeps a post, the ways. */
interface About {
  trees: XZ[];
  foes: XZ[];
  roads: { a: XZ; b: XZ; width: number }[];
}

function about(p: XZ): About {
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)];
  const out: About = { trees: [], foes: [], roads: [...roadsAbout(cx, cz)] };
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const c = chunkContent(cx + i, cz + j);
    for (const q of c.props) if (q.kind === 'tree' || q.kind === 'pine') out.trees.push(q);
    for (const s of c.spawns) out.foes.push(s.at);
  }
  return out;
}

const count = (list: readonly XZ[], x: number, z: number, within: number): number => list.reduce((n, q) => n + (Math.hypot(q.x - x, q.z - z) < within ? 1 : 0), 0);

/** The way home from `from`: over all the ground it can go to within its reach, the nearest first, to where the wood is thickest. */
function* wayHome(from: XZ, pool: MarshPool, rule: DrinkerRule, all: About): Generator<void, XZ[] | null> {
  const most = rule.home[1];
  const n = Math.ceil(most / GRID);
  const W = n * 2 + 1;
  const cost = new Float32Array(W * W).fill(Infinity);
  const by = new Int32Array(W * W).fill(-1);
  const shut = new Uint8Array(W * W); // 1: looked at from all its sides; 2: it cannot stand there
  const at = (k: number): XZ => ({ x: from.x + ((k % W) - n) * GRID, z: from.z + (Math.floor(k / W) - n) * GRID });
  const fit = new Map<number, boolean>();
  const stands = (k: number): boolean => {
    let yes = fit.get(k);
    if (yes === undefined) {
      const { x, z } = at(k);
      yes = standable(x, z) && waterOver(x, z) < -0.06 && !all.foes.some((f) => Math.hypot(f.x - x, f.z - z) < rule.foe) && !all.roads.some((s) => segmentDistance(x, z, s.a, s.b) < s.width / 2 + rule.road);
      fit.set(k, yes);
    }
    return yes;
  };
  const open = [n * W + n];
  cost[open[0]!] = 0;
  let [best, worth] = [-1, -Infinity];
  for (let turns = 0; open.length; turns++) {
    if (turns % 4 === 3) yield;
    let low = 0;
    for (let i = 1; i < open.length; i++) if (cost[open[i]!]! < cost[open[low]!]!) low = i;
    const k = open[low]!;
    open[low] = open[open.length - 1]!;
    open.pop();
    if (shut[k]) continue;
    shut[k] = 1;
    const p = at(k);
    const c = cost[k]!;
    if (c >= rule.home[0]) {
      const trees = count(all.trees, p.x, p.z, rule.wood.within);
      const w = Math.min(9, trees) + 1.5 * hash2(k, pool.x, 77) - Math.abs(c - 27) * 0.14;
      if (trees >= rule.wood.trees && w > worth) [best, worth] = [k, w];
    }
    const y = surface(p.x, p.z);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const [i, j] = [(k % W) + a, Math.floor(k / W) + b];
      if ((!a && !b) || i < 0 || j < 0 || i >= W || j >= W) continue;
      const to = j * W + i;
      const far = Math.hypot(a, b) * GRID;
      const next = c + far * (1 + 0.5 * hash2(to, pool.z, 78)); // (no two beasts go as the crow flies)
      if (shut[to] || next > most || next >= cost[to]! || !stands(to)) continue;
      const q = at(to);
      if (Math.abs(surface(q.x, q.z) - y) > RISE * far || !wayClear(p.x, p.z, q.x, q.z, rule.body)) continue;
      cost[to] = next;
      by[to] = k;
      open.push(to);
    }
  }
  if (best < 0) return null;
  const way: XZ[] = [];
  for (let k = best; k >= 0; k = by[k]!) way.unshift(at(k));
  return way;
}

/** A way of corners made one that a great beast would tread: its corners cut, where nothing stands in them, and then points at even distances. A few metres at a time. */
function* trodden(corners: readonly XZ[], body: number): Generator<void, V3[]> {
  let at = [...corners];
  for (let turn = 0; turn < 3; turn++) {
    const out: XZ[] = [at[0]!];
    for (let i = 0; i + 1 < at.length; i++) {
      const [a, b] = [at[i]!, at[i + 1]!];
      const cut = (t: number): XZ => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
      out.push(cut(0.25), cut(0.75));
    }
    out.push(at[at.length - 1]!);
    let clear = true;
    for (let i = 1; clear && i < out.length; i++) {
      clear = wayClear(out[i - 1]!.x, out[i - 1]!.z, out[i]!.x, out[i]!.z, body * 0.8);
      if (i % 8 === 0) yield;
    }
    if (!clear) break;
    at = out;
  }
  const out: V3[] = [];
  let over = 0;
  for (let i = 0; i + 1 < at.length; i++) {
    const [a, b] = [at[i]!, at[i + 1]!];
    const far = Math.hypot(b.x - a.x, b.z - a.z);
    for (; over < far; over += STEP) {
      const [x, z] = [a.x + ((b.x - a.x) * over) / far, a.z + ((b.z - a.z) * over) / far];
      out.push({ x, y: surface(x, z), z });
    }
    over -= far;
  }
  return out;
}

const poolsAbout = (p: XZ): MarshPool[] => [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => marshIn(chunkOf(p.x) + i, chunkOf(p.z) + j)));

const found = new Map<string, DrinkPlace | null>();

/** The place at a pool, if a beast comes to it: sliced, for a good deal of ground is looked at. */
function* placeJob(pool: MarshPool, region: string): Generator<void, DrinkPlace | null> {
  const key = `${pool.x},${pool.z}`;
  const known = found.get(key);
  if (known !== undefined) return known;
  const rule = DRINKERS[region]!;
  let out: DrinkPlace | null = null;
  const own = hash2(pool.x, pool.z, 9401);
  if (own < rule.share) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) yield* marshJob(chunkOf(pool.x) + i, chunkOf(pool.z) + j); // (the pools about it, a little at a time where nobody asked for them yet)
  if (own < rule.share && !poolsAbout(pool).some((q) => q !== pool && Math.hypot(q.x - pool.x, q.z - pool.z) < rule.apart && hash2(q.x, q.z, 9401) < own)) { // (of two that are near each other, one)
    const all = about(pool);
    const scale = LIFE_MODELS[rule.critter]!.scale;
    const shores: { brink: Brink; off: number }[] = [];
    for (let i = 0; i < BEARINGS; i++, yield) {
      const way = ((i + hash2(pool.x, pool.z, 9402)) / BEARINGS) * Math.PI * 2;
      const [s, c] = [Math.sin(way), Math.cos(way)];
      let d = 1;
      while (d < 16 && waterOver(pool.x + s * d, pool.z + c * d) > -0.02) d += 0.5;
      const brink = kneelsAt(pool.x + s * (d + 5), pool.z + c * (d + 5), way + Math.PI, rule, scale);
      if (!brink || all.foes.some((f) => Math.hypot(f.x - brink.x, f.z - brink.z) < rule.foe) || all.roads.some((r) => segmentDistance(brink.x, brink.z, r.a, r.b) < r.width / 2 + rule.road)) continue;
      const wood = Math.min(...all.trees.map((t) => Math.hypot(t.x - brink.x, t.z - brink.z)), 40);
      shores.push({ brink, off: brink.off * 30 + Math.max(0, wood - 8) * 0.25 + hash2(i, pool.x, 9403) * 2 });
    }
    shores.sort((a, b) => a.off - b.off);
    for (const { brink, off } of shores.slice(0, 5)) {
      if (off > 30) break;
      const [s, c] = [Math.sin(brink.face), Math.cos(brink.face)];
      const back = { x: brink.x - s * 2.4, z: brink.z - c * 2.4 }; // (it comes to it straight on)
      if (!standable(back.x, back.z) || !wayClear(brink.x, brink.z, back.x, back.z, rule.body)) continue;
      const home = yield* wayHome(back, pool, rule, all);
      if (!home) continue;
      const way = yield* trodden([brink, ...home], rule.body);
      yield;
      let eaves = way.length - 1;
      while (eaves > 8 && count(all.trees, way[eaves - 1]!.x, way[eaves - 1]!.z, 6) > 0) eaves--;
      let beside: Brink | null = null;
      if (hash2(pool.x, pool.z, 9404) < rule.families) {
        const small = LIFE_MODELS[rule.young]!.scale;
        const first = hash2(pool.x, pool.z, 9405) < 0.5 ? 1 : -1;
        for (const [side, off, in_] of [1.6, 2, 2.5, 3.1, 3.8].flatMap((off) => [0.14, -0.1, 0.4].flatMap((in_) => [[first, off, in_], [-first, off, in_]] as const))) {
          yield;
          const [x, z] = [brink.x + c * side * off - s * 0.6, brink.z - s * side * off - c * 0.6];
          const own = kneelsAt(x, z, brink.face - side * in_, rule, small); // (turned a little toward her, or from her)
          if (!own || own.off > 0.3 || Math.hypot(own.x - brink.x, own.z - brink.z) < 1.45) continue;
          const by = way.slice(0, BESIDE[1] / STEP + 1).map((p, i) => ({ x: p.x + (own.x - way[0]!.x) * besideWay(i * STEP), z: p.z + (own.z - way[0]!.z) * besideWay(i * STEP) }));
          if (by.some((p, i) => !standable(p.x, p.z) || waterOver(p.x, p.z) > -0.03 || (i > 0 && !wayClear(by[i - 1]!.x, by[i - 1]!.z, p.x, p.z, 0.45)))) continue;
          if (by.some((p) => Math.hypot(p.x - brink.x, p.z - brink.z) < CLEAR) || way.slice(0, by.length).some((p) => Math.hypot(p.x - own.x, p.z - own.z) < CLEAR)) continue; // (neither comes to its place through the other)
          beside = { x: own.x, y: own.y, z: own.z, face: own.face };
          break;
        }
      }
      out = { rule, region, seed: Math.floor(hash2(pool.x, pool.z, 9406) * 1e9), brink: { x: brink.x, y: brink.y, z: brink.z, face: brink.face }, beside, way, eaves, x: brink.x, z: brink.z };
      break;
    }
  }
  return keepFirst(found, key, out); // (another search may have been at this pool meanwhile, and the beasts that come to it are known by their place)
}

/** The places that are within `reach` metres of a point. A sliced job. */
export function* drinkPlacesJob(x: number, z: number, reach: number): Generator<void, DrinkPlace[]> {
  const out: DrinkPlace[] = [];
  for (let cx = chunkOf(x - reach); cx <= chunkOf(x + reach); cx++) for (let cz = chunkOf(z - reach); cz <= chunkOf(z + reach); cz++) {
    const region = chunkContent(cx, cz).region?.id;
    if (!region || !DRINKERS[region]) continue;
    for (const pool of yield* marshJob(cx, cz)) {
      const place = yield* placeJob(pool, region);
      if (place && Math.hypot(place.x - x, place.z - z) < reach) out.push(place);
    }
    yield;
  }
  return out;
}

/** ...at once. */
export const drinkPlacesBy = (x: number, z: number, reach: number): DrinkPlace[] => drain(drinkPlacesJob(x, z, reach));

/** What is trodden down in chunk (cx, cz) and about it: the ways to the water, and the shore at their ends. A sliced job. */
export function* troddenJob(cx: number, cz: number): Generator<void, Opening[]> {
  const S = WORLD.chunk;
  const [mx, mz] = [(cx + 0.5) * S, (cz + 0.5) * S];
  const near = S * 0.5 + 8;
  const out: Opening[] = [];
  const press = (x: number, z: number, r: number, tall: number, past: number): void => {
    if (Math.abs(x - mx) < near && Math.abs(z - mz) < near) out.push({ x, z, r, tall, past });
  };
  for (const p of yield* drinkPlacesJob(mx, mz, S * 1.3)) {
    p.way.forEach((at, i) => i % 2 || press(at.x, at.z, 0.8, p.rule.worn, 0.8));
    for (const b of p.beside ? [p.brink, p.beside] : [p.brink]) for (const d of [0, 1.1]) press(b.x + Math.sin(b.face) * d, b.z + Math.cos(b.face) * d, 1.2, p.rule.worn, 0.9);
  }
  return out;
}
