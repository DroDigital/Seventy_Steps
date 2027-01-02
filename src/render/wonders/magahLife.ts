/**
 * How the magah birds live (2027-01-01; data/wondersFaunaWing.ts MAGAH; docs/FAUNA_REALMS.md): a grove has a few of them and more boughs than that; one sings and when it has done another does; each
 * goes now and then to another bough, low and in swings, and goes at once when somebody is under it, to the one farthest from him. In a fight they are gone. And their tails (`Feather`): chains
 * that hang, trail and swing. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { Rng } from '../../core/rng';
import { MAGAH } from '../../data/wondersFaunaWing';

const M = MAGAH;
const TAU = Math.PI * 2;
const SPRINGS = 11 / 60;
export const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);

export interface Bough extends V3 {
  yaw: number; // the way one looks out from it
}

export interface Singer extends V3 {
  act: 'sit' | 'sing' | 'alert' | 'spring' | 'fly' | 'away';
  t: number;
  wait: number; // seconds to its next act
  stays: number; // seconds more on its bough
  bough: Bough;
  way: { from: V3; to: Bough; long: number; side: number; low: number; takes: number } | null;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  bank: number;
  ran: number; // how many of its colours have gone by
  size: number;
  seed: number;
  seen: number;
}

export interface Grove {
  at: V3;
  boughs: Bough[];
  birds: Singer[];
  /** Seconds to the next song, and who had the last. */
  next: number;
  last: Singer | null;
}

export function singer(bough: Bough, rng: Rng): Singer {
  return {
    act: 'sit', t: rng() * 10, wait: between(rng, M.sits), stays: between(rng, M.goes), bough, way: null, x: bough.x, y: bough.y, z: bough.z, yaw: bough.yaw + (rng() - 0.5), vx: 0, vy: 0, vz: 0, bank: 0,
    ran: rng() * 12, size: M.size * (1 + M.spread * (2 * rng() - 1)), seed: rng(), seen: 1,
  };
}

/** It leaves for `to`: low between the two, round to one side, over nothing lower than `low` metres (the ground there, and a little). */
export function leaves(b: Singer, to: Bough, low: number, side: number): void {
  const long = Math.hypot(to.x - b.x, to.y - b.y, to.z - b.z);
  b.way = { from: { x: b.x, y: b.y, z: b.z }, to, long, side, low, takes: Math.max(0.9, (long * 1.06) / M.speed) };
  [b.act, b.t] = ['spring', 0];
}

/** Where it is on its way, `s` of it (0..1) gone. */
export function wayAt(w: NonNullable<Singer['way']>, s: number, out: V3): V3 {
  const { from, to, long } = w;
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  const far = Math.hypot(dx, dz) || 1;
  const hump = 4 * s * (1 - s);
  const aside = w.side * long * hump + 0.3 * Math.sin((TAU * long * s) / (M.swing * 2)) * Math.min(1, hump * 1.5);
  const straight = from.y + (to.y - from.y) * s;
  const dips = Math.max(0, straight - w.low) * Math.min(1, long / 9) * Math.sin(Math.PI * Math.min(1, s * 1.05)) ** 0.8;
  out.x = from.x + dx * s + (dz / far) * aside;
  out.z = from.z + dz * s - (dx / far) * aside;
  out.y = Math.max(Math.min(w.low, straight), straight - dips) + M.swings * Math.sin((TAU * long * s) / M.swing) * Math.min(1, hump * 1.6);
  return out;
}

const turnTo = (b: Singer, yaw: number, most: number): void => void (b.yaw += clamp(wrap(yaw - b.yaw), -most, most));
const at: V3 = { x: 0, y: 0, z: 0 };

/** One step of its flight. */
function flies(b: Singer, dt: number): void {
  const w = b.way!;
  const u = clamp(b.t / w.takes, 0, 1);
  const s = u < 0.12 ? (u * u) / (0.24 * 0.86) : u > 0.84 ? 1 - ((1 - u) * (1 - u)) / (0.32 * 0.86) : (u - 0.06) / 0.86; // (off in a moment, and a little longer coming to rest)
  wayAt(w, s, at);
  if (dt > 0) [b.vx, b.vy, b.vz] = [(at.x - b.x) / dt, (at.y - b.y) / dt, (at.z - b.z) / dt];
  [b.x, b.y, b.z] = [at.x, at.y, at.z];
  const pace = Math.hypot(b.vx, b.vz);
  if (pace > 0.3) {
    const was = b.yaw;
    turnTo(b, Math.atan2(b.vx, b.vz), 11 * dt);
    const turning = dt > 0 ? wrap(b.yaw - was) / dt : 0;
    b.bank += (Math.atan2(-turning * pace, 9.8) - b.bank) * Math.min(1, dt * 7);
  }
  if (u >= 1) {
    b.bough = w.to;
    Object.assign(b, { act: 'alert', t: 0, wait: 0.8 + b.seed, way: null, x: w.to.x, y: w.to.y, z: w.to.z, vx: 0, vy: 0, vz: 0 });
  }
}

