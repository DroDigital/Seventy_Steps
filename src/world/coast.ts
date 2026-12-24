/**
 * The land's edge (2026-12-22, asked for: "the transition between the edges of the map looks bad (harsh line)", and the slope into the water "too
 * unified, uninspired and unnatural"). A region ends along a straight line half a kilometre long, for its sites, its roads and its foes; the ground
 * does not. It goes on past the line, farther at a headland than in a cove, and comes down to the sea in the way of its own country (data/coasts.ts):
 * here a beach under a bank, there a cliff cut in ledges with its foot in the water. All of it lies in the ring of chunks no region owns, so
 * nothing within a region moves by it. Pure: no Three.js; `land.ts` lays the ground by `shoreAt`.
 *
 * The shape is a graph over the border. `off` is how far a point is from the nearest land, and where it is asked how the coast runs is a point a few
 * metres out from there (`m`), so that a headland and a cove belong to a stretch of the border and turn a corner of the land with it; only the smallest
 * bites are taken at the point itself. Its noise is one for the whole world, and two realms' ways of making a coast cross-fade where they meet.
 */

import type { XZ } from '../core/geom';
import { fbm, valueNoise } from '../core/noise';
import { hash2 } from '../core/rng';
import { COAST, COASTS, HARBOUR, type Coast } from '../data/coasts';
import { WORLD } from '../data/tuning';
import { harbourAt } from './harbours';
import { nearOf, shareOf } from './regionShares';
import { chunkOf, nearestLand, walkableChunk, type Landfall } from './worldMap';

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const ease = (t: number): number => t * t * (3 - 2 * t);
const step = (a: number, b: number, v: number): number => ease(clamp01((v - a) / (b - a)));
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const SEED = WORLD.seed * 7;
const NONE = [0, 0] as const;

/** What of a coast is a number a neighbour's can be blended with. */
type Cut = Pick<Coast, 'reach' | 'cliff' | 'fall' | 'ledge' | 'step' | 'broken' | 'slabs'>;

/** How the coast runs at a point of the ring: what of it is headland, how much a cliff, where its water begins and where its brink is. */
export interface CoastAt {
  land: Landfall;
  cut: Cut;
  haven: number; // how much of a town's harbour it is, 0 to 1 (harbours.ts)
  head: number; // 0 at the head of a cove, 1 at the point of a headland
  cliff: number; // 0 a beach, 1 a cliff
  reach: number; // metres from the land to where the water begins here
  runs: number; // the same but for what the sea has bitten out just here
  bitten: number; // the share of its bites a beach shows
  fall: number; // metres from the brink to there, where it is a cliff
  past: number; // metres past the water's edge: below 0 still ashore
}

export const coastOf = (region: string): Coast => COASTS[region] ?? COASTS.hub;

/** The way the coast is cut at a point of the border: its realm's, or a blend of the realms' that meet there. */
function cutAt(land: Landfall, cx: number, cz: number): Cut {
  const by = nearOf(cx, cz);
  if (by.length < 2) return coastOf(land.region.id);
  let total = 0;
  const parts: [Coast, number][] = [];
  for (const n of by) {
    const w = shareOf(n.rect, land.x, land.z);
    if (w <= 1e-4) continue;
    parts.push([coastOf(n.region.id), w]);
    total += w;
  }
  if (parts.length < 2) return coastOf(land.region.id);
  const of = (get: (c: Coast) => number): number => parts.reduce((sum, [c, w]) => sum + get(c) * w, 0) / total;
  const pair = (key: 'reach' | 'cliff' | 'fall'): readonly [number, number] => [of((c) => c[key][0]), of((c) => c[key][1])];
  return { reach: pair('reach'), cliff: pair('cliff'), fall: pair('fall'), ledge: of((c) => c.ledge), step: of((c) => c.step), broken: of((c) => c.broken), slabs: of((c) => c.slabs) };
}

/** Noise drawn out so that it reaches its ends: value noise keeps to the middle, and every headland would be as long as the next. */
const drawn = (v: number, k = 1.9): number => ease(clamp01(0.5 + (v - 0.5) * k));

