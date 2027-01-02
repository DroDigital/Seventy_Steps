/**
 * Where the companies of the ground keep (2027-01-01; data/herds.ts, docs/FAUNA_REALMS.md): a square of the land at a time, the first piece of it that is what
 * they ask for, and well away from foes, sites and whoever keeps a camp. The same every time. The growth about them is bitten down (`grazedIn`), or nobody would see
 * them in the land as it is overgrown now (world/plantSheet.ts). 2027-01-02: a search is a sliced job, a few places of a square at a time, and where a chunk is dry no shore is looked for (wetLand.ts):
 * it was done in one piece as land came in, and held the picture for up to three seconds by Innsmouth's shore. Pure: no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import { createRng, hash2 } from '../core/rng';
import { drain, keepFirst } from '../core/slicer';
import { CRITTERS, type Habit } from '../data/fauna';
import { HERD_CLEAR, HERDS, type HerdGround, type HerdRule } from '../data/herds';
import { LIFE_MODELS } from '../data/lifeModels';
import { WORLD } from '../data/tuning';
import { onRow, ROW_STEP, rowJob, type RowPoint } from './bedRows';
import { chunkContent } from './chunks';
import { nestsOf, type Nest } from './haunts';
import { marshJob, standingWater, type MarshPool } from './marsh';
import { worldLayout } from './placements';
import { roadsAbout, type Opening } from './plantSheet';
import { regionPlan } from './regionPlan';
import { segmentDistance } from './roads';
import { padDistance } from './sitePads';
import { inDungeon, standable, strandAt, surface } from './terrain';
import { wayClear } from './wayClear';
import { mayBeWet, mayHoldWater } from './wetLand';
import { chunkKey, chunkOf } from './worldMap';

/** A company's piece of ground. */
export interface Herd extends V3 {
  readonly rule: HerdRule;
  readonly region: string;
  readonly seed: number;
  /** Where the water is that they are by, if they asked for it. */
  readonly water: XZ | null;
  readonly nests: readonly Nest[];
  /** The line they lie along, where they lie in a row (bedRows.ts). */
  readonly line?: readonly RowPoint[];
}

const TRIES = 26; // places of a square that are looked at
const AROUND = 8; // ways one looks for water, and for how the ground lies
const CREST = 15; // metres off that a rise is measured from

/** The ground at a point, the strand's past the border of the land. */
const lie = (x: number, z: number): number => strandAt(x, z)?.y ?? surface(x, z);

/** How deep the water is at a point: the sea's as it lies, or what stands on the land; below zero, how high the ground is over it. */
export const waterOver = (x: number, z: number): number => (standingWater(x, z) ?? WORLD.seaLevel) - lie(x, z);

/** The nearest water within `most` metres, by looking about. */
function waterBy(x: number, z: number, most: number): { at: XZ; d: number } | null {
  for (let r = 0; r <= most; r += 1) for (let k = 0; k < (r ? AROUND * 2 : 1); k++) {
    const a = (k * Math.PI) / AROUND;
    const at = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r };
    if (mayBeWet(at.x, at.z) && waterOver(at.x, at.z) > 0.05) return { at, d: r };
  }
  return null;
}

/** From (x, z) straight down to the water, no farther off than `most`: where the ground lies `over` metres over it. None where there is no water, or nothing but water. */
function toTide(x: number, z: number, over: number, most: number): XZ | null {
  const by = waterBy(x, z, most);
  if (!by || by.d === 0) return null;
  if (waterOver(x, z) > -over) return { x, z };
  let [dry, wet] = [0, 1];
  for (let k = 0; k < 9; k++) {
    const t = (dry + wet) / 2;
    if (waterOver(x + (by.at.x - x) * t, z + (by.at.z - z) * t) < -over) dry = t;
    else wet = t;
  }
  return { x: x + (by.at.x - x) * wet, z: z + (by.at.z - z) * wet };
}

