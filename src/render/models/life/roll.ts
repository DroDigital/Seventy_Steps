/**
 * A standing foot rolled up onto its toes (docs/BOSS_MOTION.md). As the body goes on past it the leg behind runs out of length, and what
 * a living leg does then is let the heel come up while the toes stay where they are. It does so whichever way the body goes: to the side
 * it goes up over the ball of the foot as well, and only a little onto its edge (till 2026-12-28 it lay over on that by up to 60 degrees);
 * only where the body goes back from it does it stand on its heel. How far it has to roll for its ankle to come within the hip's reach is
 * solved outright. Pure numbers, no Three.js.
 */

import { ROLL } from '../../../data/motion/motionTuning';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { smooth } from './drift';
import type { Leg } from './rig';
import { product, solveBone, turnedBy, turnOf, writeLocal, type Stand } from './stand';

export interface Roll {
  by: number; // radians
  way: number; // which way, as the foot itself lies: nought straight over its toes, + toward its left, half a turn over its heel
}

const T = new Float32Array(4);

/**
 * Which way a foot rolls whose hip lies `round` from the way it points (+ to its left), and how far it may that way, radians: into `out`.
 * One as slender as a stick's end (`stick`) goes over any way there is.
 */
export function wayOf(round: number, stick: boolean, out: [way: number, most: number]): void {
  const off = Math.abs(round);
  const { share, turns, eases, toes, heel } = ROLL;
  if (stick) [out[0], out[1]] = [round, toes];
  else if (off < turns) [out[0], out[1]] = [share * round, toes * smooth((turns - off) / eases)];
  else [out[0], out[1]] = [Math.sign(round) * (Math.PI - share * (Math.PI - off)), heel * smooth((off - turns) / eases)];
}

/**
 * How far the foot has to roll the way (`ux`, `uz`), level. (`hx`, `hy`, `hz`): the hip, and (`ax`, `ay`, `az`): the ankle, both off what
 * it rolls over; `long`: how far the ankle may be from the hip; `most`: the furthest it rolls.
 */
export function rollFor(hx: number, hy: number, hz: number, ax: number, ay: number, az: number, ux: number, uz: number, long: number, most: number): number {
  const [hu, hs] = [hx * ux + hz * uz, hx * uz - hz * ux];
  const [au, as] = [ax * ux + az * uz, ax * uz - az * ux];
  const over = hu * hu + hy * hy + hs * hs + au * au + ay * ay + as * as - 2 * hs * as - long * long;
  const dot = hu * au + hy * ay;
  if (over <= 2 * dot) return 0; // it reaches as it is
  const cross = hu * ay - hy * au;
  const far = Math.hypot(dot, cross);
  const at = Math.atan2(cross, dot);
  const by = over / 2 >= far ? at : at - Math.acos(over / 2 / far);
  return Math.min(most, Math.max(0, by));
}

/** The vector `v` at `o` (off what the foot rolls over) and the turn `q` at `r`, rolled by `by` the way (`ux`, `uz`), level. */
export function rolled(by: number, ux: number, uz: number, v: Float32Array, o: number, q: Float32Array, r: number): void {
  turnOf(T, 0, uz * by, 0, -ux * by);
  const [x, y, z] = [v[o], v[o + 1], v[o + 2]];
  const [cx, cy, cz] = [T[1] * z - T[2] * y, T[2] * x - T[0] * z, T[0] * y - T[1] * x];
  v[o] = x + 2 * (T[3] * cx + T[1] * cz - T[2] * cy);
  v[o + 1] = y + 2 * (T[3] * cy + T[2] * cx - T[0] * cz);
  v[o + 2] = z + 2 * (T[3] * cz + T[0] * cy - T[1] * cx);
  product(q, r, T[0], T[1], T[2], T[3], q[r], q[r + 1], q[r + 2], q[r + 3]);
}

const V = new Float32Array(3);

/** The toes of a leg whose foot has been rolled and laid, kept flat on the ground; but over its side, or its heel, they go with it. (`fx`, `fz`): the way the foot points at rest. */
export function keepToes(model: CreatureModel, pose: Pose, stand: Stand, leg: Leg, roll: Roll, [fx, fz]: readonly [number, number]): void {
  const ahead = Math.cos(roll.way) * roll.by;
  if (!leg.toes.bones.length || ahead < 1e-4) return;
  const { q } = stand;
  turnedBy(q, leg.bones[leg.bones.length - 1] * 4, [fz, 0, -fx], V); // what lies across the foot: that stays level however high its heel is
  const long = Math.hypot(V[0], V[2]);
  if (long < 1e-5) return;
  turnOf(T, 0, (-V[0] / long) * ahead, 0, (-V[2] / long) * ahead);
  for (const b of leg.toes.bones) {
    product(q, b * 4, T[0], T[1], T[2], T[3], q[b * 4], q[b * 4 + 1], q[b * 4 + 2], q[b * 4 + 3]);
    writeLocal(model, pose, stand, b);
  }
  for (const b of leg.below) if (!leg.toes.bones.includes(b)) solveBone(model, pose, stand, b);
}
