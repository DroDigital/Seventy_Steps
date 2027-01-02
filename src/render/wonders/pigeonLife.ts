/**
 * How the pigeons of Providence live (2027-01-01; data/wondersFaunaWing.ts PIGEONS; docs/FAUNA_REALMS.md): a row of them on a roof, each with its own seat in it, that look, preen, walk along
 * to another seat and bow to one another; and a flock in the air, of which each keeps its own place beside the others while all of it turns at once, so that all of it is dark and then all of it
 * is light. One goes up and the rest after it; they wheel over the roof, go to another, and each comes down to its own seat. A flock whose way goes over the black church is pushed apart before its steeple
 * and closes again behind it. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { Rng } from '../../core/rng';
import { LIFE_MODELS } from '../../data/lifeModels';
import { PIGEONS } from '../../data/wondersFaunaWing';

const P = PIGEONS;
const S = P.shunned;
const TAU = Math.PI * 2;
const COATS = Object.entries(LIFE_MODELS.pigeon!.plumages!);
const WEARERS = COATS.reduce((sum, [, of]) => sum + of, 0);
const SPRINGS = 11 / 60; // seconds from its first stir to its being off (its own clip's: tools/fauna/pigeon.py)
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const ease = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
export const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();

export interface Seat extends V3 {
  yaw: number; // the way it looks out from there
}

export interface Roost {
  /** Along the row, in order. */
  seats: readonly Seat[];
  birds: Bird[];
  at: V3;
  /** Seconds to the next bow on it. */
  bows: number;
}

export type Act = 'sit' | 'alert' | 'walk' | 'bow' | 'spring' | 'fly' | 'land';

export interface Bird extends V3 {
  act: Act;
  t: number; // seconds in it
  wait: number; // seconds to its next
  yaw: number;
  seat: Seat | null;
  to: Seat | null; // along the row, or where it comes down
  vx: number;
  vy: number;
  vz: number;
  bank: number; // how far it leans into its turn, radians
  late: number; // seconds after the first it goes, and comes down
  off: V3; // its place beside the middle of the flock
  side: 1 | -1; // of the steeple
  from: { at: V3; v: V3; takes: number } | null; // its way down: where and how it was going as it began
  coat: string;
  size: number;
  seed: number;
  seen: number; // 0..1: how far it has come out of the distance
}

/** One on its seat, its coat by its number. */
export function bird(seat: Seat | null, at: V3, rng: Rng): Bird {
  const seed = rng();
  let n = rng() * WEARERS;
  const coat = COATS.find(([, of]) => (n -= of) < 0)?.[0] ?? 'base';
  return {
    act: 'sit', t: rng() * 15, wait: between(rng, P.shuffles), x: at.x, y: at.y, z: at.z, yaw: seat?.yaw ?? 0, seat, to: null, vx: 0, vy: 0, vz: 0, bank: 0, late: 0, off: { x: 0, y: 0, z: 0 },
    side: rng() < 0.5 ? 1 : -1, from: null, coat, size: P.size * (1 + P.spread * (2 * rng() - 1)), seed, seen: 1,
  };
}

// ---- on the roof ----

const turnTo = (b: Bird, yaw: number, most: number): number => {
  const off = wrap(yaw - b.yaw);
  b.yaw += clamp(off, -most, most);
  return Math.abs(off);
};

/** The seats of `r` nobody sits on or is on his way to. */
export const freeSeats = (r: Roost, coming: readonly Bird[] = []): Seat[] => r.seats.filter((s) => ![...r.birds, ...coming].some((b) => b.seat === s || b.to === s));

/** Where it could walk to along the row, with no other in its way: the next seats to either side of it that are free. */
function along(r: Roost, b: Bird, rng: Rng): Seat | null {
  const i = b.seat ? r.seats.indexOf(b.seat) : -1;
  if (i < 0) return null;
  const taken = (s: Seat): boolean => r.birds.some((o) => o !== b && (o.seat === s || o.to === s));
  const step = rng() < 0.5 ? 1 : -1;
  let found: Seat | null = null;
  for (let k = i + step; k >= 0 && k < r.seats.length && Math.abs(k - i) <= 4; k += step) {
    const s = r.seats[k]!;
    const before = r.seats[k - step]!;
    if (taken(s) || Math.hypot(s.x - before.x, s.z - before.z) > 0.5 || Math.abs(s.y - before.y) > 0.06) break;
    found = s;
  }
  return found;
}

