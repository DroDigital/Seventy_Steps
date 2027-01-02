/**
 * What grows where in a planted realm (2027-01-01; docs/FLORA.md, "Planting a realm"): the one function that says it, out of the realm's entry (data/plantings/) and a chunk's sheet (world/plantSheet.ts).
 * A point belongs to the place that likes it best; what closes its ground and what stands in it are taken from that place's lists by where the point lies in long bands that follow the slope, so each kind grows
 * in a drift that runs on for tens of metres, highest in its middle, with the next in the list beside it. Over them stand tall ones by threes and fives, and here and there lies a glade. It is all read
 * from the place itself, never from chance as one comes: a spot grows the same whenever it is looked at, in each of the three drawings and on both sides of a chunk's edge. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { valueNoise } from '../core/noise';
import { hash2 } from '../core/rng';
import { liked, PLANTED, type GladeRing, type Group, type Grown, type Measure, type Place, type Planting } from '../data/plantings';
import { edgeDistance } from './groundContact';
import { heartOf } from './landHeart';
import { SHEET, sample, sampleSheet, solidAt, type PlantSheet, type Sample } from './plantSheet';
import type { Glade } from './gladeSpots';
import type { Rect } from './worldMap';

/** One plant, as it stands (written over by each: keep nothing of it). */
export interface Growth {
  form: string;
  x: number;
  y: number;
  z: number;
  tall: number;
  /** Its own turn, and the bearing all of its drift bow to. */
  yaw: number;
  lean: number;
  /** How the ground rises under it. */
  gx: number;
  gz: number;
  /** 0..1, its own. */
  seed: number;
  /** 0..1, its drift's: slowly over the land, for its tone. */
  tone: number;
}

/** The spots: `FLOOR` to a metre for what closes the ground, `DRIFT` to two metres for what stands in it. */
const FLOOR = 1 / 3;
const DRIFT = 2 / 3;
/** Which of the spots each of the three drawings uses: every one, every second way along and across, every sixth; of the drifts every one, every second as on a chessboard, every third along and across. */
export const FLOOR_STEP = [1, 2, 6] as const;
export const DRIFT_STEP = [1, 2, 3] as const;
export type Level = 0 | 1 | 2;

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Up and down again between 0 and 1, evenly. */
const wander = (t: number): number => 1 - Math.abs(t - 2 * Math.floor(t / 2) - 1);

/** How strongly a place holds a point. */
export function hold(p: Place, s: Readonly<Record<Measure, number>>): number {
  let k = p.weight;
  for (const m in p.likes) k *= liked(p.likes[m as Measure]!, s[m as Measure]);
  return k;
}

/** Where `t` (0..1) falls in a list by its shares: the index, and through `at` how far into its own share (0..1). */
const at = { u: 0 };
function pick(list: readonly Grown[], t: number): number {
  let total = 0;
  for (const g of list) total += g.share;
  let left = t * total;
  for (let k = 0; k < list.length; k++) {
    const share = list[k]!.share;
    if (left < share || k === list.length - 1) {
      at.u = Math.min(1, Math.max(0, left / share));
      return k;
    }
    left -= share;
  }
  return -1;
}
/** Low at the edge of a drift, high from a quarter of the way in. */
const mound = (u: number): number => smooth(Math.min(u, 1 - u) * 3.4);

/** Where a point at height `y` lies in the bands its drifts follow: each whole number a list run through, there or back again. (A band bends a little of itself, so that no two edges of it run alike.) */
export function bandAt({ bands }: Pick<Planting, 'bands'>, x: number, z: number, y: number, heart: XZ | null = null): number {
  const own = valueNoise(x / bands.drift, z / bands.drift, 97);
  if (!bands.swirl || !heart) return own * 2.3 + y * bands.rise + bendAt(x, z);
  const [dx, dz] = [x - heart.x, z - heart.z];
  return 2 * (Math.hypot(dx, dz) / bands.swirl.apart + (bands.swirl.arms * Math.atan2(dx, dz)) / (Math.PI * 2)) + own * 0.75 + bendAt(x, z); // (a whole list there and back from arm to arm)
}
const bendAt = (x: number, z: number): number => valueNoise(x / 9, z / 9, 83) * 0.16;

