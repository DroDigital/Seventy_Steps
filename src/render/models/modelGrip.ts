/**
 * A creature's hands closed on whoever it holds (2026-12-29, docs/AFFLICTIONS.md §5). Its clip brings them to where its victim ought to be, and the simulation puts the victim there
 * (systems/grapple.ts); what is left, from the breadth of a chest to the depth of a coat, is closed here: the bones of each limb that holds him bend, after the clip and before the
 * skin is drawn, until the palm, the pincer or the coil lies on him where data/grips.ts says it does, and the hand itself keeps the facing its clip gave it. It comes on as he is drawn
 * in, goes with him as he struggles, and lets go over as many frames. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { closesOn, GRIP_LIMB, GRIPS } from '../../data/grips';
import type { HoldPoint } from '../../data/holdStyles';
import type { Meeting } from '../heldMeeting';
import { writeBone } from './modelBones';
import type { CreatureModel } from './modelFormat';
import { pointOn, type PoseScratch } from './modelPose';

const CLOSE = {
  seconds: 0.13, // to close, and to let go
  passes: 8, // over the bones of a limb, and half as many again once the hand has its facing
  most: 0.45, // of the limb's own length: as far as it is ever brought
  share: 0.75, // of what a bone could do by itself, so that all of the limb gives a little
  facing: 0.6, // of the turn the bending gave the hand that is taken back at the wrist
  near: 0.004, // metres that are near enough
  shank: 0.11, // metres above its wrist that he has hold of what holds him
};

interface Limb {
  point: { bone: number; at: readonly [number, number, number] };
  hand: number; // the bone that is not bent but keeps its facing, or -1
  bones: readonly number[]; // those that bend, from the hand up
}

interface Hand {
  limb: Limb;
  k: number; // 0..1: how far it has closed
  by: V3; // metres it was last brought
}

/** The hands of one body that are closed on somebody, or letting go: by the name of the model's point. */
export type GripState = Map<string, Hand>;

const limbs = new WeakMap<CreatureModel, Map<string, Limb | null>>();
/** The limb that carries the model's point `name`, of which the bones `[from, to)` up from the point's own bend. */
function limbOf(model: CreatureModel, name: string, [from, to]: readonly [number, number]): Limb | null {
  let known = limbs.get(model);
  if (!known) limbs.set(model, (known = new Map()));
  const key = `${name}:${from}:${to}`;
  let limb = known.get(key);
  if (limb === undefined) {
    const point = model.anchors.find((a) => a.name === name);
    const up: number[] = [];
    for (let b = point?.bone ?? -1; b >= 0; b = model.bones[b].parent) up.push(b);
    limb = point && up.length > from ? { point, hand: from > 0 ? up[from - 1] : -1, bones: up.slice(from, to) } : null;
    known.set(key, limb);
  }
  return limb;
}

const carried = new WeakMap<CreatureModel, Map<number, readonly number[]>>();
/** `bone` and all that hangs from it. */
function below(model: CreatureModel, bone: number): readonly number[] {
  let known = carried.get(model);
  if (!known) carried.set(model, (known = new Map()));
  let all = known.get(bone);
  if (!all) {
    const on = new Set([bone]);
    model.bones.forEach((b, i) => void (on.has(b.parent) && on.add(i))); // (a bone always comes after the one it hangs from)
    known.set(bone, (all = [...on]));
  }
  return all;
}

type Quat = [number, number, number, number];
const turn: Quat = [0, 0, 0, 1];

/** `turn` set to a share of the least turn that carries the way `a` onto the way `b`; its angle. */
function toward(ax: number, ay: number, az: number, bx: number, by: number, bz: number, share: number): number {
  const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  const sin = Math.hypot(x, y, z);
  if (sin < 1e-9) return 0;
  const angle = Math.atan2(sin, ax * bx + ay * by + az * bz) * share;
  const s = Math.sin(angle / 2) / sin;
  [turn[0], turn[1], turn[2], turn[3]] = [x * s, y * s, z * s, Math.cos(angle / 2)];
  return angle;
}