/** The boughs of its grove no other has or is on its way to. */
const free = (g: Grove, b: Singer): Bough[] => g.boughs.filter((p) => p !== b.bough && !g.birds.some((o) => o !== b && (o.bough === p || o.way?.to === p)));

/** A grove, one step on. `lowAt`: how low one may fly between two places; `me`: where the investigator stands; `quiet`: nobody fights near it, and it does not rain. */
export function live(g: Grove, dt: number, me: V3, peace: number, wet: number, rng: Rng, lowAt: (a: V3, b: V3) => number): void {
  g.next -= dt;
  if (g.next <= 0) {
    const ready = g.birds.filter((b) => b !== g.last && (b.act === 'sit' || b.act === 'alert'));
    const b = (ready.length ? ready : g.birds.filter((o) => o.act === 'sit'))[Math.floor(rng() * Math.max(1, ready.length))];
    g.next = b && wet < 0.3 && peace > 0.9 ? M.sings + between(rng, M.answers) : 2;
    if (b && wet < 0.3 && peace > 0.9) {
      [b.act, b.t, b.wait] = ['sing', 0, M.sings];
      b.stays = Math.max(b.stays, M.sings + 1.5);
      g.last = b;
    }
  }
  for (const b of g.birds) {
    b.t += dt;
    b.ran += dt * M.tail.idle + Math.hypot(b.vx, b.vy, b.vz) * dt * M.tail.runs;
    if (b.act === 'spring') {
      if (b.way) turnTo(b, Math.atan2(b.way.to.x - b.x, b.way.to.z - b.z), 12 * dt);
      if (b.t >= SPRINGS) [b.act, b.t] = [peace < 0.5 ? 'away' : 'fly', 0];
      continue;
    }
    if (b.act === 'fly') {
      flies(b, dt);
      continue;
    }
    if (b.act === 'away') { // (there is a fight: up, and out of sight, and back on its bough once it is over and nobody looks for it)
      b.seen = Math.max(0, b.seen - dt / 1.6);
      if (b.seen > 0) {
        [b.vx, b.vy, b.vz] = [Math.sin(b.yaw) * M.speed, 2.6, Math.cos(b.yaw) * M.speed];
        [b.x, b.y, b.z] = [b.x + b.vx * dt, b.y + b.vy * dt, b.z + b.vz * dt];
      } else if (peace > 0.98 && b.t > 9 + 8 * b.seed) Object.assign(b, { ...b.bough, yaw: b.bough.yaw, vx: 0, vy: 0, vz: 0, bank: 0, act: 'sit', t: 0, wait: between(rng, M.sits) });
      continue;
    }
    b.seen = Math.min(1, b.seen + dt / 1.5);
    b.bank *= Math.exp(-dt * 8);
    b.wait -= dt;
    b.stays -= dt;
    const off = Math.hypot(me.x - b.x, me.z - b.z);
    if (peace < 0.5) {
      b.yaw = Math.atan2(b.x - me.x, b.z - me.z);
      [b.act, b.t] = ['spring', 0];
      continue;
    }
    const shy = off < M.shy;
    if (shy || b.stays <= 0) {
      const ways = free(g, b);
      const to = shy ? ways.sort((p, q) => Math.hypot(q.x - me.x, q.z - me.z) - Math.hypot(p.x - me.x, p.z - me.z))[0] : ways[Math.floor(rng() * ways.length)];
      b.stays = between(rng, M.goes);
      if (to && (!shy || Math.hypot(to.x - me.x, to.z - me.z) > M.shy)) {
        leaves(b, to, lowAt(b, to), (rng() < 0.5 ? 1 : -1) * M.aside * (0.5 + 0.8 * rng()));
        continue;
      }
    }
    if (off < M.looks && b.act !== 'sing') {
      turnTo(b, Math.atan2(me.x - b.x, me.z - b.z) + (b.seed < 0.5 ? 0.9 : -0.9), 1.6 * dt); // (it looks at him with one eye)
      if (b.act === 'sit') [b.act, b.t] = ['alert', 0];
      b.wait = Math.max(b.wait, 1);
    } else if (b.act !== 'sing') turnTo(b, b.bough.yaw + Math.sin(b.t * 0.13 + b.seed * 20) * 0.5, 1.2 * dt);
    if (b.wait <= 0) [b.act, b.t, b.wait] = [b.act === 'sit' && rng() < 0.3 ? 'alert' : 'sit', 0, between(rng, M.sits)];
  }
}

