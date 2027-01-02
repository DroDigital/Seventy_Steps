/**
 * A creature's hands closed on whoever it holds (2026-12-29, docs/AFFLICTIONS.md §5). Its clip brings them to where its victim ought to be, and the simulation puts the victim there
 * (systems/grapple.ts); what is left, from the breadth of a chest to the depth of a coat, is closed here: the bones of each limb that holds him bend, after the clip and before the
 * skin is drawn, until the palm, the pincer or the coil lies on him where data/grips.ts says it does. A hand is laid palm to him with its fingers closed (gripHand.ts); a pincer or a paw
 * keeps the facing its clip gave it. Where its arms alone fall short of him, its trunk bends over him first (`stoops`). It comes on as he is drawn in, goes with him as he struggles, and lets go over as many frames. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { closesOn, GRIPS, limbOfHand } from '../../data/grips';
import { HOLD_GIRTH, type HoldPoint } from '../../data/holdStyles';
import { HOLD_COILS } from '../../data/holdTuning';
import type { Meeting } from '../heldMeeting';
import { along, back, bend, below, part, round, times, toward, turn, turned, type Quat } from './boneTurn';
import { closeFingers, layPalm, palmOf, type Palm } from './gripHand';
import { writeBone } from './modelBones';
import type { CreatureModel } from './modelFormat';
import { pointOn, type PoseScratch } from './modelPose';
import { easeWrist, type Eased } from './wristEase';

const CLOSE = {
  seconds: 0.13, // to close, and to let go
  passes: 14, // over the bones of a limb, and half as many again once the hand has its facing
  most: 1.05, // of the limb's own length: as far as it is ever brought
  share: 0.75, // of what a bone could do by itself, so that all of the limb gives a little
  stretch: 0.8, // of an arm's length: as far off as it can lay its hand with its elbow still bent
  shifts: 0.22, // seconds to go from one place on him to another
  stoops: 0.24, // seconds to bend over him, and to straighten again
  facing: 0.6, // of the turn the bending gave the hand that is taken back at the wrist...
  turned: 1.5, // ...less of it past so many radians, and none of half a turn, which would be taken back the one way in one picture and the other in the next
  near: 0.004, // metres that are near enough
  keeps: 0.2, // seconds in which a limb would forget how it was bent in the picture before: it goes on from there, or an arm folded small would have its elbow on the one side now and on the other then
  arc: 2.1, // radians: half of the most that a strand is curved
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
  eased: Eased | null; // how its wrist is eased
  arcs: number; // 1 or -1: it is a strand, and hangs or rears in one curve; 0: it bends as an arm does
  bent: Quat[] | null; // what each bone of the limb was turned by, past its clip, to bring the hand there
  t: number; // seconds it has had hold
  point: HoldPoint | null; // where on him it lies
  shift: V3; // metres it still is from there, where it has just gone from one place on him to another...
  left: number; // ...1..0: how much of that is left
}

/** The trunk of one body bent over whoever it holds. */
interface Stoop {
  bones: readonly number[]; // from the lowest
  roots: readonly number[]; // where its arms spring from
  long: number; // metres of arm, one with another
  k: number; // 0..1: how far it has gone over
  to: V3; // the middle of the places its hands are to close on
}

/** What has no footing but its grip, and hangs by it. */
interface Cling {
  k: number; // 0..1: how far it goes where its hands are
  by: V3; // metres its body is from where its clip has it
}

/** The hands of one body that are closed on somebody, or letting go: by the name of the model's point; and its trunk, or the whole of it, where that goes with them. */
export type GripState = Map<string, Hand> & { stoop?: Stoop; cling?: Cling };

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
    const palm = point && from > 0 ? palmOf(model, up[from - 1], name) : null;
    limb = point && bones.length ? { point: { bone: point.bone, at: palm?.at ?? point.at }, hand: from > 0 ? up[from - 1] : -1, bones, long, palm } : null;
    known.set(key, limb);
  }
  return limb;
}

/** The limb's bones turned, from the hand up and again, until `end` is at `to` or they can do no more; a `strand`'s the less the nearer they are to its end, which would else be all that turned. */
function reach(model: CreatureModel, s: PoseScratch, limb: Limb, end: V3, to: V3, passes: number, strand = false): void {
  const { wp } = s;
  for (let n = 0; n < passes; n++) {
    if (Math.hypot(to.x - end.x, to.y - end.y, to.z - end.z) < CLOSE.near) return;
    for (const [i, b] of limb.bones.entries()) {
      const [cx, cy, cz] = [wp[b * 3], wp[b * 3 + 1], wp[b * 3 + 2]];
      const share = strand ? (CLOSE.share * (i + 1)) / limb.bones.length : CLOSE.share;
      const angle = toward(end.x - cx, end.y - cy, end.z - cz, to.x - cx, to.y - cy, to.z - cz, share);
      if (angle < 1e-5) continue;
      bend(model, s, b);
      turned(end, cx, cy, cz);
    }
  }
}