/** Whether one that wades may stand at a point: in so much water as it stands in, on a bed that is no cliff; one that does not, where anybody may. */
export function foothold(x: number, z: number, depth?: readonly [least: number, most: number]): boolean {
  if (!depth) return standable(x, z);
  const s = strandAt(x, z);
  return (s ? !s.face && !s.foot : standable(x, z)) && waterOver(x, z) < depth[1];
}

/** The ground it goes on: as `surface`, and the strand's past the border of the land. */
export const ground = (x: number, z: number): number => lie(x, z);

const within = (d: number, span: readonly [number, number] | undefined): boolean => !span || (d >= span[0] && d <= span[1]);

const TREES: ReadonlySet<string> = new Set(['tree', 'pine']);
const WALLS: ReadonlySet<string> = new Set(['house', 'wall', 'ruin', 'steeple', 'tower', 'monolith', 'obelisk', 'pillar']);

/** Whether a piece of ground is what they ask for; the water it is by, where they asked. */
export function fits(x: number, z: number, region: string, g: HerdGround, spread: number): { water: XZ | null } | null {
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  const here = chunkContent(cx, cz);
  if ((here.region ?? here.coast)?.id !== region || inDungeon(x, z) || !foothold(x, z, g.depth)) return null;
  const y = lie(x, z);
  if (!within(y - WORLD.seaLevel, g.height ?? (g.depth ? undefined : [0.3, 1e3]))) return null;
  const deep = waterOver(x, z); // (asked before the ways, the sites and the trees about it are: most places by a shore fail of it)
  if (g.depth ? !within(deep, g.depth) : deep > -0.1) return null;
  const r = Math.min(4, spread);
  for (let k = 0; k < 6; k++) if (Math.abs(lie(x + Math.cos(k * 1.047) * r, z + Math.sin(k * 1.047) * r) - y) > g.slope * r) return null;
  if (g.crest) {
    let about = 0;
    for (let k = 0; k < AROUND; k++) about += lie(x + Math.cos((k * Math.PI * 2) / AROUND) * CREST, z + Math.sin((k * Math.PI * 2) / AROUND) * CREST) / AROUND;
    if (!within(y - about, g.crest)) return null;
  }
  const road = roadsAbout(cx, cz).reduce((d, s) => Math.min(d, segmentDistance(x, z, s.a, s.b) - s.width / 2), Infinity);
  if (road < Math.min(1.5, g.road?.[0] ?? 1.5) || !within(road, g.road)) return null; // (none on a way itself but who asks for it)
  const clear = HERD_CLEAR;
  if (worldLayout().padsNear(x, z, clear.pad + spread).some((p) => padDistance(p, x, z) < clear.pad + spread * 0.5)) return null;
  const plan = regionPlan((here.region ?? here.coast)!);
  const taken = [...plan.features.filter((f) => f.kind === 'camp' || f.kind === 'graveyard'), ...plan.traders, ...plan.shutIns.map((s) => s.step)];
  if (taken.some((f) => Math.hypot(f.x - x, f.z - z) < clear.place + ('r' in f ? (f.r as number) : 0))) return null;
  let [wood, wall] = [Infinity, Infinity];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const c = chunkContent(cx + i, cz + j);
    if (c.spawns.some((s) => Math.hypot(s.at.x - x, s.at.z - z) < clear.post)) return null;
    for (const p of c.props) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (TREES.has(p.kind)) wood = Math.min(wood, d);
      else if (WALLS.has(p.kind)) wall = Math.min(wall, d - Math.hypot(p.w, p.d));
    }
  }
  if (!within(wood, g.wood) || !within(wall, g.wall)) return null;
  if (!g.water) return { water: null };
  const by = waterBy(x, z, g.water[1]);
  return by && by.d >= g.water[0] ? { water: by.at } : null;
}