/** The point `out` turned by `turn` about (cx, cy, cz). */
function turned(out: V3, cx: number, cy: number, cz: number): void {
  const [qx, qy, qz, qw] = turn;
  const [x, y, z] = [out.x - cx, out.y - cy, out.z - cz];
  const [tx, ty, tz] = [2 * (qy * z - qz * y), 2 * (qz * x - qx * z), 2 * (qx * y - qy * x)];
  out.x = cx + x + qw * tx + qy * tz - qz * ty;
  out.y = cy + y + qw * ty + qz * tx - qx * tz;
  out.z = cz + z + qw * tz + qx * ty - qy * tx;
}

const joint: V3 = { x: 0, y: 0, z: 0 };
/** `bone` and all that hangs from it turned by `turn` about its joint. */
function bend(model: CreatureModel, s: PoseScratch, bone: number): void {
  const { wq, wp } = s;
  const [cx, cy, cz] = [wp[bone * 3], wp[bone * 3 + 1], wp[bone * 3 + 2]];
  const [rx, ry, rz, rw] = turn;
  for (const i of below(model, bone)) {
    const [q, p] = [i * 4, i * 3];
    const [x, y, z, w] = [wq[q], wq[q + 1], wq[q + 2], wq[q + 3]];
    wq[q] = rw * x + rx * w + ry * z - rz * y;
    wq[q + 1] = rw * y - rx * z + ry * w + rz * x;
    wq[q + 2] = rw * z + rx * y - ry * x + rz * w;
    wq[q + 3] = rw * w - rx * x - ry * y - rz * z;
    [joint.x, joint.y, joint.z] = [wp[p], wp[p + 1], wp[p + 2]];
    turned(joint, cx, cy, cz);
    [wp[p], wp[p + 1], wp[p + 2]] = [joint.x, joint.y, joint.z];
  }
}

/** The limb's bones turned, from the hand up and again, until `end` is at `to` or they can do no more. */
function reach(model: CreatureModel, s: PoseScratch, limb: Limb, end: V3, to: V3, passes: number): void {
  const { wp } = s;
  for (let n = 0; n < passes; n++) {
    if (Math.hypot(to.x - end.x, to.y - end.y, to.z - end.z) < CLOSE.near) return;
    for (const b of limb.bones) {
      const [cx, cy, cz] = [wp[b * 3], wp[b * 3 + 1], wp[b * 3 + 2]];
      const angle = toward(end.x - cx, end.y - cy, end.z - cz, to.x - cx, to.y - cy, to.z - cz, CLOSE.share);
      if (angle < 1e-5) continue;
      bend(model, s, b);
      turned(end, cx, cy, cz);
    }
  }
}

const [end, goal]: V3[] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

