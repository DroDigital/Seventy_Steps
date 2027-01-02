/**
 * How the butterflies live (2027-01-01; data/wondersFaunaWing.ts CLOAKS and WHITES; docs/FAUNA_REALMS.md). The mourning-cloaks do everything as one: they breathe with their wings, they look to the
 * well, they go up at a stroke and beat in step. The white ones sleep, each by itself; where somebody walks they go up about him, and come down behind him. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { Rng } from '../../core/rng';
import { CLOAKS, WHITES } from '../../data/wondersFaunaWing';
import type { Seat } from '../planting/seats';

const TAU = Math.PI * 2;
const SHUT = 1.44; // radians: its wings laid together over its back
const FLAT = 0.1;
export const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const ease = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);

export interface Flier extends V3 {
  act: 'rest' | 'up' | 'home' | 'gone';
  t: number;
  /** Seconds to what it does next by itself. */
  wait: number;
  seat: Seat;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  bank: number;
  /** How far its wings are raised now, and were a moment ago. */
  fore: number;
  hind: number;
  flex: number;
  seed: number;
  size: number;
  seen: number;
}

export interface Company {
  at: V3;
  fliers: Flier[];
  seats: Seat[];
  /** The bearing to the well, of the mourning-cloaks; and how far off it is, metres. */
  to: number;
  off: number;
  /** Seconds they are still to be up, all of them (the mourning-cloaks). */
  up: number;
}

/** How far the mourning-cloaks' wings are open at `time`: 0 shut, 1 flat. `off`: metres from the well. */
export function breathOf(time: number, off: number): number {
  const [opens, open, shuts, shut] = CLOAKS.breath;
  const round = opens + open + shuts + shut;
  const t = (((time - off * CLOAKS.wave) % round) + round) % round;
  if (t < opens) return ease(t / opens);
  if (t < opens + open) return 1;
  return 1 - ease((t - opens - open) / shuts);
}

export function flier(seat: Seat, yaw: number, size: number, rng: Rng): Flier {
  seat.taken = true;
  return { act: 'rest', t: 99, wait: 20 * rng(), seat, x: seat.x, y: seat.y, z: seat.z, vx: 0, vy: 0, vz: 0, yaw, pitch: 0.1 + 0.5 * rng(), bank: (rng() - 0.5) * 0.5, fore: SHUT, hind: SHUT, flex: 0, seed: rng(), size, seen: 0 };
}

/** A free seat, the best of some by `worth`; null if all it tried are taken. */
function seatFor(c: Company, rng: Rng, worth: (s: Seat) => number): Seat | null {
  let [best, most] = [null as Seat | null, -Infinity];
  for (let k = 0; k < 14; k++) {
    const s = c.seats[Math.floor(rng() * c.seats.length)]!;
    if (s.taken) continue;
    const w = worth(s);
    if (w > most) [best, most] = [s, w];
  }
  return most > -50 ? best : null;
}
function takes(f: Flier, s: Seat): void {
  f.seat.taken = false;
  s.taken = true;
  f.seat = s;
}

/** Its wings on the air: `beat`: strokes gone by; `sails`: 0..1, how far it lies on the air instead. */
function strokes(f: Flier, beat: number, sails: number): void {
  const a = beat * TAU;
  const was = f.fore;
  f.fore = (0.42 + 0.98 * Math.sin(a)) * (1 - sails) + 0.3 * sails;
  f.hind = (0.36 + 0.8 * Math.sin(a - 0.5)) * (1 - sails) + 0.22 * sails;
  f.flex = clamp((was - f.fore) * 1.3, -0.5, 0.5);
}

/** Where one is to go: one place, written over by each. */
const GOAL: V3 = { x: 0, y: 0, z: 0 };
function goal(x: number, y: number, z: number): V3 {
  [GOAL.x, GOAL.y, GOAL.z] = [x, y, z];
  return GOAL;
}

/** One step toward `to` at no more than `speed`; `loose`: how far it tumbles about its way. */
function steer(f: Flier, to: V3, speed: number, loose: number, beat: number, dt: number, time: number): number {
  const [dx, dy, dz] = [to.x - f.x, to.y - f.y, to.z - f.z];
  const d = Math.hypot(dx, dy, dz) || 1e-3;
  const v = Math.min(speed, d * 2.6);
  const w = time * 1.7 + f.seed * 90;
  const jitter = loose * (0.7 + 0.3 * Math.sin(w * 0.37));
  const wx = (dx / d) * v + jitter * (Math.sin(w * 1.9) + 0.6 * Math.sin(w * 4.3 + 1));
  const wy = (dy / d) * v + jitter * (0.9 * Math.sin(w * 2.7 + 2)) + loose * 0.9 * Math.cos(beat * TAU); // (each stroke throws it up, and it falls again)
  const wz = (dz / d) * v + jitter * (Math.cos(w * 1.6) + 0.6 * Math.sin(w * 3.9 + 4));
  const k = Math.min(1, dt * 7);
  const was = f.yaw;
  f.vx += (wx - f.vx) * k;
  f.vy += (wy - f.vy) * Math.min(1, dt * 12);
  f.vz += (wz - f.vz) * k;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  f.z += f.vz * dt;
  if (Math.hypot(f.vx, f.vz) > 0.12) f.yaw += clamp(wrap(Math.atan2(f.vx, f.vz) - f.yaw), -9 * dt, 9 * dt);
  f.bank += (clamp(-wrap(f.yaw - was) / Math.max(dt, 1e-3) * 0.12, -0.9, 0.9) - f.bank) * Math.min(1, dt * 8);
  f.pitch += (0.35 + clamp(f.vy * 0.2, -0.3, 0.5) - f.pitch) * Math.min(1, dt * 8);
  return d;
}