/** Where each of them stands, none in another's way: a place tried at a time. */
function* company(rule: HerdRule, x: number, z: number, seed: number): Generator<void, Nest[]> {
  const rng = createRng(seed);
  const n = rule.count[0] + Math.floor(rng() * (rule.count[1] - rule.count[0] + 1));
  const out: Nest[] = [];
  const apart = rule.ways?.apart ?? Math.min(1.6, rule.spread * 0.55);
  for (let i = 0; i < n * 9 && out.length < n; i++, yield) {
    const [a, r] = [rng() * Math.PI * 2, rule.spread * 0.85 * Math.sqrt(rng())];
    const at = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r };
    if (out.some((o) => Math.hypot(o.x - at.x, o.z - at.z) < apart) || (out.length > 0 && !wayClear(x, z, at.x, at.z)) || !foothold(at.x, at.z, rule.ground.depth)) continue;
    if (rule.ground.depth ? !within(waterOver(at.x, at.z), rule.ground.depth) : waterOver(at.x, at.z) > -0.05) continue;
    out.push({ critter: rule.critter, x: at.x, y: lie(at.x, at.z), z: at.z, seed: Math.floor(rng() * 1e9), yaw: rng() * Math.PI * 2 });
  }
  let last = out.length;
  for (const other of rule.with ?? []) for (let k = 0; k < other.most && last > 1; k++) if (rng() < other.share) out[--last] = { ...out[last]!, critter: other.critter };
  return out;
}

/** A row of them along the edge of a bed, its middle near (x, z), if there is one and it is open all the way. */
function* inRow(rule: HerdRule, region: string, x: number, z: number, seed: number): Generator<void, { line: RowPoint[]; nests: Nest[] } | null> {
  const rng = createRng(seed);
  let n = rule.count[0] + Math.floor(rng() * (rule.count[1] - rule.count[0] + 1));
  const [apart, ends] = [rule.apart!, rule.ground.row!.ends];
  const roads = roadsAbout(chunkOf(x), chunkOf(z));
  const laid = (): Generator<void, RowPoint[] | null> => rowJob(region, x, z, (n - 1) * apart + 2 * ends, (px, pz) => standable(px, pz) && wayClear(x, z, px, pz) && roads.every((s) => segmentDistance(px, pz, s.a, s.b) - s.width / 2 > rule.ground.road![0]));
  let line = yield* laid();
  if (!line && n > rule.count[0]) { // (there is not the room for all of them: as few as there may be)
    n = rule.count[0];
    line = yield* laid();
  }
  if (!line) return null;
  const of = line;
  return { line, nests: Array.from({ length: n }, (_, k) => {
    const along = ends + k * apart + (rng() - 0.5) * apart * 0.16;
    const p = onRow(of, along);
    return { critter: rule.critter, x: p.x, y: lie(p.x, p.z), z: p.z, seed: Math.floor(rng() * 1e9), yaw: p.yaw, along };
  }) };
}

/** Where each of them sits along the brink of a pool: out of the water, or in it to the chin, and most with their faces to it. A place tried at a time. */
function* brink(rule: HerdRule, p: MarshPool, seed: number): Generator<void, Nest[]> {
  const rng = createRng(seed);
  const n = Math.min(rule.count[1], Math.round(rule.count[0] + (rule.count[1] - rule.count[0]) * rng() * Math.min(1, p.area / 90)));
  const [dry, wet] = rule.ground.depth!;
  const steep = (x: number, z: number): boolean => rule.ground.slope < 1 && [[1, 0], [0, 1]].some(([a, b]) => Math.abs(lie(x + a!, z + b!) - lie(x - a!, z - b!)) > 2 * rule.ground.slope);
  const out: Nest[] = [];
  for (let i = 0; i < n * 8 && out.length < n; i++, yield) {
    const a = rng() * Math.PI * 2;
    const want = rng() < 0.3 && wet > 0 ? wet * (0.5 + 0.5 * rng()) : dry * (0.15 + 0.85 * rng()) + Math.min(0, wet) * 0.15; // (three in ten sit in it)
    let r = 0.4;
    const over = (d: number): number => p.y - lie(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d);
    while (r < rule.spread - 0.5 && over(r) > want) r += 0.1;
    const at = { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r };
    if (!within(over(r), rule.ground.depth) || out.some((o) => Math.hypot(o.x - at.x, o.z - at.z) < (rule.apart ?? 0.75)) || steep(at.x, at.z) || !standable(at.x, at.z) || !wayClear(p.x, p.z, at.x, at.z)) continue;
    const aside = (rng() - 0.5) * (rng() < 0.25 ? 4.5 : 1.7);
    let yaw = a + Math.PI + aside;
    const long = (LIFE_MODELS[rule.critter]?.lies?.[0] ?? 0) * 1.5; // (a long one that sleeps out of the water turns till its nose is out of it too)
    for (let k = 0; wet < 0 && k < 12 && waterOver(at.x + Math.sin(yaw) * long, at.z + Math.cos(yaw) * long) > -0.03; k++) yaw += aside < 0 ? -0.25 : 0.25;
    out.push({ critter: rule.critter, x: at.x, y: lie(at.x, at.z), z: at.z, seed: Math.floor(rng() * 1e9), yaw });
  }
  return out;
}

