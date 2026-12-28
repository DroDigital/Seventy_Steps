/**
 * What the wind bears (docs/BOSS_MOTION.md; 2026-12-28). The flying polyps have "the power of aërial motion, despite the absence of wings or
 * any other visible means of levitation", and stood on the floor at all times and slid over it. So one is up in the air as it goes and as it
 * comes round: quickly up, before it is out from over its toes, since the simulation has it at its full pace between one step and the next;
 * and slowly down, only once it has truly stopped, past where it will stand and back, as a weight comes down on what gives. It circles, backs
 * off and comes on many times a minute, and is not to bob at each of them. What it stands on is another matter (toes.ts). One that never comes
 * down to the ground sinks as it stops and hangs low. Pure numbers, no Three.js.
 */

import { BORNE } from '../../../data/motion/airTuning';
import type { MotionBorne } from '../../../data/motion/motionTypes';
import { near } from './drift';

const DEG = Math.PI / 180;

export interface Borne {
  up: boolean; // it is in the air, or on its way there
  high: number; // how far the wind has it off where its clips have it, metres (less than nought: it has come down on its toes, and they give)
  v: number; // and how fast that changes
  goes: number; // how fast it goes, evened: metres a second in the model's size...
  spins: number; // ...and turns, radians a second, to its left
  stood: number; // seconds since it last did either
}

export const createBorne = (): Borne => ({ up: false, high: 0, v: 0, goes: 0, spins: 0, stood: 9 });

/** What it is about, as far as its going up and coming down is concerned. */
export interface Bearing {
  goes: number; // metres a second, in the model's size
  turns: number; // radians a second, to its left
  drawn: boolean; // its toes are drawn out further than they reach (toes.ts): it cannot stay down
  blow: boolean; // it is about a move of its own
  soon: number; // seconds until it strikes (Infinity: it is about to strike at nothing)
  strike: number; // how near that is: 0 to 1
  lands: boolean; // that is to strike the ground, or has: its wind has let go of it
}

const S: [number, number] = [0, 0];

/** One step of a weight on a spring that may swing past, into `out`: where `x`, that goes at `v`, is after `dt` on its way to `to`, and how fast it goes then. `w`: how quickly it goes to and fro, radians a second; `z`: how soon it is still (1: it never swings past). */
export function sprung(out: [number, number], x: number, v: number, to: number, w: number, z: number, dt: number): void {
  const [a, off] = [z * w, x - to];
  const wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
  const b = (v + a * off) / wd;
  const [e, c, s] = [Math.exp(-a * dt), Math.cos(wd * dt), Math.sin(wd * dt)];
  out[0] = to + e * (off * c + b * s);
  out[1] = e * ((wd * b - a * off) * c - (wd * off + a * b) * s);
}

/** Nothing of it is left: it was put somewhere else, and is there as it stands. */
export function setDown(b: Borne, spec: MotionBorne, height: number): void {
  Object.assign(b, createBorne());
  b.high = (spec.low ?? 0) * height;
}

export function stepBorne(b: Borne, spec: MotionBorne, on: Bearing, dt: number, height: number, root: number): void {
  if (dt <= 0) return;
  const hears = near(BORNE.hears, dt);
  b.goes += (on.goes - b.goes) * hears;
  b.spins += (on.turns - b.spins) * near(BORNE.feels * root, dt);
  const most = Math.max(b.goes / (BORNE.goes * root), (Math.abs(b.spins) * root) / (BORNE.turns * DEG));
  if (on.lands) b.up = false;
  else if (most > (b.up ? BORNE.ends : 1) || on.drawn) {
    b.stood = 0;
    b.up = true;
  } else {
    b.stood += dt;
    const waits = (on.blow ? BORNE.blow : BORNE.stands) * root;
    if (b.up && b.stood > waits && on.soon > BORNE.lands * root) b.up = false;
  }
  const sinks = Math.max(on.strike, 1 - on.soon / (BORNE.sinks * root), 0);
  const to = (b.up ? spec.high * (1 - (1 - BORNE.strikes) * sinks) : spec.low ?? 0) * height;
  const [w, z] = b.up ? [BORNE.up, BORNE.upDamp] : on.lands ? [BORNE.drop, 0.99] : [BORNE.down, BORNE.downDamp];
  sprung(S, b.high, b.v, to, w / root, z, dt);
  [b.high, b.v] = S;
}