/** What is worked out of a sheet once: which place has each metre, and where it lies in the bands. */
export interface Plan {
  readonly sheet: PlantSheet;
  readonly place: Uint8Array;
  readonly floor: Float32Array;
  readonly drift: Float32Array;
}

/** Whether anything may grow within two metres of a metre where nothing may: what stands on the very edge of a way asks that metre what place it is in. */
function nearRoom(sheet: PlantSheet, i: number, j: number): boolean {
  for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const [q, w] = [i + a, j + b];
    if (q >= 0 && q < SHEET && w >= 0 && w < SHEET && sheet.room[w * SHEET + q]! > 0) return true;
  }
  return false;
}

export function* planJob(sheet: PlantSheet): Generator<void, Plan> {
  const { planting, x0, z0 } = sheet;
  const { bands, places } = planting;
  const size = SHEET * SHEET;
  const out: Plan = { sheet, place: new Uint8Array(size), floor: new Float32Array(size), drift: new Float32Array(size) };
  const s = sample();
  const heart = bands.swirl ? heartOf(planting) : null;
  for (let j = 0; j < SHEET; j++) {
    for (let i = 0; i < SHEET; i++) {
      const k = j * SHEET + i;
      if (sheet.room[k]! <= 0 && !nearRoom(sheet, i, j)) continue;
      const [x, z] = [x0 + i, z0 + j];
      sampleSheet(sheet, x, z, s);
      let best = -1;
      for (let p = 0; p < places.length; p++) {
        const v = hold(places[p]!, s) * (0.8 + 0.4 * valueNoise(x / 5.5, z / 5.5, 71 + p));
        if (v > best) [best, out.place[k]] = [v, p];
      }
      out.drift[k] = bandAt(planting, x, z, s.y, heart);
      out.floor[k] = bands.one ? out.drift[k]! : valueNoise(x / bands.floor, z / bands.floor, 89) * 2.3 + s.y * bands.rise * 0.7 + bendAt(x, z);
    }
    if (j % 12 === 11) yield;
  }
  return out;
}

const between = ([lo, hi]: readonly [number, number], t: number): number => lo + (hi - lo) * t;

/** What the wind and the light have made of a whole drift: the way it bows, its tone. */
const leanAt = (p: Planting, x: number, z: number): number => (p.combed?.to ?? 0) + (valueNoise(x / 46, z / 46, 101) - 0.5) * (p.combed?.wander ?? 3.2);
/** Under this much of a rise a metre, water runs as it is sent and not as the land lies (`Planting.falls`). */
const LEVEL = 0.05;
/** Or the way the water drew off it, where that laid it; or, in a place that bows to the realm's heart, the way there. */
function leanOf(p: Planting, place: Place | null, x: number, z: number): number {
  if (p.falls && !place?.toward) { // (`s`, the point itself, was asked for before its lean is)
    const [own, h] = [leanAt(p, x, z), heartOf(p)];
    const far = h ? Math.hypot(x - h.x, z - h.z) || 1 : 1;
    const [ox, oz] = h ? [(x - h.x) / far, (z - h.z) / far] : [0, 0];
    return Math.atan2(-s.gx + LEVEL * (ox + 0.45 * Math.sin(own)), -s.gz + LEVEL * (oz + 0.45 * Math.cos(own)));
  }
  const at = place?.toward ? heartOf(p) : null;
  return at ? Math.atan2(at.x - x, at.z - z) + (valueNoise(x / 4, z / 4, 113) - 0.5) * 0.9 : leanAt(p, x, z);
}