/** One limb's end brought `by` from where the clip has it. Its joints and turns are the scratch's. */
function close(model: CreatureModel, s: PoseScratch, limb: Limb, by: V3, k: number): void {
  const top = limb.bones[limb.bones.length - 1] * 3;
  const far = Math.hypot(end.x - s.wp[top], end.y - s.wp[top + 1], end.z - s.wp[top + 2]) * CLOSE.most;
  const m = k * Math.min(1, far / (Math.hypot(by.x, by.y, by.z) || 1));
  Object.assign(goal, { x: end.x + by.x * m, y: end.y + by.y * m, z: end.z + by.z * m });
  const h = limb.hand * 4;
  const [x, y, z, w] = limb.hand < 0 ? [0, 0, 0, 1] : [s.wq[h], s.wq[h + 1], s.wq[h + 2], s.wq[h + 3]];
  reach(model, s, limb, end, goal, CLOSE.passes);
  if (limb.hand < 0) return;
  // the hand back toward the way its clip had it face: the turn from how it is to how it was, a share of it
  const { wq, wp } = s;
  let [tx, ty, tz, tw] = [
    -w * wq[h] + x * wq[h + 3] - y * wq[h + 2] + z * wq[h + 1],
    -w * wq[h + 1] + y * wq[h + 3] - z * wq[h] + x * wq[h + 2],
    -w * wq[h + 2] + z * wq[h + 3] - x * wq[h + 1] + y * wq[h],
    w * wq[h + 3] + x * wq[h] + y * wq[h + 1] + z * wq[h + 2],
  ];
  if (tw < 0) [tx, ty, tz, tw] = [-tx, -ty, -tz, -tw];
  const sin = Math.hypot(tx, ty, tz);
  if (sin < 1e-5) return;
  const angle = Math.atan2(sin, tw) * CLOSE.facing; // (half of it, as a quaternion has it)
  const n = Math.sin(angle) / sin;
  [turn[0], turn[1], turn[2], turn[3]] = [tx * n, ty * n, tz * n, Math.cos(angle)];
  const [cx, cy, cz] = [wp[limb.hand * 3], wp[limb.hand * 3 + 1], wp[limb.hand * 3 + 2]];
  bend(model, s, limb.hand);
  turned(end, cx, cy, cz);
  reach(model, s, limb, end, goal, CLOSE.passes / 2);
}

/**
 * The hands of `move` closed on whoever they hold, as he is drawn (`met`), over the bones as `boneMatrices` left them in `s` and `mats`; without a move or a meeting, those that were
 * closed let go. It leaves in `met` where he may lay hold of what holds him.
 */
export function layGrip(model: CreatureModel, state: GripState, move: string | null, met: Meeting | null, s: PoseScratch, mats: Float32Array, scale: number, dt: number): void {
  if (model.meta.globes !== undefined) return;
  const grip = move ? GRIPS[move] : undefined;
  const on = grip && met?.on;
  const closing = new Map<string, HoldPoint>();
  if (grip && on) {
    grip.hands.forEach((name, i) => {
      const point = closesOn(grip, i);
      const limb = point && limbOf(model, name, grip.limb ?? GRIP_LIMB);
      if (!limb) return;
      closing.set(name, point);
      if (!state.has(name)) state.set(name, { limb, k: 0, by: { x: 0, y: 0, z: 0 } });
    });
  }
  if (!state.size) return;
  if (met) met.wrists = {};
  for (const [name, hand] of state) {
    const point = closing.get(name);
    hand.k = Math.min(1, Math.max(0, hand.k + (point ? dt : -dt) / CLOSE.seconds));
    if (!point && hand.k <= 0) {
      state.delete(name);
      continue;
    }
    pointOn(mats, 0, hand.limb.point.bone, hand.limb.point.at, end);
    if (point) Object.assign(hand.by, { x: on![point].x - end.x, y: on![point].y - end.y, z: on![point].z - end.z });
    close(model, s, hand.limb, hand.by, hand.k * hand.k * (3 - 2 * hand.k));
    const { bones } = hand.limb;
    for (const i of below(model, bones[bones.length - 1])) writeBone(mats, i * 12, s.wq, i * 4, s.wp[i * 3], s.wp[i * 3 + 1], s.wp[i * 3 + 2], model.bones[i].at, scale, s.ws, i * 3);
    if (met && point) met.wrists[point] = shankOf(s, hand.limb);
  }
}

/** A little up the limb from its hand: what he can close his own hand on. */
function shankOf(s: PoseScratch, { hand, bones }: Limb): V3 {
  const { wp } = s;
  if (hand < 0) return { ...end };
  const [a, b] = [hand * 3, bones[0] * 3];
  const [x, y, z] = [wp[b] - wp[a], wp[b + 1] - wp[a + 1], wp[b + 2] - wp[a + 2]];
  const k = Math.min(0.5, CLOSE.shank / (Math.hypot(x, y, z) || 1));
  return { x: wp[a] + x * k, y: wp[a + 1] + y * k, z: wp[a + 2] + z * k };
}
