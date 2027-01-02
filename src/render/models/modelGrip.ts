/**
 * A creature's hands closed on whoever it holds (2026-12-29, docs/AFFLICTIONS.md §5). Its clip brings them to where its victim ought to be, and the simulation puts the victim there
 * (systems/grapple.ts); what is left, from the breadth of a chest to the depth of a coat, is closed here: the bones of each limb that holds him bend, after the clip and before the
 * skin is drawn, until the palm, the pincer or the coil lies on him where data/grips.ts says it does. A hand is laid palm to him with its fingers closed (gripHand.ts); a pincer or a paw
 * keeps the facing its clip gave it. It comes on as he is drawn in, goes with him as he struggles, and lets go over as many frames. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { closesOn, GRIPS, limbOfHand } from '../../data/grips';
import { HOLD_GIRTH, type HoldPoint } from '../../data/holdStyles';
import type { Meeting } from '../heldMeeting';
import { along, bend, below, toward, turn, turned, type Quat } from './boneTurn';
import { closeFingers, layPalm, palmOf, type Palm } from './gripHand';
import { writeBone } from './modelBones';
import type { CreatureModel } from './modelFormat';
import { pointOn, type PoseScratch } from './modelPose';

const CLOSE = {
  seconds: 0.13, // to close, and to let go
  passes: 8, // over the bones of a limb, and half as many again once the hand has its facing
  most: 0.62, // of the limb's own length: as far as it is ever brought
  share: 0.75, // of what a bone could do by itself, so that all of the limb gives a little
  facing: 0.6, // of the turn the bending gave the hand that is taken back at the wrist
  near: 0.004, // metres that are near enough
  shank: 0.11, // metres above its wrist that he has hold of what holds him
};

interface Limb {
  point: { bone: number; at: readonly [number, number, number] };
  hand: number; // the bone that is not bent but keeps its facing, or -1
  bones: readonly number[]; // those that bend, from the hand up
  long: number; // metres from the highest of them to the point, along it
  palm: Palm | null; // what of the hand lies on him, if it is a hand
}

interface Hand {
  limb: Limb;
  k: number; // 0..1: how far it has closed
  by: V3; // metres it was last brought
  out: V3 | null; // the way out of what it lies on, and how thick that is
  girth: number;
  t: number; // seconds it has had hold
}

/** The hands of one body that are closed on somebody, or letting go: by the name of the model's point. */
export type GripState = Map<string, Hand>;

const apart = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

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
    const bones = up.slice(from, to);
    const long = point ? up.slice(0, from + bones.length).reduce((sum, b, i) => sum + apart(model.bones[b].at, i ? model.bones[up[i - 1]].at : point.at), 0) : 0;
    limb = point && bones.length ? { point, hand: from > 0 ? up[from - 1] : -1, bones, long, palm: from > 0 ? palmOf(model, up[from - 1], name) : null } : null;
    known.set(key, limb);
  }
  return limb;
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

const [end, goal, arm]: V3[] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

/** One hand's end brought as far as it is to come from where the clip has it, `k` of the way, on a body drawn at `scale`. Its joints and turns are the scratch's. */
function close(model: CreatureModel, s: PoseScratch, grip: Hand, scale: number, k: number): void {
  const { limb, by, out } = grip;
  const { wq, wp } = s;
  const m = k * Math.min(1, (limb.long * scale * CLOSE.most) / (Math.hypot(by.x, by.y, by.z) || 1));
  Object.assign(goal, { x: end.x + by.x * m, y: end.y + by.y * m, z: end.z + by.z * m });
  const h = limb.hand * 4;
  const was: Quat = limb.hand < 0 ? [0, 0, 0, 1] : [wq[h], wq[h + 1], wq[h + 2], wq[h + 3]];
  const on = limb.point.bone;
  const q = on * 4;
  along([-wq[q], -wq[q + 1], -wq[q + 2], wq[q + 3]], 0, [end.x - wp[on * 3], end.y - wp[on * 3 + 1], end.z - wp[on * 3 + 2]], arm); // where the end is on its own bone
  const local = [arm.x, arm.y, arm.z] as const;
  reach(model, s, limb, end, goal, CLOSE.passes);
  if (limb.hand < 0) return;
  if (!limb.palm || !out) {
    faceAgain(model, s, limb, was);
    reach(model, s, limb, end, goal, CLOSE.passes / 2);
    return;
  }
  for (let n = 0; n < 2; n++) { // (what turns the hand moves its palm, and what brings it back turns it again, by less)
    layPalm(model, s, limb.palm, was, out, k);
    closeFingers(model, s, limb.palm, grip.girth / scale, k, grip.t);
    along(wq, q, local, end);
    Object.assign(end, { x: end.x + wp[on * 3], y: end.y + wp[on * 3 + 1], z: end.z + wp[on * 3 + 2] });
    reach(model, s, limb, end, goal, CLOSE.passes / 2);
  }
}

/** What is no hand back toward the way its clip had it face: the turn from how it is to how it was, a share of it. */
function faceAgain(model: CreatureModel, s: PoseScratch, limb: Limb, [x, y, z, w]: Quat): void {
  const { wq, wp } = s;
  const h = limb.hand * 4;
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
      const limb = point && limbOf(model, name, limbOfHand(grip, i));
      if (!limb) return;
      closing.set(name, point);
      if (!state.has(name)) state.set(name, { limb, k: 0, by: { x: 0, y: 0, z: 0 }, out: null, girth: 1, t: 0 });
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
    hand.t += dt;
    if (point) {
      Object.assign(hand.by, { x: on![point].x - end.x, y: on![point].y - end.y, z: on![point].z - end.z });
      const out = met!.out?.[point];
      hand.out = out ? { x: out.x, y: out.y, z: out.z } : null;
      hand.girth = HOLD_GIRTH[point];
    }
    close(model, s, hand, scale, hand.k * hand.k * (3 - 2 * hand.k));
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
