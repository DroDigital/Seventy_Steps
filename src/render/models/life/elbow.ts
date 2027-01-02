/**
 * Which way an elbow goes while its hand is about something (docs/BOSS_MOTION.md). With the shoulder and the wrist where they are, the elbow
 * may still swing round the line between them. It hangs, as near as it can; but the arm turns in its shoulder no further than an arm
 * does (a hand on the hip has its elbow out behind, not before it), it does not go through the breast, the belly or the head, and it goes
 * where the hand can lie flat on what it holds without being bent back further than a wrist likes. Pure numbers, no Three.js.
 */

import { ELBOW } from '../../../data/motion/woundTuning';
import type { CreatureModel, ModelPart } from '../modelFormat';
import type { Limb } from './limb';
import type { Rig } from './rig';
import { placeOn, turnedBy, type Stand } from './stand';

type Capsule = ModelPart['capsules'][number];

const DEG = Math.PI / 180;
const ROUND = 24; // ways it is tried

/** What of a body an arm does not go through: its trunk and its head. */
export function bulkOf(model: CreatureModel, rig: Rig): readonly Capsule[] {
  const bones = new Set([rig.hips, ...rig.trunk, ...rig.crown]);
  return model.parts.flatMap((p) => p.capsules).filter((c) => bones.has(c[0]));
}

const [A, B, COST] = [new Float32Array(3), new Float32Array(3), new Float32Array(ROUND)];
const ENDS: number[] = [];

/** How far (metres) a point lies within the bulk that was last set, an arm of thickness `thick` about it. */
function inside(x: number, y: number, z: number, thick: number): number {
  let most = 0;
  for (let k = 0; k < ENDS.length; k += 7) {
    const [dx, dy, dz] = [ENDS[k + 3] - ENDS[k], ENDS[k + 4] - ENDS[k + 1], ENDS[k + 5] - ENDS[k + 2]];
    const span = dx * dx + dy * dy + dz * dz || 1;
    const t = Math.min(1, Math.max(0, ((x - ENDS[k]) * dx + (y - ENDS[k + 1]) * dy + (z - ENDS[k + 2]) * dz) / span));
    const far = Math.hypot(x - ENDS[k] - dx * t, y - ENDS[k + 1] - dy * t, z - ENDS[k + 2] - dz * t);
    most = Math.max(most, ENDS[k + 6] + thick - far);
  }
  return most;
}

/**
 * How far (degrees) an arm is turned in its shoulder, inward for its side: from where it bends its forearm straight ahead as it hangs at the
 * side. `u`: the way its upper half goes, `f`: the way its forearm does, both as the trunk has them.
 */
function turnedIn(side: 1 | -1, [ux, uy, uz]: readonly number[], [fx, fy, fz]: readonly number[]): number {
  // the axis it bends about, and what that would be, were it brought from its side to here by the shortest way
  const [nx, ny, nz] = [uy * fz - uz * fy, uz * fx - ux * fz, ux * fy - uy * fx];
  const k = 1 / Math.max(0.02, 1 - uy); // (an arm straight up comes there by any way)
  const [rx, ry, rz] = [-1 + ux * ux * k, ux * (uy - 1) * k, ux * uz * k];
  const about = ux * (ry * nz - rz * ny) + uy * (rz * nx - rx * nz) + uz * (rx * ny - ry * nx);
  return (side * Math.atan2(about, rx * nx + ry * ny + rz * nz)) / DEG;
}

/**
 * How far (radians) the arm `limb` of the side `side` is to be swung about the line from its shoulder to its wrist. `out`: the way the flesh
 * faces that its hand lies on (null: on none); `was`: how far it is swung already, of which the answer is the nearer way round.
 */
