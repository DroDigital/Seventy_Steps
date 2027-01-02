/**
 * Its weight (docs/BOSS_MOTION.md). The simulation has a horror at its full pace between one step and the next, and stops it as short:
 * here its hips are left behind as it starts, over planted feet, and ride on past as it stops; it leans into what it gathers and back
 * from what it breaks; and as it turns its look leads, its shoulders go before its facing after that, and its hips come last. Pure
 * numbers, no Three.js.
 */

import type { MotionLean } from '../../../data/motion/motionTypes';
import { HEFT, SLIP } from '../../../data/motion/motionTuning';
import { near } from './drift';
import type { Pace } from './pace';
import { add, type Posture } from './posture';
import type { Rig } from './rig';

const DEG = Math.PI / 180;

export interface Heft {
  was: [left: number, ahead: number]; // how fast it went when last drawn, metres a second
  off: [left: number, ahead: number]; // where the hips are against where the simulation has them, metres
  v: [left: number, ahead: number];
  given: [left: number, ahead: number]; // what its speed has just gained, metres a second in a second...
  felt: [left: number, ahead: number]; // ...and that as the body answers it
  going: [left: number, ahead: number]; // the speed it leans into, metres a second: it comes over as it gathers way, not at once
  leans: [left: number, ahead: number]; // and how far it leans for both, radians: its trunk has a weight of its own to bring over
  turn: number; // how far the hips are behind the facing, radians...
  led: number; // ...and how far the chest is before it
}
export const createHeft = (): Heft => ({ was: [0, 0], off: [0, 0], v: [0, 0], given: [0, 0], felt: [0, 0], going: [0, 0], leans: [0, 0], turn: 0, led: 0 });

/** One picture on: `left` and `ahead`, how fast it goes now, metres a second in its own size, as it faces now; `run`: the pace it is at its quickest; `aside`: it goes aside from a blow, and is flung there ('springs': it gathers its speed as far behind as that takes), or drawn on a way of its own ('steps', slip.ts: nothing of that is felt here); `looks`: it has a head that it looks with, and that leads it round (one that has none is led by the top of it). */
export function stepHeft(h: Heft, pace: Pace, left: number, ahead: number, dt: number, height: number, root: number, lean: MotionLean | null, run: number, aside: 'springs' | 'steps' | null, looks: boolean): void {
  if (dt <= 0) return;
  const gain = aside === 'steps' ? [0, 0] : [left - h.was[0] + pace.yaw * ahead * dt, ahead - h.was[1] - pace.yaw * left * dt]; // (going round its quarry it is drawn in toward it all the while)
  h.was = [left, ahead];
  const w = HEFT.lag / root;
  const furthest = (aside === 'springs' ? SLIP.spring.behind : HEFT.most) * height;
  const flung = furthest * w * Math.E; // (what is flung off faster than this would come up short at the end of it)
  const over = HEFT.gather * root;
  for (const c of [0, 1] as const) {
    h.v[c] = Math.max(-flung, Math.min(flung, h.v[c] - gain[c] * HEFT.share));
    const e = Math.exp(-w * dt);
    const k = (h.v[c] + w * h.off[c]) * dt;
    [h.off[c], h.v[c]] = [(h.off[c] + k) * e, (h.v[c] - w * k) * e];
    if (Math.abs(h.off[c]) > furthest) [h.off[c], h.v[c]] = [Math.sign(h.off[c]) * furthest, 0];
    h.given[c] = h.given[c] * Math.exp(-dt / over) + gain[c] / over;
    h.felt[c] += (h.given[c] - h.felt[c]) * near(over * 0.45, dt);
    h.going[c] += ((c === 0 ? left : ahead) - h.going[c]) * near(HEFT.leans * root, dt);
  }
  if (lean) {
    const way = lean.pace * DEG / Math.max(0.1, run);
    const [aside, on] = [h.felt[0] * lean.start * DEG + h.going[0] * way, h.felt[1] * lean.start * DEG + h.going[1] * way];
    const far = Math.hypot(aside, on) / (lean.most * DEG);
    const kept = far > 1e-4 ? Math.tanh(far) / far : 1; // (it comes to the furthest it leans little by little, and never past it)
    const come = near(HEFT.comes * root, dt);
    h.leans[0] += (aside * kept - h.leans[0]) * come;
    h.leans[1] += (on * kept - h.leans[1]) * come;
  }
  const behind = Math.min(HEFT.turned, Math.max(-HEFT.turned, -pace.yaw * HEFT.turn * root));
  h.turn += (behind - h.turn) * near(0.07 * root, dt);
  const most = looks ? HEFT.led[0] : HEFT.led[1];
  h.led += (most * Math.tanh((pace.yaw * HEFT.leads * root) / most) - h.led) * near(HEFT.winds * root, dt);
}

/** `legs`: how long they are (0: it has none to lean from); `leans`: how much of the lean there is; `height`: its own, metres; `on`: what it goes on. In the air it banks with all of it; what is in a place, and comes round by its hands, does not. */
export function layHeft(p: Posture, rig: Rig, h: Heft, amount: number, legs: number, leans: number, height: number, on: 'feet' | 'air' | 'place'): void {
  p.move[0] += h.off[0] * amount;
  p.move[2] += h.off[1] * amount;
  add(p.hips, 0, h.turn * amount, 0);
  add(p.chest, 0, h.led * amount, 0);
  const round = (h.led * amount) / HEFT.led[1];
  const banks = on === 'place' ? 0 : HEFT.banks[on === 'air' ? 1 : 0] * round;
  add(p.hips, 0, 0, -(on === 'air' ? 1 : 0.4) * banks); // (over to the side it turns to: on its feet from the waist, and in the air all of it)
  add(p.chest, 0, 0, -banks);
  add(p.head, 0, 0, -0.3 * banks);
  if (legs) p.move[1] -= HEFT.dips * height * Math.abs(round); // (and its knees give, or it could not step round)
  const [left, ahead] = [h.leans[0] * amount * leans, h.leans[1] * amount * leans];
  const hips = rig.trunk.length || rig.hung ? 0.55 : 1;
  add(p.hips, ahead * hips, 0, -left * hips);
  add(p.chest, ahead, 0, -left);
  add(p.head, 0.35 * ahead, 0, -0.35 * left);
  p.move[0] += left * legs * 0.35; // (it leans from its feet, not its waist)
  p.move[2] += ahead * legs * 0.35;
}
