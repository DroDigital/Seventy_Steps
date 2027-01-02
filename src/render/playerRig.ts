/**
 * The investigator's pose as a body in space (2026-12-22): where his pelvis is, how his waist, his ribs and his head are turned from upright, where each boot stands and which way
 * its knee points, all in the figure's own frame (at his feet, +z ahead), and each arm as it hangs from his ribs. A clip's joints are read into one (`bodyOf`), two are mixed with
 * the boots going over the ground and not through his shins (`mixBody`), the ground is put under the boots (`layBoots`), and the joints are solved from it again (`setBody`): the
 * same solution tools/player/motion/take.py bakes, so a clip on level ground comes out as it was made. Pure but for the figure's joints it sets.
 */

import * as THREE from 'three';
import { PLAYER_FRAME, type PlayerJoint } from '../data/player/playerIndex';
import { mixUpperArm, mixWrist } from './armMix';
import type { Figure } from './figures';
import type { Ground } from './gait';
import type { ClipPose } from './playerClips';
import { TRACK } from './playerFrame';

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const at = (j: PlayerJoint): THREE.Vector3 => new THREE.Vector3(...PLAYER_FRAME[j].at);

/** The boot under the ankle's joint (tools/player/solve.py): how far down the sole is, how far behind and before it the sole rests, and how high a standing sole is over his root. */
export const BOOT = { sole: 0.08, heel: -0.062, ball: 0.135, ground: 0.01, bend: 1.082 } as const;
export const HIP = PLAYER_FRAME.body.at[1];
const [THIGH, SHANK] = [-PLAYER_FRAME.kneeR.at[1], -PLAYER_FRAME.footR.at[1]];
const REACH = THIGH + SHANK - 0.0035; // a knee is never quite straight
const HIPS = [at('legR'), at('legL')];
export const BALL = new THREE.Vector3(0, -BOOT.sole, BOOT.ball);
export const HEEL = new THREE.Vector3(0, -BOOT.sole, BOOT.heel);

export interface LegPose {
  ankle: THREE.Vector3; // in the figure's frame
  foot: THREE.Quaternion;
  knee: THREE.Vector3; // which way it points
  toe: number; // radians the toes are bent up
  aloft: boolean; // swung out before him: it is brought within the leg's reach, and does not draw his hips down (playerFooting.ts)
}

export const ARMS = ['clavR', 'armR', 'elbowR', 'handR', 'clavL', 'armL', 'elbowL', 'handL', 'hold'] as const; // (the last goes with the right hand: how the weapon is turned in it, weaponHold.ts)
export const LEGS = [['legR', 'kneeR', 'footR', 'toeR', 'skirtR'], ['legL', 'kneeL', 'footL', 'toeL', 'skirtL']] as const;
const [ARM_TRACK, LEG_TRACK] = [ARMS.map((n) => TRACK[n]), LEGS.map((l) => l.map((n) => TRACK[n]))];
/** What a leg is read from (`legOf`), the pelvis with it. */
export const LEG_JOINTS = LEGS.map((l) => [TRACK.body, ...l.slice(0, 4).map((n) => TRACK[n])]);

export interface BodyPose {
  hips: THREE.Vector3;
  body: THREE.Quaternion; // the pelvis, the waist, the ribs and the head, each turned from upright (not from the one it hangs on)
  torso: THREE.Quaternion;
  chest: THREE.Quaternion;
  head: THREE.Quaternion;
  arms: Float32Array; // ARMS' own turns (x, y, z, w), each from the one it hangs on
  legs: readonly [LegPose, LegPose]; // right, left
  lantern: THREE.Quaternion;
}

const newLeg = (): LegPose => ({ ankle: new THREE.Vector3(), foot: new THREE.Quaternion(), knee: new THREE.Vector3(0, 0, 1), toe: 0, aloft: false });
export const newBody = (): BodyPose => ({
  hips: new THREE.Vector3(0, HIP, 0), body: new THREE.Quaternion(), torso: new THREE.Quaternion(), chest: new THREE.Quaternion(), head: new THREE.Quaternion(),
  arms: new Float32Array(ARMS.length * 4), legs: [newLeg(), newLeg()], lantern: new THREE.Quaternion(),
});

