/**
 * The ways of Kingsport's throng (2027-01-01; data/wondersTown.ts THRONG): up this street and that to the church on Central Hill, and out of the doors of the houses between. They are worked
 * out from the town's own streets, its church and its houses, so they follow the town if it is changed, and go round whatever stands in them. And who goes by which, and when: that is a matter
 * of its number and the hour alone, so the same night has the same throng. Pure: no Three.js.
 */

import type { XZ } from '../../core/geom';
import { getRegion } from '../../data/regions';
import { THRONG } from '../../data/wondersTown';
import { chunkContent } from '../../world/chunks';
import type { CivicSite } from '../../world/civics';
import { houseFrame, houseHalf } from '../../world/houseAddons';
import { worldLayout } from '../../world/placements';
import { worldColliders, type Prop } from '../../world/props';
import { regionPlan } from '../../world/regionPlan';
import type { Road } from '../../world/roads';
import { edgeDistance, type Contact } from '../../world/groundContact';
import { ground } from '../../world/terrain';
import { chunksWithin } from './beds';

const T = THRONG;
export const STEP = 0.5; // metres from one point of a way to the next

/** A way: points half a metre apart, the last of them in the church's door. */
export interface Way {
  n: number;
  long: number; // metres
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  room: Float32Array; // metres from there to whatever stands nearest
  door: boolean; // it begins at a house's door
}

export interface Town {
  ways: readonly Way[]; // the streets' first
  door: { x: number; y: number; z: number; yaw: number }; // the church's: the middle of its sill, in the face of its tower, looking out
  graves: readonly { x: number; y: number; z: number }[];
}

const off = (a: XZ, b: XZ): number => Math.hypot(a.x - b.x, a.z - b.z);

/** The place on a line of points nearest to (x, z): which piece of it, how far along that, how far off. */
function nearest(pts: readonly XZ[], p: XZ): { i: number; at: XZ; d: number } {
  let best = { i: 0, at: pts[0]!, d: Infinity };
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const k = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    const at = { x: a.x + dx * k, z: a.z + dz * k };
    const d = off(p, at);
    if (d < best.d) best = { i, at, d };
  }
  return best;
}

/** Where two streets cross. */
function crossing(a: readonly XZ[], b: readonly XZ[]): XZ {
  let best = { at: a[0]!, d: Infinity };
  for (let i = 1; i < a.length; i++) for (let k = 0; k <= 12; k++) {
    const p = { x: a[i - 1]!.x + ((a[i]!.x - a[i - 1]!.x) * k) / 12, z: a[i - 1]!.z + ((a[i]!.z - a[i - 1]!.z) * k) / 12 };
    const on = nearest(b, p);
    if (on.d < best.d) best = { at: on.at, d: on.d };
  }
  return best.at;
}

/** Points `STEP` metres apart along a line. */
function spaced(line: readonly XZ[]): XZ[] {
  const out: XZ[] = [line[0]!];
  let left = STEP;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!];
    const long = off(a, b);
    let at = left;
    for (; at <= long; at += STEP) out.push({ x: a.x + ((b.x - a.x) * at) / long, z: a.z + ((b.z - a.z) * at) / long });
    left = at - long;
  }
  return out;
}

/** The line made easy: its corners rounded, and held off what stands beside it. Its first `keep` points and its last stay where they are. */
function* eased(line: XZ[], solid: readonly Contact[], keep: number): Generator<void, XZ[]> {
  const x = line.map((p) => p.x);
  const z = line.map((p) => p.z);
  let by: Contact[][] = [];
  for (let round = 0; round < 72; round++) {
    if (round % 6 === 0) yield;
    if (round % 12 === 0) by = x.map((_, i) => solid.filter((c) => near(c, x[i]!, z[i]!))); // (what is near enough to each point to be asked)
    for (let i = keep; i < x.length - 3; i++) {
      let px = x[i]! + (x[i - 1]! + x[i + 1]! - 2 * x[i]!) * 0.3;
      let pz = z[i]! + (z[i - 1]! + z[i + 1]! - 2 * z[i]!) * 0.3;
      for (const c of by[i]!) {
        const d = edgeDistance(c, px, pz);
        if (d >= c.reach) continue;
        const gx = edgeDistance(c, px + 0.05, pz) - d;
        const gz = edgeDistance(c, px, pz + 0.05) - d;
        const g = Math.hypot(gx, gz) || 1;
        const push = Math.min(0.5, (c.reach - d) * 0.5);
        px += (gx / g) * push;
        pz += (gz / g) * push;
      }
      x[i] = px;
      z[i] = pz;
    }
  }
  return spaced(x.map((_, i) => ({ x: x[i]!, z: z[i]! })));
}
const near = (c: Contact, x: number, z: number): boolean => {
  const r = c.hx + c.hz + c.reach + 1.5;
  return Math.abs(c.x - x) < r && Math.abs(c.z - z) < r && edgeDistance(c, x, z) < c.reach + 1.5;
};

