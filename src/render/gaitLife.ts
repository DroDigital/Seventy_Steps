/**
 * The investigator's weight as he goes (2026-11-28; numbers and why in data/gaitTuning.ts). Laid over his carried pose, after it is made
 * and eased, as a blow's rocking is (hitReact.ts): a spring that leans him the way his speed changes (forward into a start, back from a
 * stop, inward on a turn, aside into a strafe), kept in the world's frame so it stays where it was thrown while his feet turn under it;
 * a second that leaves his shoulders behind a turn of the feet and brings them round after, the head sooner; and over the stride the
 * shoulders rocking and the chest giving at each heel, a little differently every time, with the head and the free arm wandering. Only
 * while he is carried (no move, no kneel, no ride, no scene): the clips of his moves are as they were keyed. The lantern at his belt is
 * swung from how its pivot truly moves (lanternSwing.ts), so it answers all of this. Render only; turns joints by quaternion (docs/PLAYER.md).
 */

import { wrapAngle } from '../core/geom';
import { GAIT_LIFE } from '../data/gaitTuning';
import type { Figure } from './figures';
import { blendAt } from './gait';

export interface GaitLife {
  lean: { x: number; z: number; vx: number; vz: number }; // radians toward the world's +x and +z, and how fast each changes
  twist: number; // radians the shoulders are turned from the feet (positive: to his left, as yaw grows)
  twistV: number;
  vx: number; // the body's velocity when last seen, m/s
  vz: number;
  yaw: number;
  seen: boolean;
  weight: number; // 0..1: how much of it is laid on (none in a move)
}

export const newGaitLife = (): GaitLife => ({ lean: { x: 0, z: 0, vx: 0, vz: 0 }, twist: 0, twistV: 0, vx: 0, vz: 0, yaw: 0, seen: false, weight: 0 });

/**
 * `dt` seconds on: the body now goes at (`vx`, `vz`) m/s over the ground and faces `yaw`; `carried` says whether the carried gait is what is
 * drawn (else nothing is taken up: the springs only come to rest).
 */
export function stepGaitLife(s: GaitLife, dt: number, vx: number, vz: number, yaw: number, carried: boolean): void {
  const { lean: L, twist: T } = GAIT_LIFE;
  if (!(dt > 0) || !Number.isFinite(vx + vz + yaw)) return;
  const journey = Math.hypot(vx, vz) > L.journey || Math.hypot(s.vx, s.vz) > L.journey;
  if (s.seen && carried && !journey) {
    s.lean.vx += L.push * (vx - s.vx);
    s.lean.vz += L.push * (vz - s.vz);
    const turned = wrapAngle(yaw - s.yaw);
    if (Math.abs(turned) < T.snap) s.twist = Math.min(T.most, Math.max(-T.most, s.twist - T.share * turned));
  }
  [s.vx, s.vz, s.yaw, s.seen] = [vx, vz, yaw, true];
  const n = Math.min(24, Math.ceil(Math.min(dt, 0.2) / GAIT_LIFE.step));
  const h = Math.min(dt, 0.2) / n;
  const [w, wt] = [2 * Math.PI * L.freq, 2 * Math.PI * T.freq];
  for (let i = 0; i < n; i++) {
    s.lean.vx += (-w * w * s.lean.x - 2 * L.damping * w * s.lean.vx) * h;
    s.lean.vz += (-w * w * s.lean.z - 2 * L.damping * w * s.lean.vz) * h;
    s.lean.x += s.lean.vx * h;
    s.lean.z += s.lean.vz * h;
    s.twistV += (-wt * wt * s.twist - 2 * T.damping * wt * s.twistV) * h;
    s.twist = Math.min(T.most, Math.max(-T.most, s.twist + s.twistV * h));
  }
  s.weight += ((carried ? 1 : 0) - s.weight) * Math.min(1, dt * GAIT_LIFE.ease);
  if (!carried && s.weight < 0.002) s.weight = 0;
}

/** The lean in his own frame, softly held under the most: radians forward and toward his right (yaw 0 faces +z; his right is (−cos, sin)). */
export function leanOf(s: GaitLife, yaw: number): { ahead: number; right: number } {
  const L = GAIT_LIFE.lean;
  const m = Math.hypot(s.lean.x, s.lean.z);
  const k = m > 1e-6 ? (L.most * Math.tanh(m / L.most)) / m : 0;
  return { ahead: (s.lean.x * Math.sin(yaw) + s.lean.z * Math.cos(yaw)) * k, right: (-s.lean.x * Math.cos(yaw) + s.lean.z * Math.sin(yaw)) * k * L.side };
}

/** A slow wander in -1..1, one for each `k`, never in step with another. */
export const wander = (time: number, k: number): number => 0.6 * Math.sin(2 * Math.PI * (0.13 + 0.07 * k) * time + 1.7 * k) + 0.4 * Math.sin(2 * Math.PI * (0.29 + 0.05 * k) * time + 4.1 * k);

/** What the stride itself is given at `speed` (m/s) and `phase` (radians: the right heel strikes at 0): the shoulders' rock toward his right and the chest's give forward, radians. */
export function strideLife(speed: number, phase: number, time: number): { roll: number; nod: number; stride: number } {
  const S = GAIT_LIFE.stride;
  const b = blendAt(speed);
  const amp = (r: readonly [number, number], k: number): number => (r[0] + (r[1] - r[0]) * b.run) * b.stride * (1 + S.vary * wander(time, k));
  return { roll: amp(S.roll, 0) * Math.sin(phase + Math.PI / 2 - S.rollAt), nod: amp(S.nod, 1) * 0.5 * Math.cos(2 * phase - S.nodAt), stride: b.stride };
}

/** Lays it on the pose made: `yaw` the way he faces, `speed` and `phase` his stride's, `time` seconds. */
export function applyGaitLife(f: Figure, s: GaitLife, yaw: number, speed: number, phase: number, time: number): void {
  const k = s.weight;
  if (k < 0.002) return;
  const { lean: L, twist: T, stride: S, wander: W } = GAIT_LIFE;
  const { ahead, right } = leanOf(s, yaw);
  const life = strideLife(speed, phase, time);
  const go = 0.35 + 0.65 * life.stride; // (standing, he wanders less: the idle has its own listening)
  const pitch = (ahead * (1 - L.hips) + life.nod) * k;
  const roll = (right + life.roll) * k;
  const hips = ahead * L.hips * k;
  f.body.rotateX(hips); // the pelvis tips a little with him...
  f.legR.rotateX(-hips); // ...and the legs are turned back by as much, so the boots stay where the ground is
  f.legL.rotateX(-hips);
  f.torso.rotateY((s.twist + W.turn * wander(time, 2) * go) * k);
  f.torso.rotateX(pitch);
  f.torso.rotateZ(roll);
  f.head.rotateY((-s.twist * T.head + W.look * wander(time, 3) * go) * k);
  f.head.rotateX((-(ahead * (1 - L.hips)) * L.head - life.nod * S.head + W.up * wander(time, 4) * go) * k);
  f.head.rotateZ(-(right * L.head + life.roll * S.head) * k);
  f.armL.rotateX(W.arm * wander(time, 5) * life.stride * k); // the free arm swings a little more, a little less
}