export function copyLeg(from: LegPose, to: LegPose): LegPose {
  to.ankle.copy(from.ankle);
  to.foot.copy(from.foot);
  to.knee.copy(from.knee);
  to.toe = from.toe;
  to.aloft = from.aloft;
  return to;
}

/** `to` made the same as `from`. */
export function copyBody(from: BodyPose, to: BodyPose): BodyPose {
  to.hips.copy(from.hips);
  for (const k of ['body', 'torso', 'chest', 'head', 'lantern'] as const) to[k].copy(from[k]);
  to.arms.set(from.arms);
  from.legs.forEach((l, i) => copyLeg(l, to.legs[i]));
  return to;
}

const [qa, qb, qc] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const [va, vb, vc, vd] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const joint = (p: ClipPose, track: number, out: THREE.Quaternion): THREE.Quaternion => out.fromArray(p.q, track * 4).normalize(); // (a clip's numbers are of 32 bits)

/** One leg of a clip's pose, in the figure's frame. */
export function legOf(p: ClipPose, side: 0 | 1, out: LegPose): LegPose {
  const [leg, knee, foot, toe] = LEG_TRACK[side];
  joint(p, TRACK.body, qa);
  va.set(p.body[0], HIP + p.body[1], p.body[2]).add(vb.copy(HIPS[side]).applyQuaternion(qa));
  qa.multiply(joint(p, leg, qb));
  out.knee.set(0, 0, 1).applyQuaternion(qa);
  va.add(vb.set(0, -THIGH, 0).applyQuaternion(qa));
  qa.multiply(joint(p, knee, qb));
  out.ankle.copy(va).add(vb.set(0, -SHANK, 0).applyQuaternion(qa));
  out.foot.copy(qa).multiply(joint(p, foot, qb));
  joint(p, toe, qb);
  out.toe = -2 * Math.atan2(qb.x * Math.sign(qb.w || 1), Math.abs(qb.w));
  return out;
}

/** A clip's pose as a body. `legs` false leaves those as they are. */
export function bodyOf(p: ClipPose, out: BodyPose, legs = true): BodyPose {
  out.hips.set(p.body[0], HIP + p.body[1], p.body[2]);
  joint(p, TRACK.body, out.body);
  out.torso.copy(out.body).multiply(joint(p, TRACK.torso, qb));
  out.chest.copy(out.torso).multiply(joint(p, TRACK.chest, qb));
  out.head.copy(out.chest).multiply(joint(p, TRACK.head, qb));
  ARM_TRACK.forEach((t, i) => out.arms.set(p.q.subarray(t * 4, t * 4 + 4), i * 4));
  joint(p, TRACK.lantern, out.lantern);
  if (legs) for (const s of [0, 1] as const) legOf(p, s, out.legs[s]);
  return out;
}

/** The body a figure is in now, read back from his joints (what `setBody` made of one). `legs` false leaves those as they are. */
export function bodyNow(f: Figure, out: BodyPose, legs = true): BodyPose {
  out.hips.copy(f.body.position);
  out.body.copy(f.body.quaternion);
  out.torso.copy(out.body).multiply(f.torso.quaternion);
  out.chest.copy(out.torso).multiply(f.chest!.quaternion);
  out.head.copy(out.chest).multiply(f.head.quaternion);
  ARMS.forEach((n, i) => f[n]!.quaternion.toArray(out.arms, i * 4));
  if (f.lantern) out.lantern.copy(f.lantern.quaternion);
  if (legs) for (const s of [0, 1] as const) legNow(f, out, s);
  return out;
}