export function elbowTo(model: CreatureModel, bulk: readonly Capsule[], stand: Stand, chest: number, limb: Limb, side: 1 | -1, long: number, out: Float32Array | null, was: number): number {
  const { p, q } = stand;
  const back = [-q[chest * 4], -q[chest * 4 + 1], -q[chest * 4 + 2], q[chest * 4 + 3]];
  const { bones, knee } = limb;
  const [s, e, w] = [bones[0] * 3, bones[knee] * 3, bones[bones.length - 1] * 3];
  let [lx, ly, lz] = [p[w] - p[s], p[w + 1] - p[s + 1], p[w + 2] - p[s + 2]];
  const n = Math.hypot(lx, ly, lz) || 1;
  [lx, ly, lz] = [lx / n, ly / n, lz / n];
  // the ring it may be on: about `m`, as wide as the arm is bent, from where it is now (u) on round (v)
  const t = (p[e] - p[s]) * lx + (p[e + 1] - p[s + 1]) * ly + (p[e + 2] - p[s + 2]) * lz;
  const [mx, my, mz] = [p[s] + lx * t, p[s + 1] + ly * t, p[s + 2] + lz * t];
  let [ux, uy, uz] = [p[e] - mx, p[e + 1] - my, p[e + 2] - mz];
  const wide = Math.hypot(ux, uy, uz);
  if (wide < 1e-3 * long) return was;
  [ux, uy, uz] = [ux / wide, uy / wide, uz / wide];
  const [vx, vy, vz] = [ly * uz - lz * uy, lz * ux - lx * uz, lx * uy - ly * ux];
  ENDS.length = 0;
  for (const [bone, ax, ay, az, bx, by, bz, r] of bulk) {
    placeOn(model, stand, bone, [ax, ay, az], A, 0);
    placeOn(model, stand, bone, [bx, by, bz], B, 0);
    ENDS.push(A[0], A[1], A[2], B[0], B[1], B[2], r);
  }
  const hang = Math.hypot(ELBOW.out, 1, ELBOW.back);
  const thick = ELBOW.thick * long;
  const now = was;
  let best = 0;
  for (let k = 0; k < ROUND; k++) {
    const angle = (k / ROUND) * 2 * Math.PI;
    const [c, sn] = [Math.cos(angle), Math.sin(angle)];
    const [dx, dy, dz] = [ux * c + vx * sn, uy * c + vy * sn, uz * c + vz * sn];
    const [x, y, z] = [mx + dx * wide, my + dy * wide, mz + dz * wide];
    let cost = ELBOW.hangs * (1 - (side * ELBOW.out * dx - dy - ELBOW.back * dz) / hang);
    // through nothing of the body: the elbow itself, and the middle of either half of the arm
    const deep = inside(x, y, z, thick) + inside((x + p[s]) / 2, (y + p[s + 1]) / 2, (z + p[s + 2]) / 2, 0) + inside((x + p[w]) / 2, (y + p[w + 1]) / 2, (z + p[w + 2]) / 2, thick);
    cost += (ELBOW.clears * deep) / long;
    // turned in its shoulder as an arm can be
    const [fx, fy, fz] = [p[w] - x, p[w + 1] - y, p[w + 2] - z];
    const upper = Math.hypot(x - p[s], y - p[s + 1], z - p[s + 2]) || 1;
    turnedBy(back, 0, [(x - p[s]) / upper, (y - p[s + 1]) / upper, (z - p[s + 2]) / upper], A);
    turnedBy(back, 0, [fx, fy, fz], B);
    const turned = turnedIn(side, A as unknown as number[], B as unknown as number[]);
    cost += (ELBOW.shuns * Math.max(0, turned - ELBOW.turns[0], -turned - ELBOW.turns[1])) / 90;
    if (out) { // the hand flat on it, going on from the forearm
      const bent = Math.asin(Math.min(1, Math.abs(fx * out[0] + fy * out[1] + fz * out[2]) / (Math.hypot(fx, fy, fz) || 1))) / DEG;
      cost += ELBOW.bends * Math.max(0, (bent - ELBOW.easy) / 90);
    }
    let turn = angle - now;
    turn -= 2 * Math.PI * Math.round(turn / (2 * Math.PI));
    COST[k] = cost + (ELBOW.keeps * Math.abs(turn)) / Math.PI;
    if (COST[k] < COST[best]) best = k;
  }
  const [a, b, c] = [COST[(best + ROUND - 1) % ROUND], COST[best], COST[(best + 1) % ROUND]];
  const bow = a - 2 * b + c;
  let turn = ((best + (bow > 1e-6 ? Math.min(0.5, Math.max(-0.5, (0.5 * (a - c)) / bow)) : 0)) / ROUND) * 2 * Math.PI;
  turn -= 2 * Math.PI * Math.round((turn - was) / (2 * Math.PI));
  if (Math.abs(turn) > Math.PI + 0.35) turn -= Math.sign(turn) * 2 * Math.PI; // (it does not wind itself up)
  return turn * Math.min(1, wide / (ELBOW.straight * long)); // (an arm all but straight has no elbow to hang)
}