/** The company of a pool of the marsh, if it has one: none by a foe's post. */
function* atPool(region: string, n: number, p: MarshPool): Generator<void, Herd | null> {
  const key = `${region}:${n}:pool:${p.x},${p.z}`;
  const known = found.get(key);
  if (known !== undefined) return known;
  const rule = HERDS[region]![n]!;
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)];
  let out: Herd | null = null;
  let quiet = hash2(p.x, p.z, 7001 + n * 97) < rule.share;
  for (let i = -1; i <= 1 && quiet; i++) for (let j = -1; j <= 1; j++) if (chunkContent(cx + i, cz + j).spawns.some((s) => Math.hypot(s.at.x - p.x, s.at.z - p.z) < HERD_CLEAR.post)) quiet = false;
  if (quiet) {
    const seed = Math.floor(hash2(p.x, p.z, 7002 + n * 97) * 1e9);
    const nests = yield* brink(rule, p, seed);
    if (nests.length >= rule.count[0]) {
      const herd: Herd = { rule, region, seed, x: p.x, y: lie(p.x, p.z), z: p.z, water: { x: p.x, z: p.z }, nests: [] };
      (herd as { nests: readonly Nest[] }).nests = nests.map((q) => ({ ...q, herd }));
      out = herd;
    }
  }
  return keepFirst(found, key, out);
}

const found = new Map<string, Herd | null>();

/** The company of square (i, j) of a realm, by its `n`th rule, if there is one: a place of it at a time. */
function* herdJob(region: string, n: number, i: number, j: number): Generator<void, Herd | null> {
  const key = `${region}:${n}:${i},${j}`;
  const known = found.get(key);
  if (known !== undefined) return known;
  if (found.size > 6000) found.clear();
  const rule = HERDS[region]![n]!;
  const salt = 7001 + n * 97;
  let out: Herd | null = null;
  const [S, far] = [rule.every, rule.ground.tide === undefined ? 0 : rule.ground.water![1]];
  const shore = far === 0 || mayHoldWater({ x0: i * S - far, z0: j * S - far, x1: (i + 1) * S + far, z1: (j + 1) * S + far }); // (no tide's edge is within reach of any place of it)
  if (shore && hash2(i, j, salt) < rule.share) for (let t = 0; t < TRIES && !out; t++, yield) {
    const tried = { x: (i + hash2(i, j, salt + 2 + t * 2)) * rule.every, z: (j + hash2(i, j, salt + 3 + t * 2)) * rule.every };
    const at = rule.ground.tide === undefined ? tried : toTide(tried.x, tried.z, rule.ground.tide, rule.ground.water![1]);
    if (!at) continue;
    if (at !== tried) yield; // (the way down to the water was the half of it)
    const { x, z } = at;
    const ok = fits(x, z, region, rule.ground, rule.spread);
    if (!ok) continue;
    const seed = Math.floor(hash2(i, j, salt + 1) * 1e9);
    const row = rule.ground.row ? yield* inRow(rule, region, x, z, seed) : undefined;
    const nests = row === undefined ? yield* company(rule, x, z, seed) : (row?.nests ?? []);
    if (nests.length < rule.count[0]) continue;
    const mid = row ? onRow(row.line, ((row.line.length - 1) * ROW_STEP) / 2) : { x, z };
    if (row && !fits(mid.x, mid.z, region, rule.ground, rule.spread)) continue; // (the edge of the bed is a little way off)
    const herd: Herd = { rule, region, seed, x: mid.x, y: lie(mid.x, mid.z), z: mid.z, water: ok.water, nests: [], ...(row ? { line: row.line } : {}) };
    (herd as { nests: readonly Nest[] }).nests = nests.map((q) => ({ ...q, herd }));
    out = herd;
  }
  return keepFirst(found, key, out);
}

