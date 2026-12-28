/**
 * What a body does while it stands (docs/BOSS_MOTION.md): it breathes, deeper and quicker after exertion; it takes its weight from one leg
 * to the other, or wanders where it hangs; and nothing of it is ever quite at rest. Laid under every pose held in a clip as well, so a blow's long gather or a
 * speech is not a statue's. Pure numbers, no Three.js.
 */

import { UNREST } from '../../../data/motion/motionTuning';
import type { MotionBreath, MotionHover, MotionShift } from '../../../data/motion/motionTypes';
import { drift, near, smooth } from './drift';
import { add, type Posture } from './posture';
import type { Rig } from './rig';

const DEG = Math.PI / 180;

export interface Lungs {
  phase: number; // of the breath, 0 to 1
  effort: number; // 0 at rest, 1 spent
}
export const createLungs = (seed: number): Lungs => ({ phase: seed, effort: 0 });

const IN = 0.4; // of a breath is drawn, the rest let go

/** How full it is at `phase`, -1 to 1. */
const fullness = (phase: number): number => (phase < IN ? 2 * smooth(phase / IN) - 1 : 1 - 2 * smooth((phase - IN) / (1 - IN)));

/** Breathes on by `dt`: `labour`, how hard it works just now (0 to 1); `root`: the time its size takes. */
export function breathe(l: Lungs, spec: MotionBreath, labour: number, dt: number, root: number): void {
  l.effort += (labour - l.effort) * near(labour > l.effort ? 1.6 : 7 * root, dt);
  const winded = spec.winded ?? 1;
  l.phase = (l.phase + (dt * (1 + winded * l.effort)) / (spec.every * root)) % 1;
}

export function layBreath(p: Posture, rig: Rig, spec: MotionBreath, l: Lungs, amount: number): void {
  if (amount <= 0) return;
  const deep = (1 + 0.8 * (spec.winded ?? 1) * l.effort) * amount;
  const full = fullness(l.phase) * deep;
  const chest = -spec.chest * DEG * full; // (it rises back)
  add(p.hips, -0.12 * chest, 0, 0);
  add(p.chest, chest + (spec.belly ?? 0) * DEG * full * 0.5, 0, 0);
  add(p.head, 0.2 * chest, 0, 0);
  const lift = spec.shoulders * DEG * full;
  rig.arms.forEach((arm, k) => {
    add(p.shoulder, 0, 0, arm.side * lift, k);
    add(p.upper, -0.6 * chest, 0, -arm.side * lift * 0.75, k); // (the arms hang on, a little out from the ribs)
  });
}

export interface Weight {
  side: number; // the leg it stands on more, 1 its left
  from: number;
  at: number; // seconds since it began to go over
  next: number; // and how long it stays
  turns: number; // how many times it has gone over
}
export const createWeight = (seed: number): Weight => ({ side: seed < 0.5 ? 0.6 : -0.6, from: 0, at: 0, next: 2 + 3 * seed, turns: Math.floor(seed * 97) });

export function layShift(p: Posture, spec: MotionShift, w: Weight, dt: number, amount: number, height: number, root: number): void {
  w.at += dt;
  if (w.at >= w.next) {
    w.turns++;
    [w.from, w.at] = [w.side, 0];
    const how = 0.72 + 0.28 * drift(w.turns * 5.3, 2); // (never as far twice)
    w.side = w.from > 0 ? -how : how;
    w.next = (spec.every[0] + (spec.every[1] - spec.every[0]) * (0.5 + 0.5 * drift(w.turns * 3.7, 5))) * root;
  }
  const u = Math.min(1, w.at / (spec.over * root));
  const over = w.from + (w.side - w.from) * smooth(u);
  const crossing = Math.sin(Math.PI * u) * Math.abs(w.side - w.from) * 0.5; // it rises a little as it goes over
  p.move[0] += over * spec.far * height * amount;
  p.move[1] += (0.12 * crossing - 0.1 * Math.abs(over)) * spec.far * height * amount;
  add(p.hips, 0, -over * spec.turn * DEG * amount, over * spec.list * DEG * amount);
  add(p.chest, 0, 0.35 * over * spec.turn * DEG * amount, -0.5 * over * spec.list * DEG * amount);
  add(p.head, 0, 0, 0.15 * over * spec.list * DEG * amount);
}

const ROUND = 5.87; // seconds the slowest of a wanderer's waves takes to go round (drift.ts)

/** What hangs in the air wanders a little from where it is, and may hang higher than its clips have it: that it does as it strikes too (`hangs`: how much of it there is), or it would sink to every blow. `t`: its own clock, seconds. */
export function layHover(p: Posture, spec: MotionHover, t: number, amount: number, hangs: number, height: number, root: number): void {
  const at = (t * ROUND) / (spec.every * root);
  p.move[0] += spec.far * height * drift(at, 21) * amount;
  p.move[1] += (spec.up * drift(at * 1.21, 22) * amount + (spec.lift ?? 0) * hangs) * height;
  p.move[2] += spec.far * height * drift(at * 0.87, 23) * amount;
}

/** Nothing held quite still: the head, the chest and the hands wander by a degree or so. `t`: its own clock, seconds. */
export function layUnrest(p: Posture, rig: Rig, t: number, amount: number): void {
  if (amount <= 0) return;
  const a = amount * UNREST * DEG;
  add(p.chest, 0.45 * drift(t * 0.71, 1) * a, 0.7 * drift(t * 0.53, 2) * a, 0.35 * drift(t * 0.61, 3) * a);
  add(p.head, 1.1 * drift(t * 0.83, 4) * a, 1.5 * drift(t * 0.67, 5) * a, 0.8 * drift(t * 0.49, 6) * a);
  rig.arms.forEach((arm, k) => {
    add(p.upper, 0.9 * drift(t * 0.59, 7 + k * 5) * a, 0, arm.side * 0.6 * drift(t * 0.47, 8 + k * 5) * a, k);
    add(p.fore, 1.4 * drift(t * 0.73, 9 + k * 5) * a, 1.1 * drift(t * 0.57, 10 + k * 5) * a, 0, k);
    add(p.hand, 2.2 * drift(t * 0.91, 11 + k * 5) * a, 1.4 * drift(t * 0.69, 12 + k * 5) * a, 1.4 * drift(t * 0.79, 13 + k * 5) * a, k);
  });
}