/** The run of a place that holds along (x, z): the same over some tens of metres. */
const runAt = (p: Place, x: number, z: number): readonly Grown[] => p.runs![Math.min(p.runs!.length - 1, Math.floor(wander(valueNoise(x / 72, z / 72, 103) * 4) * p.runs!.length))]!;

/** The bed of a place that a point of its bands lies in (`Place.beds`). */
const bedAt = (p: Place, v: number): NonNullable<Place['beds']>[number] => p.beds![((Math.floor(v / 2) % p.beds!.length) + p.beds!.length) % p.beds!.length]!;

export interface Growing {
  /** Everything that grows in `r`, which lies in the plan's chunk, as drawing `level` has it. */
  (plan: Plan, r: Rect, level: Level, see: (g: Growth) => void): void;
}

const g: Growth = { form: '', x: 0, y: 0, z: 0, tall: 0, yaw: 0, lean: 0, gx: 0, gz: 0, seed: 0, tone: 0 };
const s: Sample = sample();

/** The glade a point lies in or on the rim of, and how far from its middle; and, where it is laid in rings, in which, how far across it (0..1), and whether on a way in (then in none). */
const inGlade = { glade: null as Glade | null, d: 0, rim: false, ring: null as GladeRing | null, across: 0 };
function gladeAt(plan: Plan, x: number, z: number): typeof inGlade {
  inGlade.glade = null;
  inGlade.ring = null;
  const of = plan.sheet.planting.glades;
  const deep = of?.deep ?? 0;
  const wild = of?.rings ? 0.22 : 1.6; // (what is laid in rings was laid out by someone)
  for (const q of plan.sheet.glades) {
    const [dx, dz] = [x - q.x, z - q.z];
    if (Math.abs(dx) > q.r + deep + 1 || Math.abs(dz) > q.r + deep + 1) continue;
    const d = Math.hypot(dx, dz) + wild * (valueNoise(x / 2.6, z / 2.6, 107) - 0.5);
    if (d > q.r + deep) continue;
    const round = Math.PI * 2;
    const off = Math.abs(((Math.atan2(dx, dz) - q.way + Math.PI * 3) % round) - Math.PI);
    inGlade.glade = q;
    inGlade.d = d;
    if (!of?.rings) {
      inGlade.rim = d > q.r && off > 0.55;
      return inGlade;
    }
    const step = round / (of.ways ?? 1);
    const on = d > WAY && Math.abs(off - step * Math.round(off / step)) * d < WAY;
    inGlade.rim = d > q.r && !on;
    if (d > q.r || on) return inGlade;
    let from = 0;
    for (const ring of of.rings) {
      const wide = ring.wide * q.r;
      if (d < from + wide || ring === of.rings[of.rings.length - 1]) {
        inGlade.ring = ring;
        inGlade.across = Math.min(0.999, (d - from) / wide);
        break;
      }
      from += wide;
    }
    return inGlade;
  }
  return inGlade;
}

/** Half the width of a way into a glade that is laid in rings. */
const WAY = 0.62;

/** Whether a thing of `r` metres has room at (x, z) beside what stands. */
function clear(sheet: PlantSheet, x: number, z: number, r: number): boolean {
  const near = solidAt(sheet, x, z);
  if (near) for (const c of near) if (edgeDistance(c, x, z) < r) return false;
  return true;
}

const nearest = (sheet: PlantSheet, x: number, z: number): number => Math.round(z - sheet.z0) * SHEET + Math.round(x - sheet.x0);

function put(form: string, x: number, z: number, tall: number, seed: number, yaw: number, lean: number, see: (g: Growth) => void): void {
  g.form = form;
  g.x = x;
  g.y = s.y;
  g.z = z;
  g.tall = tall;
  g.seed = seed;
  g.yaw = yaw * Math.PI * 2;
  g.lean = lean;
  g.gx = s.gx;
  g.gz = s.gz;
  g.tone = valueNoise(x / 17, z / 17, 109);
  see(g);
}

/** How often the kinds of a ring's list come round in it, for each radian. */
const RING_TURNS = 3 / Math.PI;