function laid(line: XZ[], solid: readonly Contact[], door: boolean, sill: number): Way {
  const n = line.length;
  const [x, y, z, room] = [0, 0, 0, 0].map(() => new Float32Array(n)) as [Float32Array, Float32Array, Float32Array, Float32Array];
  line.forEach((p, i) => {
    x[i] = p.x;
    z[i] = p.z;
    let [sum, m] = [0, 0];
    for (let k = Math.max(0, i - 2); k <= Math.min(n - 1, i + 2); k++) [sum, m] = [sum + ground(line[k]!.x, line[k]!.z), m + 1];
    const up = smooth(2.6, 0.9, (n - 1 - i) * STEP); // (over the step before the church, and its sill)
    y[i] = (sum / m) * (1 - up) + sill * up; // (they glide: no step of the ground is felt)
    room[i] = solid.reduce((least, c) => (near(c, p.x, p.z) ? Math.min(least, edgeDistance(c, p.x, p.z)) : least), 3);
  });
  return { n, long: (n - 1) * STEP, x, y, z, room, door };
}

/** What stands about the church that they would have to go round. */
function* standing(c: CivicSite, reach: number): Generator<void, { solid: Contact[]; props: Prop[] }> {
  const solid: Contact[] = [];
  const props: Prop[] = [];
  for (const [cx, cz] of chunksWithin(c.x, c.z, reach)) {
    for (const p of chunkContent(cx, cz).props) {
      props.push(p);
      for (const s of worldColliders(p)) {
        const least = s.kind === 'cylinder' ? s.radius : s.kind === 'obox' ? Math.max(s.hx, s.hz) : 0;
        if (s.kind === 'cylinder' || (s.kind === 'obox' && least < 1)) solid.push({ x: s.x, z: s.z, hx: least, hz: least, yaw: 0, round: true, reach: T.clear }); // (a gravestone stood across the way is gone round, as a post is)
        else if (s.kind === 'obox') solid.push({ x: s.x, z: s.z, hx: s.hx, hz: s.hz, yaw: s.yaw, round: false, reach: T.clear });
      }
    }
    yield;
  }
  for (const s of worldLayout().signs) if (off(s, c) < reach) solid.push({ x: s.x, z: s.z, hx: 0.6, hz: 0.6, yaw: 0, round: true, reach: T.sign });
  return { solid, props };
}

/** The ways of the throng, worked out a piece at a time (a frame each, as he comes near them); null where the land has no such town. */
export function* layTown(): Generator<void, Town | null> {
  const region = getRegion(T.region);
  const plan = region && regionPlan(region);
  const church = plan?.civics.find((c) => c.def.id === T.church);
  if (!plan || !church) return null;
  const reach = 92;
  const { solid, props } = yield* standing(church, reach);
  const tower = props.filter((p) => p.kind === 'steeple').sort((a, b) => off(a, church) - off(b, church))[0];
  const [sin, cos] = [Math.sin(church.yaw), Math.cos(church.yaw)];
  const face = tower ? { x: tower.x + sin * tower.d, z: tower.z + cos * tower.d } : { x: church.x + sin * 8, z: church.z + cos * 8 };
  const sill = tower ? tower.y + 0.42 : ground(face.x, face.z); // (render/steepleShape.ts churchDoor)
  const before = (m: number): XZ => ({ x: face.x + sin * m, z: face.z + cos * m });

  const streets = plan.roads.filter((r): r is Road & { name: string } => r.street && !!r.name && off(nearest(r.pts, church).at, church) < 70);
  const line = (names: readonly string[], from: 0 | 1): XZ[] | null => {
    const roads = names.map((name) => streets.find((r) => r.name === name)?.pts);
    if (roads.some((r) => !r)) return null;
    const pts = roads as XZ[][];
    const out: XZ[] = [pts[0]![from ? pts[0]!.length - 1 : 0]!];
    for (let i = 1; i < pts.length; i++) out.push(crossing(pts[i - 1]!, pts[i]!));
    const last = nearest(pts[pts.length - 1]!, before(6)).at; // where that street passes the church
    out.push(last, before(2.4), before(1.2), before(-0.7));
    return out;
  };
  yield;
  const mains: Way[] = [];
  for (const w of T.ways) {
    const l = line(w.streets, w.from);
    if (l) mains.push(laid(yield* eased(spaced(l), solid, 3), solid, false, sill));
    yield;
  }
  if (!mains.length) return null;

  // and out of the houses between: those whose door looks on one of the ways, with nothing between
  const shut = new Set(plan.shutIns.map((s) => s.house));
  const doors: { way: Way; d: number }[] = [];
  for (const h of props) {
    if (h.kind !== 'house' || h.civic === 'nave' || shut.has(h)) continue;
    yield;
    const [at, [, deep]] = [houseFrame(h), houseHalf(h)];
    const [inside, out] = [at(0, deep - 0.5), at(0, deep + 2.2)];
    const best = mains.map((w) => {
      const pts = Array.from({ length: w.n }, (_, i) => ({ x: w.x[i]!, z: w.z[i]! }));
      return { w, pts, on: nearest(pts, out) };
    }).sort((a, b) => a.on.d - b.on.d)[0]!;
    const { w, pts, on } = best;
    const looks = ((on.at.x - out.x) * Math.sin(h.yaw) + (on.at.z - out.z) * Math.cos(h.yaw)) / (on.d || 1);
    if (on.d > T.out || (on.d > 1.5 && looks < 0.35) || off(out, face) < 9 || on.i > w.n - 26) continue;
    const join = Math.min(w.n - 12, on.i + 6 + Math.round(on.d / STEP));
    const own = solid.filter((c) => off(c, h) > 0.5 + Math.hypot(h.w, h.d)); // (its own walls and steps do not hold it back)
    const raw = spaced([inside, out, pts[join]!]);
    const way = laid(yield* eased([...raw, ...pts.slice(join + 1)], own, 4), own, true, sill);
    if (Array.from({ length: Math.round(raw.length) }, (_, i) => way.room[i]!).some((r, i) => i > 5 && r < 0.35)) continue;
    doors.push({ way, d: on.d });
  }
  doors.sort((a, b) => a.d - b.d);
  const graves = props.filter((p) => (p.kind === 'grave' || p.kind === 'cross') && off(p, church) < church.r + 4).map((p) => ({ x: p.x, y: p.y + p.h, z: p.z }));
  return { ways: [...mains, ...doors.slice(0, T.doors).map((d) => d.way)], door: { ...face, y: sill, yaw: church.yaw }, graves };
}