function legNow(f: Figure, b: BodyPose, s: 0 | 1): void {
  const [leg, knee, foot, toe] = s ? [f.legL, f.kneeL, f.footL, f.toeL] : [f.legR, f.kneeR, f.footR, f.toeR];
  const out = b.legs[s];
  va.copy(HIPS[s]).applyQuaternion(b.body).add(b.hips);
  qa.copy(b.body).multiply(leg.quaternion);
  out.knee.set(0, 0, 1).applyQuaternion(qa);
  va.add(vb.set(0, -THIGH, 0).applyQuaternion(qa));
  qa.multiply(knee.quaternion);
  out.ankle.copy(va).add(vb.set(0, -SHANK, 0).applyQuaternion(qa));
  out.foot.copy(qa).multiply(foot.quaternion);
  out.toe = toe ? -2 * Math.atan2(toe.quaternion.x * Math.sign(toe.quaternion.w || 1), Math.abs(toe.quaternion.w)) : 0;
}

/** `a`'s arms toward `b`'s by `k`, and what is in his hand: both, or one (0 the right, 1 the left). Each upper arm and each hand goes as an arm does (armMix.ts). */
export function mixArms(a: BodyPose, b: BodyPose, k: number, side?: 0 | 1): void {
  for (let i = 0; i < ARMS.length; i++) {
    if (side !== undefined && side !== (i >= 4 && i < 8 ? 1 : 0)) continue;
    qa.fromArray(a.arms, i * 4).normalize();
    qb.fromArray(b.arms, i * 4).normalize();
    const part = i < 8 ? i % 4 : 0;
    (part === 1 ? mixUpperArm(qa, qb, k) : part === 3 ? mixWrist(qa, qb, k) : qa.slerp(qb, k)).toArray(a.arms, i * 4);
  }
}

export function mixLeg(a: LegPose, b: LegPose, k: number): void {
  a.ankle.lerp(b.ankle, k);
  a.foot.slerp(b.foot, k);
  a.knee.lerp(b.knee, k).normalize();
  a.toe = lerp(a.toe, b.toe, k);
}

/** His ribs, head and arms of `a` toward those of `b` by `k`, the waist between the pelvis he has and the ribs he comes to. */
export function mixUpper(a: BodyPose, b: BodyPose, k: number): BodyPose {
  if (k <= 0) return a;
  a.chest.slerp(b.chest, k);
  a.head.slerp(b.head, k);
  a.torso.slerp(qa.copy(a.body).slerp(a.chest, 0.55), k);
  mixArms(a, b, k);
  return a;
}

/** `a` eased toward `b` by `k`: `low` is the pelvis's and the legs' share where it is another than the rest of him has. */
export function mixBody(a: BodyPose, b: BodyPose, k: number, low = k): BodyPose {
  a.hips.lerp(b.hips, low);
  a.body.slerp(b.body, low);
  a.torso.slerp(b.torso, k);
  a.chest.slerp(b.chest, k);
  a.head.slerp(b.head, k);
  mixArms(a, b, k);
  a.lantern.slerp(b.lantern, k);
  mixLeg(a.legs[0], b.legs[0], low);
  mixLeg(a.legs[1], b.legs[1], low);
  return a;
}

/** One stance going over to another by `k` (`upper`: the share of it above his waist; `left`: his left arm's, where that has something to do first): the boots are not slid, the right is picked up and set down in the first half, the left in the second. */
export function stepInto(a: BodyPose, b: BodyPose, k: number, upper = smoothstep(k, 0, 1), left = upper): BodyPose {
  if (k <= 0 && upper <= 0) return a;
  const low = smoothstep(k, 0, 1);
  a.hips.lerp(b.hips, low);
  a.body.slerp(b.body, low);
  a.torso.slerp(b.torso, upper);
  a.chest.slerp(b.chest, upper);
  a.head.slerp(b.head, upper);
  mixArms(a, b, upper, 0);
  mixArms(a, b, left, 1);
  a.lantern.slerp(b.lantern, upper);
  for (const s of [0, 1] as const) {
    const u = s ? smoothstep(k, 0.44, 1) : smoothstep(k, 0, 0.56);
    const far = Math.min(1, a.legs[s].ankle.distanceTo(b.legs[s].ankle) / 0.25);
    mixLeg(a.legs[s], b.legs[s], u);
    a.legs[s].ankle.y += 0.24 * u * (1 - u) * far;
  }
  return a;
}