/** The least of its height a plant is cut down to where there is not the room; less, and it does not stand there. */
const LEAST = 0.62;

function floorIn(plan: Plan, r: Rect, step: number, see: (g: Growth) => void): void {
  const { sheet } = plan;
  const { places, glades } = sheet.planting;
  const [i0, i1, j0, j1] = [Math.round(r.x0 / FLOOR), Math.round(r.x1 / FLOOR), Math.round(r.z0 / FLOOR), Math.round(r.z1 / FLOOR)];
  const half = (step - 1) / 2;
  for (let j = Math.ceil(j0 / step) * step; j < j1; j += step) for (let i = Math.ceil(i0 / step) * step; i < i1; i += step) {
    const [a, b] = [hash2(i, j, 3), hash2(i, j, 5)];
    const [x, z] = [(i + half + 0.5 + (a - 0.5) * 0.9 * step) * FLOOR, (j + half + 0.5 + (b - 0.5) * 0.9 * step) * FLOOR];
    sampleSheet(sheet, x, z, s);
    if (s.room < 0.05 || s.slope > 1.5) continue;
    const seed = hash2(i, j, 7);
    const k = nearest(sheet, x + (seed - 0.5) * 1.4, z + (a - 0.5) * 1.4);
    const q = gladeAt(plan, x, z);
    const place = q.glade && !q.rim ? null : places[plan.place[k]!]!;
    const v = (plan.floor[k] || plan.floor[nearest(sheet, x, z)]!) + (seed - 0.5) * 0.07;
    const list = place ? (place.beds ? bedAt(place, v).floor : place.floor) : (q.ring?.floor ?? glades!.floor);
    const t = q.ring ? wander(Math.atan2(x - q.glade!.x, z - q.glade!.z) * RING_TURNS + q.glade!.seed * 9 + (seed - 0.5) * 0.07) : wander(v);
    const n = pick(list, t);
    const grown = seed * 7.7 - Math.floor(seed * 7.7) > (list[n]!.few ?? 1) ? list[(n + 1) % list.length]! : list[n]!;
    if (!grown.form || !clear(sheet, x, z, 0.02)) continue;
    const tall = between(grown.tall!, mound(at.u) * 0.7 + 0.3 * b) * (0.88 + 0.24 * a);
    put(grown.form, x, z, Math.min(tall, s.room), seed, a * 7.3 + b, leanOf(sheet.planting, place, x, z), see);
  }
}

