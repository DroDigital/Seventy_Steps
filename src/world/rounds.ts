/**
 * Where one goes that keeps a round (2027-01-01; data/rounds.ts, docs/FAUNA_REALMS.md): the places it knows in a square of the land, each on ground that is what it asks
 * for, and the ways between them, along which nothing stands that it would have to go through. The same every time. What grows on the ways is worn down by
 * it, or one would see two ears go by (`wornJob`). Pure: no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import { hash2 } from '../core/rng';
import { drain, keepFirst } from '../core/slicer';
import { ROUNDS, type RoundRule } from '../data/rounds';
import { WORLD } from '../data/tuning';
import { fits, waterOver } from './herds';
import { roadsAbout, type Opening } from './plantSheet';
import { segmentDistance } from './roads';
import { standable, surface } from './terrain';
import { wayClear } from './wayClear';
import { chunkOf, regionAt } from './worldMap';

/** A place it knows, and which others it goes to from there. */
export interface Stop extends V3 {
  readonly ways: readonly number[];
}

export interface Round extends XZ {
  readonly rule: RoundRule;
  readonly region: string;
  readonly seed: number;
  readonly stops: readonly Stop[];
}

const GRID = 4.2; // metres from one place that is looked at to the next
const APART = 6; // ...and from one that is taken to the next
const ROOM = 0.45; // metres to either side it likes to have of what stands by its way
const PACE = 1.3; // metres between the points of a way that are looked at
const RISE = 0.5; // the steepest a way may be, metres up to a metre along

/** Whether it can go straight from one to the other: nothing stands there, no water, no bank. */
function goes(a: XZ, b: XZ): boolean {
  const far = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.ceil(far / PACE);
  let was = surface(a.x, a.z);
  for (let k = 1; k <= n; k++) {
    const [x, z] = [a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n];
    const y = surface(x, z);
    if (!standable(x, z) || waterOver(x, z) > -0.1 || Math.abs(y - was) > (RISE * far) / n) return false;
    was = y;
  }
  return wayClear(a.x, a.z, b.x, b.z, ROOM);
}

const nearRoad = (x: number, z: number, most: number): boolean => roadsAbout(chunkOf(x), chunkOf(z)).some((s) => segmentDistance(x, z, s.a, s.b) - s.width / 2 < most);

/** Up to `most` of the places that hang together with the first, so taken that the round is long and not a knot: whichever it can go to next is the farther from where it began. */
function drawnOut(first: number, at: readonly XZ[], ways: readonly (readonly number[])[], most: number): number[] {
  const own = [first];
  const off = (k: number): number => Math.hypot(at[k]!.x - at[first]!.x, at[k]!.z - at[first]!.z);
  while (own.length < most) {
    const edge = [...new Set(own.flatMap((k) => ways[k]!))].filter((k) => !own.includes(k));
    if (!edge.length) break;
    const far = (k: number): number => off(k) + (own.length % 3 ? 0 : -2 * off(k)); // (every third of them near it, so that there are ways round)
    own.push(edge.reduce((a, b) => (far(b) > far(a) ? b : a)));
  }
  return own;
}

const found = new Map<string, Round | null>();

