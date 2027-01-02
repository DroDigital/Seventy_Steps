/**
 * The rounds the penguins go (2027-01-01; data/wondersFaunaWing.ts PENGUINS): a square of the land at a time, a ring of open snow about its middle that no wall stands in, no way crosses, no foe is
 * posted by and no door of the city under the ice is near. Found a little at a time, for the land is asked about a great deal (`seekRound`); what comes of it is a line that closes on itself, with
 * the stretches of it where they go on their breasts (`roundOf`). Pure: no Three.js.
 */

import type { V3, XZ } from '../../core/geom';
import { createRng, hash2 } from '../../core/rng';
import { PENGUINS } from '../../data/wondersFaunaWing';
import { fits } from '../../world/herds';
import { worldLayout } from '../../world/placements';
import { roadsAbout } from '../../world/plantSheet';
import { segmentDistance } from '../../world/roads';
import { inDungeon, surface } from '../../world/terrain';
import { wayClear } from '../../world/wayClear';
import { chunkOf, regionAt } from '../../world/worldMap';

const P = PENGUINS;
const STEP = 0.5; // metres from one point of a round to the next
const BODY = 0.5; // metres to either side they need
const TRIES = 14; // ...the later ones for a smaller round

/** A stretch of a round, metres along it. */
export interface Stretch { from: number; to: number; down: boolean }

export interface Round {
  /** The line, a point every `STEP` metres, closed. */
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  long: number;
  /** Where they go on their breasts: down a slope, or along the flat because they like it. */
  lies: readonly Stretch[];
  at: V3;
}

export interface OnRound extends V3 { yaw: number; grade: number }

/** The round through `corners`, over ground at `height`. `flat`: where on it (0..1) and for how many metres they go sledging on the level. */
export function roundOf(corners: readonly XZ[], height: (x: number, z: number) => number, flat?: readonly [at: number, long: number]): Round {
  const n = corners.length;
  const fine: XZ[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [corners[(i + n - 1) % n]!, corners[i]!, corners[(i + 1) % n]!, corners[(i + 2) % n]!];
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const of = (p: number, q: number, r: number, s: number): number => 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
      fine.push({ x: of(a.x, b.x, c.x, d.x), z: of(a.z, b.z, c.z, d.z) });
    }
  }
  const far = [0];
  for (let i = 1; i <= fine.length; i++) far.push(far[i - 1]! + Math.hypot(fine[i % fine.length]!.x - fine[i - 1]!.x, fine[i % fine.length]!.z - fine[i - 1]!.z));
  const count = Math.max(8, Math.round(far[fine.length]! / STEP));
  const long = far[fine.length]!;
  const r = { x: new Float32Array(count), y: new Float32Array(count), z: new Float32Array(count), long, lies: [] as Stretch[], at: { x: 0, y: 0, z: 0 } };
  for (let i = 0, k = 0; i < count; i++) {
    const s = (i / count) * long;
    while (far[k + 1]! < s) k++;
    const t = (s - far[k]!) / Math.max(1e-6, far[k + 1]! - far[k]!);
    const [a, b] = [fine[k]!, fine[(k + 1) % fine.length]!];
    [r.x[i], r.z[i]] = [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t];
    r.y[i] = height(r.x[i]!, r.z[i]!);
    r.at.x += r.x[i]! / count;
    r.at.y += r.y[i]! / count;
    r.at.z += r.z[i]! / count;
  }
  // where it goes down, over two metres at a time
  const each = long / count;
  const over = Math.round(1 / each);
  const falls = Array.from({ length: count }, (_, i) => (r.y[(i + count - over) % count]! - r.y[(i + over) % count]!) / (2 * over * each) > P.down);
  for (let i = 0; i < count; i++) {
    if (!falls[i] || falls[(i + count - 1) % count]) continue;
    let k = i;
    while (k < i + count && (falls[k % count] || falls[(k + 1) % count] || falls[(k + 2) % count])) k++;
    if ((k - i) * each >= P.long) r.lies.push({ from: i * each, to: k * each, down: true });
  }
  if (flat) {
    const from = flat[0] * long;
    const meets = (f: number, t: number): boolean => r.lies.some((l) => [-long, 0, long].some((o) => f < l.to + o + 9 && t > l.from + o - 9));
    if (!meets(from, from + flat[1]) && flat[1] < long * 0.3) r.lies.push({ from, to: from + flat[1], down: false });
  }
  return r;
}

/** Where one is that has gone `s` metres along it, `aside` metres to the left of the line. */
export function roundAt(r: Round, s: number, aside: number, out: OnRound): OnRound {
  const n = r.x.length;
  const u = ((((s / r.long) % 1) + 1) % 1) * n;
  const i = Math.floor(u) % n;
  const t = u - Math.floor(u);
  const [h, j, k] = [(i + n - 1) % n, (i + 1) % n, (i + 2) % n];
  const along = (v: Float32Array): number => v[i]! + (v[j]! - v[i]!) * t;
  // (the way it goes there, eased from point to point)
  const way = (v: Float32Array): number => (v[j]! - v[h]!) * (1 - t) + (v[k]! - v[i]!) * t;
  const [dx, dz] = [way(r.x), way(r.z)];
  const far = Math.hypot(dx, dz) || 1;
  out.yaw = Math.atan2(dx, dz);
  out.grade = way(r.y) / far;
  out.x = along(r.x) + (dz / far) * aside;
  out.y = along(r.y);
  out.z = along(r.z) - (dx / far) * aside;
  return out;
}