function driftsIn(plan: Plan, r: Rect, level: Level, see: (g: Growth) => void): void {
  const { sheet } = plan;
  const { places, glades } = sheet.planting;
  const step = DRIFT_STEP[level];
  const [i0, i1, j0, j1] = [Math.round(r.x0 / DRIFT), Math.round(r.x1 / DRIFT), Math.round(r.z0 / DRIFT), Math.round(r.z1 / DRIFT)];
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    if (level === 1 ? (i + j) % 2 !== 0 : level === 2 ? i % step !== 0 || j % step !== 0 : false) continue;
    const [a, b] = [hash2(i, j, 11), hash2(i, j, 13)];
    let [x, z] = [(i + 0.5 + (a - 0.5) * 0.86) * DRIFT, (j + 0.5 + (b - 0.5) * 0.86) * DRIFT];
    sampleSheet(sheet, x, z, s);
    if (s.room < 0.26 || s.slope > 0.95) continue;
    const seed = hash2(i, j, 17);
    const q = gladeAt(plan, x, z);
    let grown: Grown | undefined;
    let place: Place | null = null;
    if (q.ring) { // it stands in ranks round the middle, tallest in the midst of its ring
      const { stand, wide } = q.ring;
      if (!stand) continue;
      const [dx, dz] = [x - q.glade!.x, z - q.glade!.z];
      const broad = wide * q.glade!.r;
      const ranks = Math.max(1, Math.round(broad / DRIFT));
      const to = (Math.floor(q.across * ranks) + 0.5) / ranks;
      const far = 1 + ((to - q.across) * broad * 0.88) / Math.max(0.3, Math.hypot(dx, dz));
      [x, z] = [q.glade!.x + dx * far, q.glade!.z + dz * far];
      sampleSheet(sheet, x, z, s);
      grown = stand[pick(stand, wander(Math.atan2(dx, dz) * RING_TURNS + q.glade!.seed * 9 + seed * 0.05))];
      at.u = 0.5 - 0.3 * Math.abs(to * 2 - 1);
    } else if (q.glade) {
      if (!q.rim) continue;
      const turn = Math.atan2(x - q.glade.x, z - q.glade.z) / (Math.PI * 2);
      grown = glades!.rim[pick(glades!.rim, wander(turn * 4 + q.glade.seed * 9 + seed * 0.12))];
      at.u = Math.min(at.u, 1 - at.u) * 0.5 + 0.25 * (1 - Math.abs((q.d - q.glade.r) / glades!.deep - 0.5) * 2) + 0.12;
    } else {
      const k = nearest(sheet, x + (seed - 0.5) * 1.2, z + (a - 0.5) * 1.2);
      place = places[plan.place[k]!]!;
      if (place.runs && place.by) {
        const v = (s[place.by.of] - place.by.from) / (place.by.to - place.by.from) + (seed - 0.5) * 0.14;
        if (v < 0 || v > 1) continue;
        const run = runAt(place, x, z);
        grown = run[pick(run, v)];
      } else if (place.drifts || place.beds) { // (or, for some tens of metres, one of the runs in its stead)
        const v = (plan.drift[k] || plan.drift[nearest(sheet, x, z)]!) + (seed - 0.5) * 0.06;
        const list = place.beds ? bedAt(place, v).stand : place.runs ? runAt(place, x, z) : place.drifts!;
        grown = list?.[pick(list, wander(v))];
      }
    }
    if (!grown?.form || seed * 7.7 - Math.floor(seed * 7.7) > (grown.thick ?? 1)) continue;
    const tall = between(grown.tall!, mound(at.u)) * (0.84 + 0.3 * b);
    if (s.room < tall * LEAST || !clear(sheet, x, z, 0.16)) continue;
    put(grown.form, x, z, Math.min(tall, s.room), seed, a * 5.1 + b, leanOf(sheet.planting, place, x, z), see);
  }
}

/** A group about its middle: the leader, and the rest round it, lower, leaning away from one another. */
function groupAt(plan: Plan, of: Group, place: Place | null, x: number, z: number, a: number, b: number, r: Rect, see: (g: Growth) => void): void {
  const many = of.many[Math.floor(a * 0.999 * of.many.length)]!;
  const [i, j] = [Math.round(x * 16), Math.round(z * 16)];
  for (let n = 0; n < many; n++) {
    const h = hash2(i + n * 31, j - n * 17, 23);
    const turn = b * 6.283 + n * 2.399 + (h - 0.5) * 0.7;
    const out = n === 0 ? 0 : of.spread * (0.75 + 0.3 * h + 0.32 * Math.sqrt(n));
    const [px, pz] = [x + Math.sin(turn) * out, z + Math.cos(turn) * out];
    sampleSheet(plan.sheet, px, pz, s);
    const own = between(of.tall!, n === 0 ? 0.55 + 0.45 * h : 0.35 * h) * (n === 0 ? 1 : 0.86);
    const tall = place || n > 0 || s.wood < of.tall![0] * 0.45 ? own : Math.min(own, s.wood); // (a glade's heart is as high as there is room for: without one the glade is a hole)
    const fits = s.wood >= tall * 0.9 && s.slope < 0.7 && clear(plan.sheet, px, pz, Math.min(0.9, tall * 0.24));
    if (!fits && n === 0) return;
    if (fits && px >= r.x0 && px < r.x1 && pz >= r.z0 && pz < r.z1) put(of.form, px, pz, tall, h, n === 0 ? b : turn / (Math.PI * 2), n === 0 || place?.toward ? leanOf(plan.sheet.planting, place, px, pz) : turn, see);
  }
}