/** One of them, one step on, where it sits. */
export function rest(r: Roost, b: Bird, dt: number, rng: Rng): void {
  b.t += dt;
  b.wait -= dt;
  b.bank *= Math.exp(-dt * 6);
  if (b.act === 'walk' && b.to) {
    const [dx, dz] = [b.to.x - b.x, b.to.z - b.z];
    const d = Math.hypot(dx, dz);
    const square = turnTo(b, Math.atan2(dx, dz), 7 * dt) < 0.5;
    const step = Math.min(d, square ? P.pace * dt : 0);
    if (d > 1e-4) {
      b.x += (dx / d) * step;
      b.z += (dz / d) * step;
      b.y += (b.to.y - b.y) * Math.min(1, step / d);
    }
    if (d - step < 0.01) [b.seat, b.to, b.act, b.t, b.wait] = [b.to, null, 'sit', rng() * 15, between(rng, P.shuffles)];
    return;
  }
  if (b.act === 'bow') {
    b.yaw += (b.seed < 0.5 ? 1 : -1) * P.turns * dt;
    if (b.wait <= 0) [b.act, b.t, b.wait] = ['alert', 0, 2 + 3 * rng()];
    return;
  }
  if (b.seat) turnTo(b, b.seat.yaw, 3.5 * dt);
  if (b.wait > 0) return;
  const to = b.act === 'alert' || rng() < 0.35 ? null : along(r, b, rng);
  if (to) [b.act, b.to, b.t] = ['walk', to, 0];
  else [b.act, b.t, b.wait] = [b.act === 'sit' && rng() < 0.4 ? 'alert' : 'sit', rng() * 15, between(rng, P.shuffles) * 0.6];
}

/** A whole roof, one step on: and now and then one of them bows, to the one beside it. */
export function restAll(r: Roost, dt: number, rng: Rng): void {
  for (const b of r.birds) rest(r, b, dt, rng);
  r.bows -= dt;
  if (r.bows > 0) return;
  r.bows = between(rng, P.bows);
  const still = r.birds.filter((b) => b.act === 'sit' || b.act === 'alert');
  const he = still[Math.floor(rng() * still.length)];
  if (!he || still.length < 2) return;
  const she = still.reduce((a, b) => (b === he ? a : a === he || Math.hypot(b.x - he.x, b.z - he.z) < Math.hypot(a.x - he.x, a.z - he.z) ? b : a), he);
  [he.act, he.t, he.wait] = ['bow', 0, between(rng, P.bowing)];
  he.yaw = Math.atan2(she.x - he.x, she.z - he.z);
  if (she.act === 'sit') [she.act, she.t, she.wait] = ['alert', 0, he.wait * 0.7];
}

// ---- in the air ----

export interface Flock {
  birds: Bird[];
  /** The point they all go by, and how it goes. */
  lead: V3 & { yaw: number; vy: number; turning: number };
  ways: V3[]; // where it goes, one after another
  /** The roof they come down on (none: they go out of sight). */
  roost: Roost | null;
  /** The steeple they part at, on the way that goes over it. */
  church: (V3 & { dx: number; dz: number }) | null;
  t: number;
  middle: V3; // where the most of them are
  over: boolean; // they are all down, or out of sight
}

/** Places for `n` beside one another: none on the next, the thickest at the middle, all nearly of a height. */
function place(birds: readonly Bird[], rng: Rng): void {
  const turn = rng() * TAU;
  birds.forEach((b, i) => {
    const r = P.cloud * Math.sqrt(i + 0.5) * (0.85 + 0.3 * rng());
    const a = turn + i * 2.399963 + 0.35 * (rng() - 0.5);
    b.off = { x: Math.cos(a) * r, y: (rng() - 0.5) * 2.4, z: Math.sin(a) * r };
  });
}

/** They go up from `r`, all or `n` of them: wheel over it, and make for `to`. `nearest`: where whatever frightened them is, and they go from there first. */
export function goUp(r: Roost, to: Roost | null, n: number, rng: Rng, fright: V3 | null = null): Flock {
  const going = [...r.birds].sort(() => rng() - 0.5).slice(0, n);
  const first = fright ? going.reduce((a, b) => (Math.hypot(b.x - fright.x, b.z - fright.z) < Math.hypot(a.x - fright.x, a.z - fright.z) ? b : a)) : going[0]!;
  r.birds = r.birds.filter((b) => !going.includes(b));
  const out = first.seat?.yaw ?? rng() * TAU;
  for (const b of going) {
    b.late = b === first ? 0 : (fright ? 0.05 : 0.15) + Math.hypot(b.x - first.x, b.z - first.z) * (fright ? 0.05 : 0.13) + rng() * (fright ? 0.25 : 0.6);
    [b.to, b.t] = [null, 0];
  }
  place(going, rng);
  const round = between(rng, P.round);
  const high = r.at.y + between(rng, P.over);
  const way = rng() < 0.5 ? 1 : -1;
  const begins = out + way * 0.5;
  const turns = 3 + Math.floor(rng() * 5);
  const ways: V3[] = [];
  for (let k = 0; k < turns; k++) {
    const a = begins + way * (k * TAU) / 5;
    ways.push({ x: r.at.x + Math.sin(a) * round, y: high + 2 * Math.sin(k * 1.9), z: r.at.z + Math.cos(a) * round });
  }
  const end = to ?? r;
  ways.push({ x: end.at.x, y: end.at.y + 4.5, z: end.at.z });
  return { birds: going, lead: { ...r.at, y: r.at.y + 1.5, yaw: out, vy: 0, turning: 0 }, ways, roost: end, church: null, t: 0, middle: { ...r.at }, over: false };
}