function settles(f: Flier): void {
  [f.act, f.t, f.flex] = ['rest', 0, 0];
  [f.x, f.y, f.z] = [f.seat.x, f.seat.y, f.seat.z];
  [f.vx, f.vy, f.vz] = [0, 0, 0];
}
/** Its wings as it sits: brought to `open` (0 shut, 1 flat) at the pace of something that folds itself up. */
function folds(f: Flier, open: number, dt: number, pace: number): void {
  const to = SHUT + (FLAT - SHUT) * open;
  const k = Math.min(1, dt * pace);
  f.fore += (to - f.fore) * k;
  f.hind += (to + 0.06 - f.hind) * k * 0.9;
  f.flex *= Math.exp(-dt * 9);
}
/** A fight is on: up and away, and back where it sat when it is long over. */
function flees(f: Flier, me: V3, peace: number, dt: number, time: number): boolean {
  if (peace < 0.5 && f.act !== 'gone') [f.act, f.t] = ['gone', -0.4 * f.seed];
  if (f.act !== 'gone') return false;
  if (f.t > 0 && f.seen > 0) {
    const a = Math.atan2(f.x - me.x, f.z - me.z);
    const beat = f.t * 9 + f.seed;
    strokes(f, beat, 0);
    steer(f, goal(f.x + Math.sin(a) * 4, f.y + 3, f.z + Math.cos(a) * 4), 2.8, 0.5, beat, dt, time);
    f.seen = Math.max(0, f.seen - dt / 1.8);
  } else if (f.seen <= 0 && peace > 0.98 && f.t > 8) {
    settles(f);
    f.wait = 5 + 20 * f.seed;
    f.fore = f.hind = SHUT;
  }
  return true;
}

/** The mourning-cloaks of one place, one step on. */
export function cloaks(c: Company, dt: number, time: number, me: V3, peace: number, wet: number, rng: Rng): void {
  const C = CLOAKS;
  const open = breathOf(time, c.off) * (1 - wet);
  const near = Math.hypot(c.at.x - me.x, c.at.z - me.z) < C.about + C.shy + 1;
  const startled = near && c.fliers.some((f) => f.act === 'rest' && f.seen > 0.3 && Math.hypot(f.x - me.x, f.z - me.z) < C.shy);
  if (startled && c.up <= 0) {
    c.up = between(rng, C.air);
    for (const f of c.fliers) if (f.act !== 'gone') [f.act, f.t, f.wait] = ['up', -C.spurts * f.seed * f.seed, 0];
  }
  if (c.up > 0) {
    const was = c.up;
    c.up -= dt * (Math.hypot(c.at.x - me.x, c.at.z - me.z) < C.about ? 0.35 : 1); // (they stay up the longer while he stands there)
    if (c.up <= 0 && was > 0) for (const f of c.fliers) if (f.act === 'up') {
      [f.act, f.t] = ['home', 0];
      const s = seatFor(c, rng, (q) => Math.min(6, Math.hypot(q.x - me.x, q.z - me.z)) + rng() * 2);
      if (s) takes(f, s);
    }
  }
  // all of them beat by one clock: some strokes, and then they lie on the air together
  const beat = time * C.beat;
  const sails = ease((Math.sin(time * 1.55) - 0.35) * 2.2);
  for (const f of c.fliers) {
    f.t += dt;
    if (flees(f, me, peace, dt, time)) continue;
    f.seen = Math.min(1, f.seen + dt / 2);
    if (f.act === 'rest' || (f.act === 'up' && f.t < 0)) {
      folds(f, open, dt, f.t < 2 ? 4 : 14);
      const look = c.to + (f.seed - 0.5) * 0.5;
      f.yaw += clamp(wrap(look - f.yaw), -1.3 * dt, 1.3 * dt);
      f.pitch += (0.12 + 0.34 * f.seed - f.pitch) * Math.min(1, dt * 4);
      f.bank += ((f.seed * 7 % 1 - 0.5) * 0.5 - f.bank) * Math.min(1, dt * 4);
      continue;
    }
    if (f.act === 'up') { // a slow wheel of them over the place, leaning to the well
      const a = time * 0.95 + f.seed * TAU;
      const r = C.wide * (0.55 + 0.6 * ((f.seed * 13) % 1));
      const high = C.high[0] + (C.high[1] - C.high[0]) * ((f.seed * 29) % 1) + 0.3 * Math.sin(time * 0.8 + f.seed * 9);
      strokes(f, beat, f.t < 0.9 ? 0 : sails);
      const lean = Math.min(1.8, f.t * 0.5);
      steer(f, goal(c.at.x + Math.sin(c.to) * lean + Math.cos(a) * r, c.at.y + high, c.at.z + Math.cos(c.to) * lean + Math.sin(a) * r), C.speed * (f.t < 0.6 ? 1.35 : 1), 0.22, beat, dt, time);
      continue;
    }
    const left = Math.hypot(f.seat.x - f.x, f.seat.y - f.y, f.seat.z - f.z);
    strokes(f, beat, left > 1.4 ? sails : 0);
    if (steer(f, f.seat, 1.3, 0.16 * Math.min(1, left), beat, dt, time) < 0.05 || f.t > 14) settles(f);
  }
}