/** A strand laid `k` of the way into one even curve from its root to `to`, hanging (`way` 1) or reared (-1), as deep as it is longer than that is far; what is left to `to` its bones then reach. */
function arc(model: CreatureModel, s: PoseScratch, { bones, long }: Limb, end: V3, to: V3, way: number, scale: number, k: number): void {
  const { wp } = s;
  const joint = (i: number): V3 => (i < 0 ? end : { x: wp[bones[i] * 3], y: wp[bones[i] * 3 + 1], z: wp[bones[i] * 3 + 2] });
  const root = joint(bones.length - 1);
  const far = Math.hypot(to.x - root.x, to.y - root.y, to.z - root.z) || 1;
  const [cx, cy, cz] = [(to.x - root.x) / far, (to.y - root.y) / far, (to.z - root.z) / far];
  const level = Math.hypot(cx, cz);
  if (level < 0.2) return; // (straight up or down: it hangs as it is)
  const [dx, dy, dz] = [(way * cx * cy) / level, -way * level, (way * cz * cy) / level]; // (square to the way there, down or up)
  const slack = Math.min(1, far / (long * scale));
  const half = Math.min(CLOSE.arc, Math.sqrt(6 * (1 - slack)) * (1 + 0.15 * (1 - slack))); // (half of the angle it turns through: its sine over itself is how much of its length it spans)
  let gone = 0;
  for (let i = bones.length - 1; i >= 0; i--) {
    const [a, b] = [joint(i), joint(i - 1)];
    const size = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    const lean = half * (1 - (2 * gone + size) / (long * scale));
    gone += size;
    const [along, aside] = [Math.cos(lean), Math.sin(lean)];
    if (toward(b.x - a.x, b.y - a.y, b.z - a.z, cx * along + dx * aside, cy * along + dy * aside, cz * along + dz * aside, k) < 1e-5) continue;
    bend(model, s, bones[i]);
    turned(end, a.x, a.y, a.z);
  }
}

const [from, over]: V3[] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

/** The trunk bent, the lower bones first, until the arms that spring from it are long enough for where they are to go, `k` of the way; true where it was. */
function stoopOver(model: CreatureModel, s: PoseScratch, { bones, roots, long, to }: Stoop, scale: number, k: number): boolean {
  const { wp } = s;
  const middle = (i: number): number => roots.reduce((sum, b) => sum + wp[b * 3 + i], 0) / roots.length;
  Object.assign(from, { x: middle(0), y: middle(1), z: middle(2) });
  const far = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  const short = (far - long * scale * CLOSE.stretch) * k;
  if (short <= 0) return false;
  Object.assign(over, { x: from.x + ((to.x - from.x) * short) / far, y: from.y + ((to.y - from.y) * short) / far, z: from.z + ((to.z - from.z) * short) / far });
  for (let n = 0; n < CLOSE.passes; n++) for (const b of bones) {
    const [cx, cy, cz] = [wp[b * 3], wp[b * 3 + 1], wp[b * 3 + 2]];
    const angle = toward(from.x - cx, from.y - cy, from.z - cz, over.x - cx, over.y - cy, over.z - cz, CLOSE.share / 2);
    if (angle < 1e-5) continue;
    bend(model, s, b);
    turned(from, cx, cy, cz);
  }
  return true;
}

const [end, goal, arm]: V3[] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