/** A flock that comes out of the distance, over the church at `church`, the way `yaw`, and goes into it again. */
export function crossing(church: V3, floor: number, yaw: number, n: number, rng: Rng, make: () => Bird): Flock {
  const birds = Array.from({ length: n }, make);
  const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
  const y = floor + between(rng, S.over);
  place(birds, rng);
  const from = { x: church.x - dx * S.from, y: y + 3, z: church.z - dz * S.from };
  for (const b of birds) {
    Object.assign(b, { act: 'fly', t: rng() * 4, late: 0, seat: null, yaw, vx: dx * P.speed, vy: 0, vz: dz * P.speed, x: from.x + b.off.x, y: from.y + b.off.y, z: from.z + b.off.z, seen: 0 });
    b.side = b.off.x * dz - b.off.z * dx >= 0 ? 1 : -1; // (each goes by on the side it is on)
  }
  return {
    birds, lead: { ...from, yaw, vy: 0, turning: 0 }, ways: [{ x: church.x - dx * 20, y, z: church.z - dz * 20 }, { x: church.x + dx * 20, y, z: church.z + dz * 20 }, { x: church.x + dx * S.from, y: y + 5, z: church.z + dz * S.from }],
    roost: null, church: { ...church, dx, dz }, t: 0, middle: { ...from }, over: false,
  };
}

/** Where the one with its place at `off` should be now: pushed to its own side before the steeple, by as much as leaves the steeple its room. */
export function berth(f: Flock, b: Bird, out: V3): V3 {
  [out.x, out.y, out.z] = [f.lead.x + b.off.x, f.lead.y + b.off.y, f.lead.z + b.off.z];
  const c = f.church;
  if (!c) return out;
  const along_ = (out.x - c.x) * c.dx + (out.z - c.z) * c.dz;
  const aside = (out.x - c.x) * c.dz - (out.z - c.z) * c.dx;
  const near = Math.abs(along_) < S.long ? Math.cos((Math.PI / 2) * (along_ / S.long)) ** 2 : 0;
  const pushed = b.side * Math.hypot(Math.max(0, aside * b.side), S.parts * near) - aside;
  out.x += c.dz * pushed;
  out.z -= c.dx * pushed;
  return out;
}

const want: V3 = { x: 0, y: 0, z: 0 };

/** The point they go by, one step on. */
function leads(f: Flock, dt: number): void {
  const l = f.lead;
  const to = f.ways[0];
  if (to) {
    const d = Math.hypot(to.x - l.x, to.z - l.z);
    const turn = clamp(wrap(Math.atan2(to.x - l.x, to.z - l.z) - l.yaw) * 2.2, -P.wheel, P.wheel);
    l.turning += (turn - l.turning) * Math.min(1, dt * 2.5);
    l.vy += (clamp((to.y - l.y) * 0.9, -3.5, 4.2) - l.vy) * Math.min(1, dt * 1.6);
    if (d < 7 || (d < 20 && Math.abs(wrap(Math.atan2(to.x - l.x, to.z - l.z) - l.yaw)) > 1.5)) f.ways.shift(); // (reached, or by now beside them)
  } else l.turning *= Math.exp(-dt * 2);
  l.yaw = wrap(l.yaw + l.turning * dt);
  const pace = P.speed * ease(0, 1.6, f.t + (f.church ? 2 : 0));
  l.x += Math.sin(l.yaw) * pace * dt;
  l.y += l.vy * dt;
  l.z += Math.cos(l.yaw) * pace * dt;
}

/** How it goes through the air: its way, its turning and the lean that goes with it. */
function carried(b: Bird, dt: number): void {
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  const pace = Math.hypot(b.vx, b.vz);
  if (pace > 0.4) {
    const was = b.yaw;
    turnTo(b, Math.atan2(b.vx, b.vz), 9 * dt);
    const turning = dt > 0 ? wrap(b.yaw - was) / dt : 0;
    b.bank += (Math.atan2(-turning * pace, 9.8) - b.bank) * Math.min(1, dt * 5);
  }
}