const about = new Map<number, readonly Herd[]>();

/** The companies whose ground has its middle in chunk (cx, cz), looked for a little at a time. A sliced job. */
export function* herdsJob(cx: number, cz: number): Generator<void, readonly Herd[]> {
  const key = chunkKey(cx, cz);
  const known = about.get(key);
  if (known) return known;
  const c = chunkContent(cx, cz);
  const region = (c.region ?? c.coast)?.id;
  const rules = region ? (HERDS[region] ?? []) : [];
  const out: Herd[] = [];
  const S = WORLD.chunk;
  if (rules.length) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { // (what `fits` reads of the land about, each a step of its own where it was not read yet)
    chunkContent(cx + i, cz + j);
    yield;
    yield* marshJob(cx + i, cz + j);
  }
  for (const [n, rule] of rules.entries()) {
    if (rule.ground.pool) {
      for (const p of yield* marshJob(cx, cz)) {
        const h = yield* atPool(region!, n, p);
        if (h) out.push(h);
      }
      continue;
    }
    const to = (v: number): number => Math.floor(v / rule.every);
    const past = rule.ground.tide !== undefined || rule.ground.row ? 1 : 0; // (where they are found lies a little off where they were looked for: maybe over the border of the chunk)
    for (let i = to(cx * S) - past; i <= to((cx + 1) * S - 0.01) + past; i++) for (let j = to(cz * S) - past; j <= to((cz + 1) * S - 0.01) + past; j++) {
      const h = yield* herdJob(region!, n, i, j);
      if (h && chunkOf(h.x) === cx && chunkOf(h.z) === cz && !out.some((o) => Math.hypot(o.x - h.x, o.z - h.z) < o.rule.spread + h.rule.spread + 3)) out.push(h);
    }
  }
  return keepFirst(about, key, out);
}

/** ...at once (where the land about was made they have been found). */
export const herdsIn = (cx: number, cz: number): readonly Herd[] => about.get(chunkKey(cx, cz)) ?? drain(herdsJob(cx, cz));

/** Where a small life of the ground has its own place in what grows: it sits or runs about on what it has trodden flat, and is seen there. */
const TRODDEN: Partial<Record<Habit, Omit<Opening, 'x' | 'z'>>> = { prowl: { r: 0.9, tall: 0.1, past: 0.22 }, scurry: { r: 1.3, tall: 0.08, past: 0.2 } };

/** What they have bitten down in chunk (cx, cz) and about it, and what a cat or the rats have trodden at the foot of a house, for what grows there to be laid by (render/planting/field.ts). A sliced job. */
export function* grazedJob(cx: number, cz: number): Generator<void, Opening[]> {
  const out: Opening[] = [];
  for (const n of nestsOf(cx, cz)) {
    const low = TRODDEN[CRITTERS[n.critter].habit];
    if (low && Math.abs(n.y - surface(n.x, n.z)) < 0.3) out.push({ x: n.x, z: n.z, ...low });
  }
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const h of yield* herdsJob(cx + i, cz + j)) {
    if (h.rule.bitten !== undefined) out.push({ x: h.x, z: h.z, r: h.rule.spread, tall: h.rule.bitten, past: 0.16, wood: 0.5 });
  }
  return out;
}

/** ...at once. */
export const grazedIn = (cx: number, cz: number): Opening[] => drain(grazedJob(cx, cz));