/** The same, at once. */
export function townOf(): Town | null {
  const job = layTown();
  for (;;) {
    const r = job.next();
    if (r.done) return r.value;
  }
}

/** Where one is that has gone `s` metres along a way, `aside` to its left, and which way it goes there. */
export function along(w: Way, s: number, aside: number, out: { x: number; y: number; z: number; yaw: number }): void {
  const at = Math.min(w.n - 1.001, Math.max(0, s / STEP));
  const i = Math.floor(at);
  const k = at - i;
  const a = Math.max(0, i - 2);
  const b = Math.min(w.n - 1, i + 3);
  const dx = w.x[b]! - w.x[a]!;
  const dz = w.z[b]! - w.z[a]!;
  const l = Math.hypot(dx, dz) || 1;
  const free = Math.min(1, Math.max(0, (w.room[i]! - 0.45) / 1.1)); // (they draw together where it is narrow)
  out.x = w.x[i]! + (w.x[i + 1]! - w.x[i]!) * k + (dz / l) * aside * free;
  out.z = w.z[i]! + (w.z[i + 1]! - w.z[i]!) * k - (dx / l) * aside * free;
  out.y = w.y[i]! + (w.y[i + 1]! - w.y[i]!) * k;
  out.yaw = Math.atan2(dx, dz);
}

export const fract = (v: number): number => v - Math.floor(v);
/** A chance of one of them, by its number: always the same. */
export const chance = (k: number, salt: number): number => fract(Math.sin(k * 127.1 + salt * 311.7) * 43758.5453);
export const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** When the `k`th of them comes to the church door, seconds; some go two and two. */
export const arrivesAt = (k: number): number => (k + (chance(Math.floor(k / 2), 1) < 0.3 && k % 2 ? -0.72 : 0) + 0.5 * (chance(k, 2) - 0.5)) * T.every;
/** What share of them goes at `phase` of the night: they are most when the windows go out. */
export function shareAt(phase: number): number {
  const { dusk, deep, dawn } = T.hours;
  return phase < 0.7 ? dusk + (deep - dusk) * smooth(0.06, 0.2, phase) : deep + (dawn - deep) * smooth(0.72, 0.92, phase);
}
/** Which way the `k`th of them comes, of `streets` and after them `doors`; -1: it does not come. */
export function wayOf(k: number, streets: number, doors: number, share: number): number {
  if (chance(Math.floor(k / 9), 3) < T.gaps || chance(k, 4) > share) return -1;
  if (doors > 0 && chance(k, 5) < T.fromDoors) return streets + Math.floor(chance(k, 6) * doors);
  return Math.floor(chance(Math.floor(k / 2), 7) * streets);
}