/** Its way down to its seat: out of how it was going, in a bow that comes in low and ends upward, and slowly. */
function comesDown(b: Bird, dt: number): void {
  const { at, v, takes } = b.from!;
  const to = b.to!;
  const u = clamp((b.t - b.late) / takes, 0, 1);
  const s = 1 - (1 - u) ** 1.7; // (slower and slower)
  const k = takes / (3 * 1.7); // (so that it goes on as fast as it came)
  const [dx, dz] = [to.x - at.x, to.z - at.z];
  const far = Math.hypot(dx, dz) || 1;
  const p1 = { x: at.x + v.x * k, y: at.y + v.y * k, z: at.z + v.z * k };
  const p2 = { x: to.x - (dx / far) * 1.6, y: to.y - 0.1, z: to.z - (dz / far) * 1.6 };
  const at_ = (a: number, c1: number, c2: number, e: number): number => a * (1 - s) ** 3 + 3 * c1 * s * (1 - s) ** 2 + 3 * c2 * s * s * (1 - s) + e * s ** 3;
  const now = { x: at_(at.x, p1.x, p2.x, to.x), y: at_(at.y, p1.y, p2.y, to.y), z: at_(at.z, p1.z, p2.z, to.z) };
  if (dt > 0) [b.vx, b.vy, b.vz] = [(now.x - b.x) / dt, (now.y - b.y) / dt, (now.z - b.z) / dt];
  carried(b, dt);
  if (u >= 1) Object.assign(b, { act: 'alert', t: 0, wait: 1 + 4 * b.seed, x: to.x, y: to.y, z: to.z, seat: to, to: null, from: null, vx: 0, vy: 0, vz: 0 });
}

/** The flock, one step on. Those that have come down are handed over to their roof. */
export function fly(f: Flock, dt: number, rng: Rng): void {
  f.t += dt;
  leads(f, dt);
  const r = f.roost;
  if (r && f.ways.length <= 1 && Math.hypot(r.at.x - f.lead.x, r.at.z - f.lead.z) < P.lands) {
    const free = freeSeats(r, f.birds);
    for (const b of f.birds) { // they break up: each has its own seat, and the nearest go down first
      if (b.act !== 'fly' || b.to) continue;
      const k = Math.floor(rng() * free.length);
      b.to = free.splice(k, 1)[0] ?? null;
      if (b.to) [b.act, b.t, b.late] = ['land', 0, rng() * 1.3];
    }
  }
  let [mx, my, mz, n] = [0, 0, 0, 0];
  for (const b of f.birds) {
    b.t += dt;
    if (b.act === 'land' && b.t >= b.late) {
      b.from ??= { at: { x: b.x, y: b.y, z: b.z }, v: { x: b.vx, y: b.vy, z: b.vz }, takes: clamp(Math.hypot(b.to!.x - b.x, b.to!.y - b.y, b.to!.z - b.z) / 6.5, 1.1, 6) };
      comesDown(b, dt);
    } else if (b.act === 'fly' || b.act === 'land') {
      berth(f, b, want);
      const [s, c] = [Math.sin(f.lead.yaw), Math.cos(f.lead.yaw)];
      const own = 0.5 * Math.sin(f.t * (0.7 + b.seed) + b.seed * 40);
      const ask = { x: s * P.speed + (want.x - b.x) * 1.5 + own, y: f.lead.vy + (want.y - b.y) * 1.2 + 0.4 * Math.sin(f.t * (1.1 + b.seed) + b.seed * 90), z: c * P.speed + (want.z - b.z) * 1.5 - own };
      const most = P.speed * 1.7 / Math.max(P.speed * 1.7, Math.hypot(ask.x, ask.z));
      const keeps = Math.min(1, dt * 2.6);
      b.vx += (ask.x * most - b.vx) * keeps;
      b.vy += (clamp(ask.y, -5, 5) - b.vy) * keeps;
      b.vz += (ask.z * most - b.vz) * keeps;
      carried(b, dt);
    } else if (b.t >= b.late) { // it crouches, and is off
      if (b.act !== 'spring') [b.act, b.seat] = ['spring', b.seat];
      if (b.t >= b.late + SPRINGS) {
        const way = b.yaw + (rng() - 0.5) * 0.8;
        [b.act, b.t, b.vx, b.vy, b.vz, b.seat] = ['fly', 0, Math.sin(way) * 3, 2.6 + rng(), Math.cos(way) * 3, null];
      }
    }
    [mx, my, mz, n] = [mx + b.x, my + b.y, mz + b.z, n + 1];
  }
  if (n) [f.middle.x, f.middle.y, f.middle.z] = [mx / n, my / n, mz / n];
  if (r) {
    const down = f.birds.filter((b) => b.act === 'alert');
    r.birds.push(...down);
    f.birds = f.birds.filter((b) => b.act !== 'alert');
    f.over = !f.birds.length || f.t > 90; // (one that found no seat goes its way)
  } else f.over = !f.ways.length;
}
