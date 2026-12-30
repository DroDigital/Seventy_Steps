/**
 * A standing foot rolled up onto its toes (docs/BOSS_MOTION.md). As the body goes on past it the leg behind runs out of length, and what
 * a living leg does then is let the heel come up while the toes stay where they are. How far it has to roll for its ankle to come within
 * the hip's reach is solved outright. Pure numbers, no Three.js.
 */

import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import type { Leg } from './rig';
import { product, solveBone, turnOf, writeLocal, type Stand } from './stand';

export interface Roll {
  by: number; // radians
  x: number; // the axis it rolls about, level
  z: number;
}

const T = new Float32Array(4);
const EDGE = 0.6; // how far toward its side a foot may be rolled, against straight over its toes: 1 would be as far

/**
 * How far the foot rolls, into `out`. (`hx`, `hy`, `hz`): the hip, and (`ax`, `ay`, `az`): the ankle, both off what it rolls over;
 * `long`: how far the ankle may be from the hip; `most`: the furthest it rolls.
 */
export function rollFor(hx: number, hy: number, hz: number, ax: number, ay: number, az: number, long: number, most: number, out: Roll): void {
  out.by = 0;
  const hu = Math.hypot(hx, hz);
  if (hu < 1e-5) return;
  const [dx, dz] = [hx / hu, hz / hu];
  [out.x, out.z] = [dz, -dx];
  const [au, as] = [ax * dx + az * dz, ax * dz - az * dx];
  const over = hu * hu + hy * hy + au * au + ay * ay + as * as - long * long;
  const dot = hu * au + hy * ay;
  if (over <= 2 * dot) return; // it reaches as it is
  const foot = Math.hypot(ax, az);
  const may = foot < 1e-4 ? 1 : Math.min(1, Math.max(0, EDGE - au / foot)); // (with the hip still behind it the heel has the ground under it)
  if (may <= 0) return;
  const cross = hu * ay - hy * au;
  const far = Math.hypot(dot, cross);
  const at = Math.atan2(cross, dot);
  const by = over / 2 >= far ? at : at - Math.acos(over / 2 / far);
  out.by = Math.min(most * may, Math.max(0, by));
}

/** The vector `v` at `o` (off what the foot rolls over) and the turn `q` at `r`, rolled. */
export function rolled(roll: Roll, v: Float32Array, o: number, q: Float32Array, r: number): void {
  turnOf(T, 0, roll.x * roll.by, 0, roll.z * roll.by);
  const [x, y, z] = [v[o], v[o + 1], v[o + 2]];
  const [cx, cy, cz] = [T[1] * z - T[2] * y, T[2] * x - T[0] * z, T[0] * y - T[1] * x];
  v[o] = x + 2 * (T[3] * cx + T[1] * cz - T[2] * cy);
  v[o + 1] = y + 2 * (T[3] * cy + T[2] * cx - T[0] * cz);
  v[o + 2] = z + 2 * (T[3] * cz + T[0] * cy - T[1] * cx);
  product(q, r, T[0], T[1], T[2], T[3], q[r], q[r + 1], q[r + 2], q[r + 3]);
}

/** The toes of a leg whose foot has been rolled and laid, kept flat on the ground. */
export function keepToes(model: CreatureModel, pose: Pose, stand: Stand, leg: Leg, roll: Roll): void {
  if (!leg.toes.bones.length || roll.by < 1e-4) return;
  turnOf(T, 0, -roll.x * roll.by, 0, -roll.z * roll.by);
  const { q } = stand;
  for (const b of leg.toes.bones) {
    product(q, b * 4, T[0], T[1], T[2], T[3], q[b * 4], q[b * 4 + 1], q[b * 4 + 2], q[b * 4 + 3]);
    writeLocal(model, pose, stand, b);
  }
  for (const b of leg.below) if (!leg.toes.bones.includes(b)) solveBone(model, pose, stand, b);
}