const UP = new THREE.Vector3(0, 1, 0);

/** The whole of him turned about the upright through his root, radians toward his left. */
export function turnBody(b: BodyPose, yaw: number): BodyPose {
  if (!yaw) return b;
  qa.setFromAxisAngle(UP, yaw);
  b.hips.applyQuaternion(qa);
  for (const q of [b.body, b.torso, b.chest, b.head]) q.premultiply(qa);
  for (const l of b.legs) (l.ankle.applyQuaternion(qa), l.knee.applyQuaternion(qa), l.foot.premultiply(qa));
  return b;
}

/** How high the lowest corner of a boot is over the floor a clip is made on. */
export function clearanceOf(l: LegPose): number {
  return Math.min(va.copy(BALL).applyQuaternion(l.foot).y, vb.copy(HEEL).applyQuaternion(l.foot).y) + l.ankle.y - BOOT.ground;
}

/** A slope under a boot, radians; given up at a step or a ledge. */
const grade = (rise: number): number => Math.atan2(rise, 0.14) * (1 - smoothstep(Math.abs(rise), 0.05, 0.1));
const [X, Z] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)];

/** How he takes a hill as he goes, for each metre it rises in one: how far his hips keep back from his boots (and forward, going down), how far they are let down, metres, and how far he leans into it, radians. */
export const HILL = { back: 0.34, sink: 0.12, lean: 0.36, most: 0.45 } as const;

/** His hips and his back as the hill under him asks of a man going `side` (to his left) and `ahead`, `go` of the way into his stride. */
function climb(b: BodyPose, ground: Ground, go: number, side: number, ahead: number): void {
  const slope = (x: number, z: number): number => clamp((ground(x, z) - ground(-x, -z)) / 0.8, -HILL.most, HILL.most);
  const [gx, gz] = [slope(0.4, 0), slope(0, 0.4)];
  const rise = gx * side + gz * ahead;
  if (Math.abs(rise) < 1e-3) return;
  b.hips.x -= go * HILL.back * rise * side;
  b.hips.z -= go * HILL.back * rise * ahead;
  b.hips.y -= go * HILL.sink * Math.abs(rise);
  qa.setFromAxisAngle(va.set(ahead, 0, -side), go * HILL.lean * rise * (rise > 0 ? 1 : 0.6)); // over toward the way he goes, uphill; back from it, down
  for (const q of [b.torso, b.chest]) q.premultiply(qa);
  b.head.premultiply(qb.identity().slerp(qa, 0.4));
}

/** A boot on its ball let up at the heel by as much as its leg is short by (the ball stays where it is); what the leg still lacks. */
function heelUp(l: LegPose, short: number): number {
  const pitch = Math.asin(clamp(-va.set(0, 0, 1).applyQuaternion(l.foot).y, -1, 1));
  const [r, a0] = [Math.hypot(BOOT.sole, BOOT.ball), Math.atan2(BOOT.sole, BOOT.ball)];
  const now = r * Math.sin(a0 + pitch);
  const most = Math.max(pitch, BOOT.bend);
  const to = Math.min(Math.asin(clamp((now + short) / r, -1, 1)) - a0, most);
  if (!(to > pitch)) return short;
  va.copy(BALL).applyQuaternion(l.foot).add(l.ankle);
  l.foot.multiply(qa.setFromAxisAngle(X, to - pitch));
  l.ankle.copy(va).sub(vb.copy(BALL).applyQuaternion(l.foot));
  l.toe = Math.max(l.toe, Math.min(BOOT.bend, to));
  return short - (r * Math.sin(a0 + to) - now);
}

/** A boot that stands is let up at the heel by `by` radians more, the ball of it staying where it is. */
export function liftHeel(l: LegPose, by: number): void {
  if (!(by > 0)) return;
  va.copy(BALL).applyQuaternion(l.foot).add(l.ankle);
  l.foot.multiply(qa.setFromAxisAngle(X, by));
  l.ankle.copy(va).sub(vb.copy(BALL).applyQuaternion(l.foot));
  l.toe = Math.min(BOOT.bend, l.toe + by);
}