/** The stretch one is on that they go on their breasts, if it is on one, and how far into it. */
export function lyingAt(r: Round, s: number): { on: Stretch; into: number } | null {
  const u = ((s % r.long) + r.long) % r.long;
  for (const on of r.lies) for (const v of [u, u + r.long]) if (v >= on.from && v < on.to) return { on, into: v - on.from };
  return null;
}

/** The ways into the city under the ice, and what there is of it. */
export function shunnedDoors(): { doors: readonly XZ[]; rects: readonly { x0: number; z0: number; x1: number; z1: number }[] } {
  const own = worldLayout().dungeons.filter((d) => d.layout.region === P.region);
  return { doors: own.map((d) => d.layout.rooms[0]!), rects: own.map((d) => d.layout.rect) };
}

/** Metres from a point to the nearest of them: how far off a door is, or a wall of it and as much again as a door is the worse. */
export function offDoors(all: ReturnType<typeof shunnedDoors>, x: number, z: number): number {
  let d = Infinity;
  for (const q of all.doors) d = Math.min(d, Math.hypot(q.x - x, q.z - z));
  for (const q of all.rects) d = Math.min(d, Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1)) + P.doors * 0.55);
  return d;
}

/** Whether one of them may be at a point: on its own open snow, off the ways, and far enough from the doors and the courts. */
export function mayGo(all: ReturnType<typeof shunnedDoors>, x: number, z: number): boolean {
  if (regionAt(x, z)?.id !== P.region || inDungeon(x, z) || offDoors(all, x, z) < P.doors) return false;
  if (worldLayout().arenas.some((a) => Math.hypot(a.x - x, a.z - z) < a.radius + P.court)) return false;
  return roadsAbout(chunkOf(x), chunkOf(z)).every((s) => segmentDistance(x, z, s.a, s.b) - s.width / 2 > P.road);
}

/** Looks for the round of square (i, j), one corner of it to a step; null, if there is none. */
export function* seekRound(all: ReturnType<typeof shunnedDoors>, i: number, j: number): Generator<undefined, Round | null> {
  if (hash2(i, j, 9101) > P.share) return null;
  const rng = createRng(((i * 73856093) ^ (j * 19349663)) >>> 0);
  const ground = { slope: P.steep, height: [0.6, 1e3] as const };
  const open = (a: XZ, b: XZ): boolean => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2.2);
    let was = surface(a.x, a.z);
    for (let k = 1; k < n; k++) {
      const [x, z] = [a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n];
      const y = surface(x, z);
      if (Math.abs(y - was) > P.steep * 2.6 || !mayGo(all, x, z)) return false;
      was = y;
    }
    return wayClear(a.x, a.z, b.x, b.z, BODY);
  };
  for (let t = 0; t < TRIES; t++) {
    yield;
    const at = { x: (i + 0.2 + 0.6 * rng()) * P.every, z: (j + 0.2 + 0.6 * rng()) * P.every };
    if (!mayGo(all, at.x, at.z)) continue;
    const turn = rng() * Math.PI * 2;
    const way = rng() < 0.5 ? 1 : -1;
    const corners: XZ[] = [];
    let spare = 5; // (corners that may be left out: it goes straight on to the next)
    for (let k = 0; k < P.corners && spare >= 0; k++) {
      let found: XZ | null = null;
      for (let q = 0; q < 7 && !found; q++) {
        const a = turn + way * ((k + 0.5 * (rng() - 0.5)) / P.corners) * Math.PI * 2;
        const r = (P.ring[0] + (P.ring[1] - P.ring[0]) * rng()) * (t < TRIES / 2 ? 1 : 0.66);
        const c = { x: at.x + Math.sin(a) * r, z: at.z + Math.cos(a) * r };
        const last = corners[corners.length - 1];
        if (mayGo(all, c.x, c.z) && (!last || open(last, c)) && fits(c.x, c.z, P.region, ground, 2)) found = c;
      }
      if (found) corners.push(found);
      else spare--;
      yield;
    }
    if (corners.length < 4 || !open(corners[corners.length - 1]!, corners[0]!)) continue;
    const round = roundOf(corners, surface, [rng(), P.flats[0] + (P.flats[1] - P.flats[0]) * rng()]);
    yield;
    // the line is rounder than its corners: it must be clear itself
    let clear = round.long > 45;
    const n = round.x.length;
    for (let k = 0; k < n && clear; k += 3) {
      const q = (k + 3) % n;
      clear = mayGo(all, round.x[k]!, round.z[k]!) && wayClear(round.x[k]!, round.z[k]!, round.x[q]!, round.z[q]!, BODY * 0.8);
      if (k % 30 === 0) yield;
    }
    if (clear) return round;
  }
  return null;
}