/** One hand's end brought as far as it is to come from where the clip has it, `k` of the way, on a body drawn at `scale`. Its joints and turns are the scratch's. */
function close(model: CreatureModel, s: PoseScratch, grip: Hand, scale: number, k: number, dt: number): void {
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
  const clip = limb.bones.map((b): Quat => [wq[b * 4], wq[b * 4 + 1], wq[b * 4 + 2], wq[b * 4 + 3]]);
  if (grip.arcs) arc(model, s, limb, end, goal, grip.arcs, scale, k);
  else goOn(model, s, grip, clip, k * Math.exp(-dt / CLOSE.keeps));
  reach(model, s, limb, end, goal, CLOSE.passes, !!grip.arcs);
  grip.bent = limb.bones.map((b, i) => times(wq, b * 4, back(clip[i], 0), 0));
  if (limb.hand < 0) return;
  if (!limb.palm || !out) {
    faceAgain(model, s, limb, was);
    reach(model, s, limb, end, goal, CLOSE.passes / 2);
    return;
  }
  give(model, s, grip, limb.palm, was, out, k, dt);
  for (let n = 0; n < 2; n++) { // (what turns the hand moves its palm, and what brings it back turns it again, by less)
    layPalm(model, s, limb.palm, grip.eased!.lies, k);
    closeFingers(model, s, limb.palm, grip.girth / scale, k, grip.t);
    along(wq, q, local, end);
    Object.assign(end, { x: end.x + wp[on * 3], y: end.y + wp[on * 3 + 1], z: end.z + wp[on * 3 + 2] });
    reach(model, s, limb, end, goal, CLOSE.passes / 2);
  }
}

/** The limb bent as it was in the last picture, but for a little (`keep` of it), before it reaches from there. */
function goOn(model: CreatureModel, s: PoseScratch, { limb, bent }: Hand, clip: readonly Quat[], keep: number): void {
  if (!bent) return;
  const { wq, wp } = s;
  for (let i = limb.bones.length - 1; i >= 0; i--) {
    const b = limb.bones[i];
    part(bent[i], keep);
    const goes = times(times(turn, 0, clip[i], 0), 0, back(wq, b * 4), 0);
    [turn[0], turn[1], turn[2], turn[3]] = goes;
    const [cx, cy, cz] = [wp[b * 3], wp[b * 3 + 1], wp[b * 3 + 2]];
    bend(model, s, b);
    turned(end, cx, cy, cz);
  }
}

/** The arm gives for its wrist (wristEase.ts): how its hand lies on him, and its elbow swung about the line from its shoulder to its hand. */
function give(model: CreatureModel, s: PoseScratch, grip: Hand, palm: Palm, was: Quat, out: V3, k: number, dt: number): void {
  const { wq, wp } = s;
  const shoulder = grip.limb.bones[grip.limb.bones.indexOf(palm.fore) + 1] ?? -1;
  const [cx, cy, cz] = [wp[shoulder * 3], wp[shoulder * 3 + 1], wp[shoulder * 3 + 2]];
  const long = shoulder < 0 ? 0 : Math.hypot(end.x - cx, end.y - cy, end.z - cz);
  const axis = long ? { x: (end.x - cx) / long, y: (end.y - cy) / long, z: (end.z - cz) / long } : out;
  const f = palm.fore * 4;
  grip.eased = easeWrist(grip.eased, palm, [wq[f], wq[f + 1], wq[f + 2], wq[f + 3]], was, out, axis, long > 0, dt);
  if (!long) return;
  [turn[0], turn[1], turn[2], turn[3]] = round(axis, grip.eased.elbow * k);
  bend(model, s, shoulder);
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
  const half = Math.atan2(sin, tw); // (as a quaternion has it)
  const past = Math.max(0, (2 * half - CLOSE.turned) / (Math.PI - CLOSE.turned));
  const angle = half * CLOSE.facing * (1 - past * past * (3 - 2 * past));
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
      if (!state.has(name)) state.set(name, { limb, k: 0, by: { x: 0, y: 0, z: 0 }, out: null, girth: 1, eased: null, arcs: grip.arcs ?? 0, bent: null, t: 0, point: null, shift: { x: 0, y: 0, z: 0 }, left: 0 });
    });
  }
  if (!state.size && !state.stoop && !state.cling) return;
  if (met) met.wrists = {};
  bow(model, state, closing.size && grip?.stoops ? grip.stoops : null, closing, on ?? null, s, mats, scale, dt);
  hang(state, grip?.clings ? closing : null, on ?? null, s, mats, dt);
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
      const out = met!.out?.[point];
      hand.out = out ? { x: out.x, y: out.y, z: out.z } : null;
      place(hand, point, on!, dt);
      const stands = out ? HOLD_COILS[move!]?.find((c) => point.endsWith(c.from))?.root ?? 0 : 0; // (a strand that goes on round him lies on his coat, not with its middle in it: render/heldCoil.ts)
      if (stands) Object.assign(hand.by, { x: hand.by.x + out!.x * stands, y: hand.by.y + out!.y * stands, z: hand.by.z + out!.z * stands });
      hand.girth = HOLD_GIRTH[point];
    }
    close(model, s, hand, scale, hand.k * hand.k * (3 - 2 * hand.k), dt);
    const { bones } = hand.limb;
    for (const i of below(model, bones[bones.length - 1])) writeBone(mats, i * 12, s.wq, i * 4, s.wp[i * 3], s.wp[i * 3 + 1], s.wp[i * 3 + 2], model.bones[i].at, scale, s.ws, i * 3);
    if (met && point) met.wrists[point] = shankOf(s, hand.limb);
  }
}