// ---- its tail ----

/** One feather of a tail: where each of its joints is, and where it was. */
export interface Feather {
  now: Float32Array;
  was: Float32Array;
  live: boolean;
}

const N = M.tail.joints;
export const feather = (): Feather => ({ now: new Float32Array(N * 3), was: new Float32Array(N * 3), live: false });
const STEP = 1 / 90; // seconds: the chain is carried on in steps no longer than this

/**
 * It grows from `root` along `way` (of the unit), `long` metres: its first joint is there, the next few are held to the way, and the rest is the air's. `wind`: m/s it is blown at.
 */
export function trail(f: Feather, root: V3, way: V3, long: number, wind: V3, dt: number): void {
  const { now, was } = f;
  const link = long / (N - 1);
  const T = M.tail;
  const jumped = f.live && Math.hypot(root.x - now[0]!, root.y - now[1]!, root.z - now[2]!) > 1.5;
  if (!f.live || jumped) {
    for (let i = 0; i < N; i++) {
      const fall = ((i / (N - 1)) ** 2) * long * 0.5;
      [now[i * 3], now[i * 3 + 1], now[i * 3 + 2]] = [root.x + way.x * link * i, root.y + way.y * link * i - fall, root.z + way.z * link * i];
    }
    was.set(now);
    f.live = true;
  }
  const steps = Math.min(8, Math.max(1, Math.ceil(dt / STEP)));
  const h = dt / steps;
  if (h <= 0) return;
  const [ox, oy, oz] = [now[0]!, now[1]!, now[2]!];
  for (let k = 1; k <= steps; k++) {
    const u = k / steps;
    const keep = Math.exp(-T.air * h);
    for (let i = 1; i < N; i++) {
      const o = i * 3;
      const light = 0.6 + 0.8 * (i / (N - 1));
      const [vx, vy, vz] = [now[o]! - was[o]!, now[o + 1]! - was[o + 1]!, now[o + 2]! - was[o + 2]!];
      [was[o], was[o + 1], was[o + 2]] = [now[o]!, now[o + 1]!, now[o + 2]!];
      now[o] = now[o]! + vx * keep + wind.x * (1 - keep) * h * light;
      now[o + 1] = now[o + 1]! + vy * keep + wind.y * (1 - keep) * h * light - T.weight * h * h;
      now[o + 2] = now[o + 2]! + vz * keep + wind.z * (1 - keep) * h * light;
    }
    [now[0], now[1], now[2]] = [ox + (root.x - ox) * u, oy + (root.y - oy) * u, oz + (root.z - oz) * u];
    for (let i = 1; i <= 4; i++) { // its root is stiff
      const [o, pull] = [i * 3, Math.min(1, T.stiff * h * (1.4 - i * 0.3))];
      now[o] = now[o]! + (now[0]! + way.x * link * i - now[o]!) * pull;
      now[o + 1] = now[o + 1]! + (now[1]! + way.y * link * i - now[o + 1]!) * pull;
      now[o + 2] = now[o + 2]! + (now[2]! + way.z * link * i - now[o + 2]!) * pull;
    }
    for (let i = 1; i < N; i++) { // each joint keeps its length from the one before it
      const o = i * 3;
      const [dx, dy, dz] = [now[o]! - now[o - 3]!, now[o + 1]! - now[o - 2]!, now[o + 2]! - now[o - 1]!];
      const by = link / (Math.hypot(dx, dy, dz) || 1);
      [now[o], now[o + 1], now[o + 2]] = [now[o - 3]! + dx * by, now[o - 2]! + dy * by, now[o - 1]! + dz * by];
    }
  }
}