const LEAVES = 0.04;

/** Metres a leg lacks to reach its boot. */
function lacks(b: BodyPose, s: 0 | 1): number {
  const l = b.legs[s];
  vc.copy(HIPS[s]).applyQuaternion(b.body).add(b.hips);
  const flat = (vc.x - l.ankle.x) ** 2 + (vc.z - l.ankle.z) ** 2;
  return vc.y - l.ankle.y - Math.sqrt(Math.max(REACH * REACH - flat, 0.04));
}

/**
 * The lie of the land put under his boots: each stands on the ground where it is and lies along the slope there, as much as it is down; the pelvis goes down with two boots that both
 * stand lower than he does, and as far as the longer leg asks once its heel is up. `go` of the way into a stride, he takes a hill as a walker does.
 */
export function layBoots(b: BodyPose, ground?: Ground, go = 0, side = 0, ahead = 1): void {
  if (ground) {
    if (go > 0) climb(b, ground, go, side, ahead);
    let [low, high] = [Infinity, -Infinity];
    for (const l of b.legs) {
      const clear = clearanceOf(l);
      const down = 1 - smoothstep(clear, 0, 0.08);
      const { x, z } = l.ankle;
      const h = ground(x, z);
      va.set(0, 0, 1).applyQuaternion(l.foot);
      const m = Math.hypot(va.x, va.z) || 1;
      const [s, c] = [va.x / m, va.z / m];
      const incline = down * grade(ground(x + s * 0.14, z + c * 0.14) - h);
      const bank = down * grade(ground(x + c * 0.14, z - s * 0.14) - h);
      if (incline || bank) {
        qa.setFromAxisAngle(X, -incline).multiply(qb.setFromAxisAngle(Z, bank)); // in the boot's own heading...
        qb.set(0, Math.sin(Math.atan2(s, c) / 2), 0, Math.cos(Math.atan2(s, c) / 2));
        l.foot.premultiply(qc.copy(qb).multiply(qa).multiply(qb.invert())); // ...turned to it
      }
      let rise = -Infinity;
      for (const corner of [BALL, HEEL]) {
        va.copy(corner).applyQuaternion(l.foot).add(l.ankle);
        rise = Math.max(rise, (incline || bank || h ? ground(va.x, va.z) : 0) - va.y);
      }
      l.ankle.y += rise + clear + BOOT.ground;
      low = Math.min(low, h);
      high = Math.max(high, h);
    }
    b.hips.y += clamp(0, low, high);
  }
  reachBoots(b, !!ground, go);
}

/** A boot in the air brought as near as the leg reaches: how far it was moved, in the figure's frame (null: it is near enough). */
export function reachIn(b: BodyPose, s: 0 | 1): THREE.Vector3 | null {
  const short = lacks(b, s);
  if (short <= 0) return null;
  vc.copy(HIPS[s]).applyQuaternion(b.body).add(b.hips).sub(b.legs[s].ankle).setLength(short);
  b.legs[s].ankle.add(vc);
  return vc;
}

/** How far a boot that stands draws the pelvis down, once its heel is up (which is written into the leg). */
function draws(b: BodyPose, s: 0 | 1, grounded: boolean, go: number): number {
  const short = lacks(b, s);
  if (short <= 1e-4 || !grounded) return short;
  heelUp(b.legs[s], short);
  const tiptoe = Math.asin(clamp(-va.set(0, 0, 1).applyQuaternion(b.legs[s].foot).y, -1, 1));
  return lacks(b, s) - go * LEAVES * smoothstep(tiptoe, 0.6, 1); // (a boot up on its toe behind him leaves the ground a little sooner, sooner than it would draw his hips down)
}

const asWas = newLeg();
/** The same, and the leg left as it is: how far a boot that is held where it stands would draw his hips down as he goes on (playerFooting.ts). */
export function strains(b: BodyPose, s: 0 | 1): number {
  copyLeg(b.legs[s], asWas);
  const down = draws(b, s, true, 1);
  copyLeg(asWas, b.legs[s]);
  return Math.max(0, down);
}