/** The coast at a point past the land's border; null on the land, and a chunk's width or more from it. */
export function coastAt(x: number, z: number): CoastAt | null {
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  const land = walkableChunk(cx, cz) ? null : nearestLand(x, z);
  if (!land) return null;
  const cut = cutAt(land, cx, cz);
  const out = 14 / Math.max(land.off, 1e-6);
  const [mx, mz] = [land.x + (x - land.x) * out, land.z + (z - land.z) * out];
  const head = clamp01(0.68 * drawn(valueNoise(mx / COAST.head, mz / COAST.head, SEED)) + 0.32 * drawn(valueNoise(mx / COAST.cape, mz / COAST.cape, SEED + 1)));
  const own = drawn(valueNoise(mx / 58, mz / 58, SEED + 2)); // (some headlands are low, some coves are walled)
  const haven = harbourAt(land.x, land.z); // (the sea comes in to a town's wharf, and no cliff stands before it)
  const cliff = (1 - haven) * step(0.2, 0.8, mix(cut.cliff[0], cut.cliff[1], clamp01(0.62 * head + 0.38 * own)));
  const [runs, bitten] = [mix(mix(cut.reach[0], cut.reach[1], head), HARBOUR.reach, haven), mix(0.6, 1, cliff) * (1 - 0.8 * haven)];
  const reach = Math.max(4, runs + bitten * biteAt(x, z));
  const fall = mix(cut.fall[0], cut.fall[1], valueNoise(mx / 19, mz / 19, SEED + 5));
  return { land, cut, haven, head, cliff, reach, runs, bitten, fall, past: land.off - reach };
}

/** What the sea has bitten out of the coast at a point, or left of it, in metres. */
const biteAt = (x: number, z: number): number =>
  COAST.bite[0] * (valueNoise(x / COAST.rag, z / COAST.rag, SEED + 3) * 2 - 1) + COAST.bite[1] * (valueNoise(x / 3.7, z / 3.7, SEED + 4) * 2 - 1);

/** How far down a cliff's face stands at `v` of the way across it, 0 at its brink and 1 at its foot: in ledges, each a little off the level and none the same. */
function ledges(v: number, tall: number, c: Cut, sway: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  const turn = Math.PI * 2 * Math.max(1, tall / c.step);
  const cut = c.ledge * step(0, 0.12, v) * step(0, 0.12, 1 - v); // (its brink and its foot are its own)
  return clamp01(v + (cut * (Math.sin(turn * v + sway) - Math.sin(sway))) / turn);
}

/** The two blocks of rock nearest a point: the joints part it into blocks `wide` metres across, no two alike. */
interface Blocks {
  own: readonly [i: number, j: number, x: number, z: number]; // the one it is of, and where that has its middle
  next: readonly [i: number, j: number, x: number, z: number];
  joint: number; // 1 within its own; toward 0 over the joint between them, a hand's breadth or two, where the one gives way to the other
}
function blocksAt(x: number, z: number, wide: number, seed: number): Blocks {
  const [u, w] = [x / wide, z / wide];
  const [iu, iw] = [Math.floor(u), Math.floor(w)];
  let [d1, d2] = [Infinity, Infinity];
  let [own, next]: [Blocks['own'], Blocks['next']] = [[0, 0, 0, 0], [0, 0, 0, 0]];
  for (let i = iu - 1; i <= iu + 1; i++) {
    for (let j = iw - 1; j <= iw + 1; j++) {
      const [mu, mw] = [i + 0.15 + 0.7 * hash2(i, j, seed), j + 0.15 + 0.7 * hash2(i, j, seed + 1)];
      const [du, dw] = [Math.abs(mu - u), Math.abs(mw - w)];
      const d = Math.max(du, dw) + 0.5 * Math.hypot(du, dw); // (between a square and a circle: rock parts along its joints)
      if (d < d1) [d1, own, d2, next] = [d, [i, j, mu * wide, mw * wide], d1, own];
      else if (d < d2) [d2, next] = [d, [i, j, mu * wide, mw * wide]];
    }
  }
  return { own, next, joint: clamp01((d2 - d1) / 0.24) };
}

