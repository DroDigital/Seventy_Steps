/**
 * What the walk of a K'n-yan ghost has over the living one's (2026-12-31; data/wondersFar.ts DISPERSED.gait). The dweller's own walk was made for somebody with a sword in hand: the legs stride and the robe
 * swings after them, and from the waist up hardly a degree of it turns. Here the shoulders go against the legs and the arms with them, the head stays behind and settles against both, and looks about
 * it slowly; each on a spring of its own, so that a start or a halt runs up the body and dies out in it. Laid over the pose the creature's player gives. Pure: no Three.js.
 */

import type { DISPERSED } from '../../data/wondersFar';
import type { CreatureModel } from '../models/modelFormat';
import { copyPose, createPose, type Pose } from '../models/modelPose';

export type GaitDef = typeof DISPERSED.gait;

interface Spring { at: number; v: number }

/** Towards `to`, `quick` radians a second of its own, a little past it and back. */
function follow(s: Spring, to: number, quick: number, dt: number): number {
  const steps = Math.max(1, Math.ceil(dt * 90));
  const h = dt / steps;
  for (let k = 0; k < steps; k++) {
    s.v += (quick * quick * (to - s.at) - 1.1 * quick * s.v) * h;
    s.at += s.v * h;
  }
  return s.at;
}

/** Turns bone `b` of `pose` by small angles about its own x, y and z, over what it has. */
function turn(pose: Pose, b: number, x: number, y: number, z: number): void {
  if (b < 0) return;
  const [ax, ay, az] = [x / 2, y / 2, z / 2];
  const aw = Math.sqrt(Math.max(0, 1 - ax * ax - ay * ay - az * az));
  const o = b * 4;
  const r = pose.rot;
  const [bx, by, bz, bw] = [r[o]!, r[o + 1]!, r[o + 2]!, r[o + 3]!];
  r[o] = aw * bx + ax * bw + ay * bz - az * by;
  r[o + 1] = aw * by - ax * bz + ay * bw + az * bx;
  r[o + 2] = aw * bz + ax * by - ay * bx + az * bw;
  r[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** The pose to draw in place of `pose`, `dt` seconds on. The answer is one thing, written over at the next asking. */
export type Gait = (pose: Pose, dt: number, time: number, seed: number) => Pose;

export function createGait(model: CreatureModel, def: GaitDef): Gait {
  const bone = (name: string): number => model.bones.findIndex((b) => b.name === name);
  const [thighL, thighR, spine, chest, neck, head, armL, armR] = ['thighL', 'thighR', 'spine', 'chest', 'neck', 'head', 'armL', 'armR'].map(bone) as [number, number, number, number, number, number, number, number];
  const own = createPose(model.bones.length);
  const springs = Array.from({ length: 6 }, (): Spring => ({ at: 0, v: 0 }));
  /** How far a thigh is swung, radians: below 0 forward. */
  const swing = (pose: Pose, b: number): number => 2 * Math.atan2(pose.rot[b * 4]!, pose.rot[b * 4 + 3]!);
  return (pose, dt, time, seed) => {
    copyPose(pose, own);
    const stride = swing(pose, thighL) - swing(pose, thighR);
    const [yaw, roll, late, nod, left, right] = springs as [Spring, Spring, Spring, Spring, Spring, Spring];
    const shoulders = follow(yaw, -def.shoulders * stride, 9, dt); // (the left leg before, the left shoulder behind)
    const lean = follow(roll, def.lean * stride, 7, dt);
    const s = seed * 50;
    const about = def.gaze * (0.62 * Math.sin(time * 0.37 + s) + 0.38 * Math.sin(time * 0.83 + s * 1.7));
    const face = follow(late, about - 0.85 * shoulders, 5.5, dt); // the head stays where it looked, and comes after
    const down = follow(nod, def.nod * Math.abs(stride), 8, dt);
    turn(own, spine, 0, 0.4 * shoulders, 0.5 * lean);
    turn(own, chest, 0.4 * down, 0.6 * shoulders, 0.5 * lean);
    turn(own, neck, 0.3 * down, 0.4 * face, -0.3 * lean);
    turn(own, head, -0.5 * down, 0.6 * face, -0.45 * lean);
    turn(own, armL, follow(left, -def.arms * 0.5 * stride, 7, dt), 0, 0);
    turn(own, armR, follow(right, def.arms * stride, 7, dt), 0, 0);
    return own;
  };
}