/** The pelvis let down as far as the longer leg asks to reach its boot, once its heel is up (`grounded`: he stands on something); a boot in the air is brought nearer, and does not draw him down. */
export function reachBoots(b: BodyPose, grounded: boolean, go = 0): void {
  let need = 0;
  for (const s of [0, 1] as const) {
    if (b.legs[s].aloft) reachIn(b, s);
    else need = Math.max(need, draws(b, s, grounded, go));
  }
  b.hips.y -= need;
}

const [M, bx, by, bz] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

/** The turn whose -y is `down` and whose +z leans toward `ahead`. */
function look(down: THREE.Vector3, ahead: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion {
  by.copy(down).normalize().negate();
  bz.copy(ahead).addScaledVector(by, -ahead.dot(by));
  if (bz.lengthSq() < 1e-8) bz.set(0, 0, 1).addScaledVector(by, -by.z);
  bz.normalize();
  bx.crossVectors(by, bz);
  return out.setFromRotationMatrix(M.makeBasis(bx, by, bz));
}

/** A leg's joints from where its boot stands: the turns of the thigh (from upright), the knee's bend and the boot (from its shin), written into the figure. */
function setLeg(f: Figure, b: BodyPose, s: 0 | 1): void {
  const l = b.legs[s];
  const [leg, knee, foot, toe] = s ? [f.legL, f.kneeL, f.footL, f.toeL] : [f.legR, f.kneeR, f.footR, f.toeR];
  const hip = va.copy(HIPS[s]).applyQuaternion(b.body).add(b.hips);
  const way = vb.copy(l.ankle).sub(hip);
  const d = clamp(way.length(), 0.12, REACH);
  way.normalize();
  const pole = vc.copy(l.knee).addScaledVector(way, -l.knee.dot(way));
  if (pole.lengthSq() < 1e-8) pole.set(0, 0, 1).addScaledVector(way, -way.z);
  pole.normalize();
  const cos = clamp((THIGH * THIGH + d * d - SHANK * SHANK) / (2 * THIGH * d), -1, 1);
  const down = vd.copy(way).multiplyScalar(cos).addScaledVector(pole, Math.sqrt(1 - cos * cos));
  const bend = Math.PI - Math.acos(clamp((THIGH * THIGH + SHANK * SHANK - d * d) / (2 * THIGH * SHANK), -1, 1));
  look(down, pole, qa); // the thigh
  leg.quaternion.copy(b.body).invert().multiply(qa);
  knee.quaternion.setFromAxisAngle(X, bend);
  foot.quaternion.copy(qa.multiply(knee.quaternion)).invert().multiply(l.foot);
  toe?.quaternion.setFromAxisAngle(X, -l.toe);
  const { x, w } = leg.quaternion;
  f.skirt[s]?.quaternion.setFromAxisAngle(X, 0.9 * 2 * Math.atan2(x * Math.sign(w || 1), Math.abs(w)));
}

/** The figure's joints, solved from a body. */
export function setBody(f: Figure, b: BodyPose): void {
  f.body.position.copy(b.hips);
  f.body.quaternion.copy(b.body);
  setUpper(f, b);
  f.lantern?.quaternion.copy(b.lantern);
  setLegs(f, b);
}

/** His waist, ribs, head and arms alone, on the pelvis the figure has. */
export function setUpper(f: Figure, b: BodyPose): void {
  f.torso.quaternion.copy(b.body).invert().multiply(b.torso);
  f.chest!.quaternion.copy(b.torso).invert().multiply(b.chest);
  f.head.quaternion.copy(b.chest).invert().multiply(b.head);
  ARMS.forEach((n, i) => f[n]!.quaternion.fromArray(b.arms, i * 4).normalize());
}

/** His legs alone, from where his hips are to where his boots stand. */
export function setLegs(f: Figure, b: BodyPose): void {
  setLeg(f, b, 0);
  setLeg(f, b, 1);
}