/** The white ones of one place, one step on. `way`: which way he goes (radians); `pace`: how fast, m/s. */
export function whites(c: Company, dt: number, time: number, me: V3, way: number, pace: number, peace: number, wet: number, rng: Rng): void {
  const W = WHITES;
  const near = Math.hypot(c.at.x - me.x, c.at.z - me.z) < W.about + W.air[1];
  const [ahead, aside] = [Math.sin(way), Math.cos(way)];
  for (const f of c.fliers) {
    f.t += dt;
    f.wait -= dt;
    if (flees(f, me, peace, dt, time)) continue;
    f.seen = Math.min(1, f.seen + dt / 2);
    if (f.act === 'rest') {
      if (near && f.t > 0.8) {
        const d = Math.hypot(f.x - me.x, f.z - me.z);
        if (d < W.shy * (0.65 + 0.5 * f.seed) && pace > 0.3) {
          [f.act, f.t, f.wait] = ['up', -0.15 * rng(), between(rng, W.air)];
          for (const o of c.fliers) if (o.act === 'rest' && o !== f && Math.hypot(o.x - f.x, o.z - f.z) < W.wakes && rng() < 0.65) [o.act, o.t, o.wait] = ['up', -0.1 - 0.4 * rng(), between(rng, W.air)];
          continue;
        }
      }
      const stir = (time / (W.stirs[0] + (W.stirs[1] - W.stirs[0]) * f.seed) + f.seed * 7) % 1; // (it half opens in its sleep, and shuts again)
      folds(f, (W.slack * f.seed ** 3 + 0.5 * ease(stir * 14) * (1 - ease((stir - 0.1) * 9))) * (1 - wet), dt, 7);
      f.pitch += (0.25 + 0.35 * f.seed - f.pitch) * Math.min(1, dt * 4);
      f.bank += ((f.seed * 7 % 1 - 0.5) * 0.7 - f.bank) * Math.min(1, dt * 4);
      if (f.wait <= 0 && wet < 0.3) {
        f.wait = between(rng, W.flits);
        const s = rng() < 0.5 ? seatFor(c, rng, (q) => -Math.abs(Math.hypot(q.x - f.x, q.z - f.z) - 2)) : null;
        if (s) {
          takes(f, s);
          [f.act, f.t] = ['home', 0];
        }
      }
      continue;
    }
    const beat = time * W.beat * (0.85 + 0.3 * f.seed) + f.seed * 5;
    if (f.act === 'up') {
      if (f.t < 0) continue;
      const a = time * (1.5 + f.seed) * (f.seed < 0.5 ? 1 : -1) + f.seed * 40;
      const r = W.about1[0] + (W.about1[1] - W.about1[0]) * ((f.seed * 17) % 1);
      const high = W.high[0] + (W.high[1] - W.high[0]) * ((f.seed * 31) % 1);
      strokes(f, beat, 0);
      steer(f, goal(me.x + Math.cos(a) * r, me.y + high, me.z + Math.sin(a) * r), W.speed * (f.t < 0.5 ? 1.5 : 1), 0.5, beat, dt, time);
      if (f.t > f.wait) {
        // behind him, and never under his feet
        const s = seatFor(c, rng, (q) => {
          const [dx, dz] = [q.x - me.x, q.z - me.z];
          return (dx * dx + dz * dz < 5 ? -40 : 0) - (dx * ahead + dz * aside) - 0.25 * Math.hypot(q.x - f.x, q.z - f.z) + rng();
        });
        if (s) takes(f, s);
        [f.act, f.t] = ['home', 0];
      }
      continue;
    }
    const left = Math.hypot(f.seat.x - f.x, f.seat.y - f.y, f.seat.z - f.z);
    strokes(f, beat, 0);
    if (steer(f, goal(f.seat.x, f.seat.y + Math.min(0.5, left * 0.3), f.seat.z), 1.7, 0.42 * Math.min(1, left), beat, dt, time) < 0.05 || f.t > 16) {
      settles(f);
      f.wait = between(rng, W.flits);
    }
  }
}