/**
 * How far past the water's edge a point of a broken face stands: every point of a block stands where its middle does, a little in or out of its
 * neighbours, so that each has a top of its own and sheer sides. With it the block's own number, 0 to 1, for its tone.
 */
function broken(c: CoastAt, x: number, z: number, wide: number, seed: number): readonly [past: number, block: number] {
  const b = blocksAt(x, z, wide, seed);
  const off = Math.max(c.land.off, 1e-6);
  const [nx, nz] = [(x - c.land.x) / off, (z - c.land.z) / off];
  const stands = ([i, j, mx, mz]: Blocks['own']): number => {
    const reach = Math.max(4, c.runs + c.bitten * biteAt(mx, mz));
    return c.land.off + (mx - x) * nx + (mz - z) * nz - reach + (hash2(i, j, seed + 2) - 0.5) * 0.75 * wide;
  };
  const own = stands(b.own);
  return [b.joint >= 1 ? own : mix(stands(b.next), own, 0.5 + 0.5 * b.joint), hash2(b.own[0], b.own[1], seed + 3)];
}

/** What the sea has left standing of a headland it has eaten back: a stack, a few metres across and lower than the land it was of. */
interface Stack extends XZ {
  r: number;
  top: number; // how high it stands, as a share of the land's height behind it
}
const stacks = new Map<string, Stack | null>();

/** The stack of a cell of the lattice they stand on, if it has one: off a headland that falls as a cliff, more than its own breadth out from the water's edge. */
export function stackOf(i: number, j: number): Stack | null {
  const key = `${i},${j}`;
  let s = stacks.get(key);
  if (s !== undefined) return s;
  const n = (k: number): number => hash2(i, j, SEED + 40 + k);
  const [x, z, r] = [(i + 0.25 + 0.5 * n(0)) * COAST.apart, (j + 0.25 + 0.5 * n(1)) * COAST.apart, mix(COAST.stack[0], COAST.stack[1], n(2) * n(2))];
  const c = coastAt(x, z);
  const often = c && c.head > 0.5 && c.cliff > 0.55 && c.past > r + 2.5 && c.past < 22 && c.land.off < WORLD.chunk - 12 ? (coastOf(c.land.region.id).stacks * COAST.apart * COAST.apart) / 1900 : 0;
  s = n(3) < often ? { x, z, r, top: mix(0.3, 0.92, n(4)) } : null;
  stacks.set(key, s);
  return s;
}

/** How high a stack's rock stands at a point, in blocks that step down from its middle, and the number of the block; null where there is none. */
function stackAt(x: number, z: number, rise: number): readonly [y: number, block: number] | null {
  const [ci, cj] = [Math.floor(x / COAST.apart), Math.floor(z / COAST.apart)];
  for (let i = ci - 1; i <= ci + 1; i++) {
    for (let j = cj - 1; j <= cj + 1; j++) {
      const s = stackOf(i, j);
      if (!s || Math.hypot(x - s.x, z - s.z) > s.r + COAST.block) continue;
      const wide = COAST.block * 0.72;
      const b = blocksAt(x, z, wide, SEED + 31);
      const tall = ([bi, bj, mx, mz]: Blocks['own']): number => {
        const d = Math.hypot(mx - s.x, mz - s.z) / s.r;
        return d >= 1 ? -COAST.foot[1] : Math.max(0.5, rise * s.top) * (1 - 0.7 * d * d) - 0.9 * d * hash2(bi, bj, SEED + 33);
      };
      const own = tall(b.own);
      return [WORLD.seaLevel + (b.joint >= 1 ? own : mix(tall(b.next), own, 0.5 + 0.5 * b.joint)), hash2(b.own[0], b.own[1], SEED + 34)];
    }
  }
  return null;
}