/** How far the end of `hand`, where its clip has it now (`end`), is to be brought to lie on him at `point`: it goes there over a moment where it lay on him elsewhere. */
function place(hand: Hand, point: HoldPoint, on: NonNullable<Meeting['on']>, dt: number): void {
  const { shift, by } = hand;
  if (hand.point && hand.point !== point) {
    Object.assign(shift, { x: on[hand.point].x - on[point].x, y: on[hand.point].y - on[point].y, z: on[hand.point].z - on[point].z });
    hand.left = 1;
  }
  hand.point = point;
  hand.left = Math.max(0, hand.left - dt / CLOSE.shifts);
  const k = hand.left * hand.left * (3 - 2 * hand.left);
  by.x = on[point].x - end.x + shift.x * k;
  by.y = on[point].y - end.y + shift.y * k;
  by.z = on[point].z - end.z + shift.z * k;
}

/** The trunk's part of it: goes over him while `names` of its bones are to, and up again once they are not. */
function bow(model: CreatureModel, state: GripState, names: readonly string[] | null, closing: ReadonlyMap<string, HoldPoint>, on: Meeting['on'], s: PoseScratch, mats: Float32Array, scale: number, dt: number): void {
  if (names && on) {
    const arms = [...closing.keys()].map((name) => state.get(name)!.limb);
    const places = [...closing.values()].map((point) => on[point]);
    const middle = (axis: 'x' | 'y' | 'z'): number => places.reduce((sum, p) => sum + p[axis], 0) / places.length;
    state.stoop ??= {
      bones: names.map((name) => model.bones.findIndex((b) => b.name === name)).filter((b) => b >= 0), roots: arms.map(({ bones }) => bones[bones.length - 1]),
      long: arms.reduce((sum, a) => sum + a.long, 0) / arms.length, k: 0, to: { x: 0, y: 0, z: 0 },
    };
    Object.assign(state.stoop.to, { x: middle('x'), y: middle('y'), z: middle('z') });
  }
  const { stoop } = state;
  if (!stoop) return;
  stoop.k = Math.min(1, Math.max(0, stoop.k + (names ? dt : -dt) / CLOSE.stoops));
  if (!names && stoop.k <= 0) return void delete state.stoop;
  if (!stoopOver(model, s, stoop, scale, stoop.k * stoop.k * (3 - 2 * stoop.k))) return;
  for (const i of below(model, stoop.bones[0])) writeBone(mats, i * 12, s.wq, i * 4, s.wp[i * 3], s.wp[i * 3 + 1], s.wp[i * 3 + 2], model.bones[i].at, scale, s.ws, i * 3);
}

/** The whole body carried to where its hands have him, by the mean of what they are off it: the grip stands still on his coat, and it is the rest of it that scrambles about it. */
function hang(state: GripState, closing: ReadonlyMap<string, HoldPoint> | null, on: Meeting['on'], s: PoseScratch, mats: Float32Array, dt: number): void {
  const holds = !!closing?.size && !!on;
  if (holds) state.cling ??= { k: 0, by: { x: 0, y: 0, z: 0 } };
  const { cling } = state;
  if (!cling) return;
  cling.k = Math.min(1, Math.max(0, cling.k + (holds ? dt : -dt) / CLOSE.seconds));
  if (!holds && cling.k <= 0) return void delete state.cling;
  if (holds) {
    Object.assign(cling.by, { x: 0, y: 0, z: 0 });
    for (const [name, point] of closing) {
      const { bone, at } = state.get(name)!.limb.point;
      pointOn(mats, 0, bone, at, end);
      for (const axis of ['x', 'y', 'z'] as const) cling.by[axis] += (on[point][axis] - end[axis]) / closing.size;
    }
  }
  const k = cling.k * cling.k * (3 - 2 * cling.k);
  const by = [cling.by.x * k, cling.by.y * k, cling.by.z * k];
  for (let i = 0; i < s.wp.length; i++) s.wp[i] += by[i % 3];
  for (let i = 3; i < mats.length; i += 4) mats[i] += by[((i - 3) / 4) % 3];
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