/** The round of square (i, j) of a realm, by its `n`th rule, if there is one: sliced, for it looks at a good deal of ground. */
function* roundJob(region: string, n: number, i: number, j: number): Generator<void, Round | null> {
  const key = `${region}:${n}:${i},${j}`;
  const known = found.get(key);
  if (known !== undefined) return known;
  const rule = ROUNDS[region]![n]!;
  const salt = 8101 + n * 89;
  let out: Round | null = null;
  if (hash2(i, j, salt) < rule.share) {
    const taken: XZ[] = [];
    const cells = Math.floor(rule.every / GRID);
    for (let a = 0; a < cells; a++) for (let b = 0; b < cells; b++) {
      const [u, v] = [a + i * 4096, b + j * 4096];
      const x = i * rule.every + (a + 0.15 + 0.7 * hash2(u, v, salt + 1)) * GRID;
      const z = j * rule.every + (b + 0.15 + 0.7 * hash2(u, v, salt + 2)) * GRID;
      if (taken.some((o) => Math.hypot(o.x - x, o.z - z) < APART) || !nearRoad(x, z, rule.ground.road?.[1] ?? Infinity)) continue;
      if (fits(x, z, region, rule.ground, 1) && wayClear(x, z, x + 0.01, z, ROOM)) taken.push({ x, z });
      yield;
    }
    const ways = taken.map((): number[] => []);
    for (let a = 0; a < taken.length; a++) for (let b = a + 1; b < taken.length; b++) {
      const [p, q] = [taken[a]!, taken[b]!];
      const d = Math.hypot(p.x - q.x, p.z - q.z);
      if (d < rule.leg[0] || d > rule.leg[1]) continue;
      yield;
      if (!goes(p, q)) continue;
      ways[a]!.push(b);
      ways[b]!.push(a);
    }
    const [most, seed] = [rule.stops[1], Math.floor(hash2(i, j, salt + 3) * 1e9)];
    // Of all it might know, the piece that hangs together and has the most in it, from its middle outward.
    let best: number[] = [];
    const seen = new Set<number>();
    for (let a = 0; a < taken.length; a++) {
      if (seen.has(a)) continue;
      const piece = [a];
      seen.add(a);
      for (let k = 0; k < piece.length; k++) for (const b of ways[piece[k]!]!) if (!seen.has(b)) {
        seen.add(b);
        piece.push(b);
      }
      if (piece.length > best.length) best = piece;
    }
    if (best.length >= rule.stops[0]) {
      const own = drawnOut(best[seed % best.length]!, taken, ways, most);
      if (own.length >= rule.stops[0]) {
        const stops = own.map((a): Stop => ({ x: taken[a]!.x, y: surface(taken[a]!.x, taken[a]!.z), z: taken[a]!.z, ways: ways[a]!.map((b) => own.indexOf(b)).filter((b) => b >= 0) }));
        out = { rule, region, seed, stops, x: stops.reduce((s, q) => s + q.x, 0) / stops.length, z: stops.reduce((s, q) => s + q.z, 0) / stops.length };
      }
    }
  }
  return keepFirst(found, key, out); // (another search may have been through it meanwhile, and the fox that lives there is known by its round)
}

/** The rounds that have some of their ways within `reach` metres of a point. A sliced job. */
export function* roundsJob(x: number, z: number, reach: number): Generator<void, Round[]> {
  const out: Round[] = [];
  const region = regionAt(x, z)?.id;
  for (const [n, rule] of (region ? (ROUNDS[region] ?? []) : []).entries()) {
    const to = (v: number): number => Math.floor(v / rule.every);
    for (let i = to(x - reach); i <= to(x + reach); i++) for (let j = to(z - reach); j <= to(z + reach); j++) {
      const r = yield* roundJob(region!, n, i, j);
      if (r && r.stops.some((s) => Math.hypot(s.x - x, s.z - z) < reach)) out.push(r);
    }
  }
  return out;
}

/** ...at once. */
export const roundsBy = (x: number, z: number, reach: number): Round[] => drain(roundsJob(x, z, reach));

/** What is worn down in chunk (cx, cz) and about it, for what grows there to be laid by (render/planting/field.ts). A sliced job. */
export function* wornJob(cx: number, cz: number): Generator<void, Opening[]> {
  const S = WORLD.chunk;
  const [mx, mz] = [(cx + 0.5) * S, (cz + 0.5) * S];
  const near = S * 0.5 + 8;
  const out: Opening[] = [];
  for (const r of yield* roundsJob(mx, mz, S * 1.3)) r.stops.forEach((a, k) => {
    for (const w of a.ways) {
      if (w < k) continue;
      const b = r.stops[w]!;
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 1.1);
      for (let t = 0; t <= n; t++) {
        const [x, z] = [a.x + ((b.x - a.x) * t) / n, a.z + ((b.z - a.z) * t) / n];
        if (Math.abs(x - mx) < near && Math.abs(z - mz) < near) out.push({ x, z, r: 0.55, tall: r.rule.worn, past: 0.55 });
      }
    }
  });
  return out;
}