function weigh(of: readonly Group[], t: number): Group {
  return of[pick(of, t)]!;
}

/** The farthest a group's members stand from its middle. */
const WIDE = 3.4;

/** How thick the tall ones stand where they are gathered: none between two stands, and in the middle of one so many more that there are as many of them in all. */
function standsAt(x: number, z: number, apart: number): number {
  const t = Math.min(1, Math.max(0, (valueNoise(x / apart, z / apart, 7907) - 0.42) / 0.24));
  return 2.3 * t * t * (3 - 2 * t);
}

/** And of which kind: the most of a stand is of one. */
function kindAt(x: number, z: number, apart: number, own: number): number {
  const wide = apart * 1.3;
  return own < 0.68 ? hash2(Math.floor(x / wide), Math.floor(z / wide), 47) : (own - 0.68) / 0.32;
}

function tallIn(plan: Plan, r: Rect, see: (g: Growth) => void): void {
  const { sheet } = plan;
  const { places, glades } = sheet.planting;
  const G = PLANTED.group;
  const [cx0, cz0] = [sheet.cx * 64, sheet.cz * 64];
  for (let j = Math.floor((r.z0 - WIDE) / G); j <= Math.floor((r.z1 + WIDE) / G); j++) for (let i = Math.floor((r.x0 - WIDE) / G); i <= Math.floor((r.x1 + WIDE) / G); i++) {
    const [a, b, c] = [hash2(i, j, 29), hash2(i, j, 31), hash2(i, j, 37)];
    const [x, z] = [(i + 0.12 + 0.76 * a) * G, (j + 0.12 + 0.76 * b) * G];
    if (x < r.x0 - WIDE || x > r.x1 + WIDE || z < r.z0 - WIDE || z > r.z1 + WIDE || x < cx0 - WIDE || z < cz0 - WIDE) continue;
    if (gladeAt(plan, x, z).glade) continue;
    const place = places[plan.place[nearest(sheet, x, z)]!]!;
    const t = place.tall;
    if (!t) continue;
    const share = t.share * (t.gathered ? standsAt(x, z, t.gathered) : 1);
    if (c >= share) continue;
    groupAt(plan, weigh(t.of, t.gathered ? kindAt(x, z, t.gathered, c / share) : c / share), place, x, z, hash2(i, j, 41), hash2(i, j, 43), r, see);
  }
  for (const q of sheet.glades) if (q.x > r.x0 - WIDE && q.x < r.x1 + WIDE && q.z > r.z0 - WIDE && q.z < r.z1 + WIDE) groupAt(plan, weigh(glades!.hearts, q.seed), null, q.x, q.z, (q.seed * 7.3) % 1, (q.seed * 3.9) % 1, r, see);
}

export const growIn: Growing = (plan, r, level, see) => {
  floorIn(plan, r, FLOOR_STEP[level], see);
  driftsIn(plan, r, level, see);
  tallIn(plan, r, see);
};

/** The forms a realm's entry names. */
export function formsOf(p: Planting): string[] {
  const out = new Set<string>();
  const take = (list: readonly Grown[] | undefined): void => list?.forEach((w) => void (w.form && out.add(w.form)));
  for (const q of p.places) {
    take(q.floor);
    take(q.drifts);
    q.runs?.forEach(take);
    q.beds?.forEach((b) => {
      take(b.floor);
      take(b.stand);
    });
    take(q.tall?.of);
  }
  p.glades?.rings?.forEach((q) => {
    take(q.floor);
    take(q.stand);
  });
  for (const list of [p.glades?.floor, p.glades?.rim, p.glades?.hearts, p.climbs?.up, p.climbs?.down] as readonly (readonly { form: string }[] | undefined)[]) list?.forEach((w) => void (w.form && out.add(w.form)));
  return [...out];
}