/** The ground past the border as it lies. */
export interface Shore {
  y: number;
  cliff: number; // how much of a cliff it is there: 0 a beach, 1 a wall
  drop: number; // metres below its brink the face stands (0 before the brink, and on a beach)
  foot: boolean; // past its foot: the bed of the sea before it
  block: number; // the number, 0 to 1, of the block of rock it is of (0 where the face is not broken)
}

/** The ground at a point past the border where the land, had it gone on, would stand at `level`. */
export function shoreAt(c: CoastAt, level: number, x: number, z: number): Shore {
  const { off } = c.land;
  const sea = WORLD.seaLevel;
  const rise = level - sea;
  // The beach: a bank that begins somewhere along the way, and flattens to the water. High land with too little room for one falls as a cliff.
  const from = COAST.shoulder * (1 - c.haven) * valueNoise(x / 23, z / 23, SEED + 6);
  const beach = c.past < 0 ? sea + rise * (1 - ease(clamp01((off - c.reach * from) / Math.max(1, c.reach * (1 - from))))) : sea;
  const cliff = Math.max(c.cliff, step(COAST.bank[0], COAST.bank[1], (1.5 * rise) / (c.runs * (1 - from))));
  // The cliff: the land as it was to its brink, its turf rounded over it, and its face, broken into blocks and cut in ledges, down into the water.
  const under = mix(COAST.foot[0], COAST.foot[1], valueNoise(x / 13, z / 13, SEED + 7));
  const even = (c.past + c.fall) / c.fall;
  let [v, block] = [even, 0];
  const rough = c.cut.broken * step(-0.6, -0.1, even) * (1 - step(1.1, 1.6, even)) * step(COAST.wall - 0.1, COAST.wall + 0.1, cliff);
  if (rough > 0) {
    const { slabs } = c.cut;
    const small = slabs < 1 ? broken(c, x, z, COAST.block, SEED + 11) : NONE;
    const large = slabs > 0 ? broken(c, x, z, COAST.slab, SEED + 21) : NONE;
    v = mix(even, (mix(small[0], large[0], slabs) + c.fall) / c.fall, rough);
    block = slabs < 0.5 ? small[1] : large[1];
  }
  const clear = step(0.4, 2.6, off); // (nothing falls at the border itself)
  if (v > 0) v *= clear;
  const edge = clamp01((c.past + c.fall + COAST.brink) / COAST.brink);
  const lip = 0.5 * clear * (v <= 0 ? edge * edge : 1);
  let drop = cliff * (rise + under) * ledges(v, rise + under, c.cut, 4 * fbm(x / 26, z / 26, SEED + 8, 2));
  if (cliff >= COAST.wall && drop < COAST.lip) drop = 0;
  const y = mix(beach, level - lip * (1 - clamp01(v)), cliff) - drop;
  const foot = v >= 1;
  if (c.past <= 0) return { y, cliff, drop, foot, block };
  // Under the water: a shelf that goes down to the sea's floor before the ring ends, and here and there a stack.
  const deep = ease(clamp01(c.past / Math.max(8, WORLD.chunk - 4 - c.reach)));
  const bed = mix(y, WORLD.seaFloor, deep);
  const stack = c.past < 30 && c.head > 0.3 ? stackAt(x, z, rise) : null;
  if (stack && stack[0] > bed) return { y: stack[0], cliff: 1, drop: Math.max(level - stack[0], 0.1), foot: false, block: stack[1] };
  return { y: bed, cliff, drop, foot, block };
}

/** How much of the ground at a point past the border is beach: all of it as high as the sea throws its sand and shingle, along a ragged line; none at the border itself. */
export function beachShare(s: Shore, c: CoastAt, x: number, z: number): number {
  const line = WORLD.seaLevel + mix(COAST.strand[0], COAST.strand[1], 0.65 * valueNoise(x / 9, z / 9, SEED + 9) + 0.35 * valueNoise(x / 2.6, z / 2.6, SEED + 10));
  return step(line + COAST.wrack, line, s.y) * step(0, COAST.strandFrom, c.land.off);
}
