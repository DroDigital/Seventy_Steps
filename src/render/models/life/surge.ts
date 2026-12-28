/**
 * A mass that goes the way it means to (docs/BOSS_MOTION.md). Its walk is made going ahead: a lip of it is thrown out before it, its
 * skirts run back along it; and the simulation takes it sideways and backward too, which was that same walk slid along the ground. Here
 * what the walk makes of each of its bones, against how it stands, is turned toward the way it goes, so it rolls to its left as it rolled
 * ahead. (Gone backward, its loop goes the other way round: pace.ts.) Pure numbers, no Three.js.
 */

import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip, type Pose } from '../modelPose';
import { product, turnOf, vectorOf } from './stand';

const BEATS = 24; // the points of its idle its standing shape is the middle of

export interface Surge {
  bones: readonly number[];
  rest: Pose; // how it stands
}

/** The bones of `model` that `named` names, and how each is as it stands: the middle of its idle. */
export function surgeOf(model: CreatureModel, idle: ModelClip, named: RegExp): Surge {
  const n = model.bones.length;
  const bones = model.bones.flatMap((b, i) => (named.test(b.name) ? [i] : []));
  const [rest, pose] = [createPose(n), createPose(n)];
  for (const v of [rest.rot, rest.pos, rest.scl]) v.fill(0);
  for (let k = 0; k < BEATS; k++) {
    sampleClip(idle, (k / BEATS) * idle.frames, pose);
    for (const b of bones) {
      const o = b * 4;
      let dot = 0;
      for (let c = 0; c < 4; c++) dot += rest.rot[o + c] * pose.rot[o + c];
      for (let c = 0; c < 4; c++) rest.rot[o + c] += dot < 0 ? -pose.rot[o + c] : pose.rot[o + c];
      for (let c = 0; c < 3; c++) {
        rest.pos[b * 3 + c] += pose.pos[b * 3 + c] / BEATS;
        rest.scl[b * 3 + c] += pose.scl[b * 3 + c] / BEATS;
      }
    }
  }
  for (const b of bones) {
    const o = b * 4;
    const long = Math.hypot(rest.rot[o], rest.rot[o + 1], rest.rot[o + 2], rest.rot[o + 3]) || 1;
    for (let c = 0; c < 4; c++) rest.rot[o + c] /= long;
  }
  return { bones, rest };
}

const D = new Float32Array(4);
const V = new Float32Array(3);

/** Turns what `pose` has of the walk by `path`, radians to its left, `amount` of the way. */
export function turnSurge(pose: Pose, { bones, rest }: Surge, path: number, amount: number): void {
  const by = path * amount;
  if (Math.abs(by) < 1e-3) return;
  const [cos, sin] = [Math.cos(by), Math.sin(by)];
  const { rot, pos, scl } = pose;
  for (const b of bones) {
    const [o, t] = [b * 4, b * 3];
    const [rx, ry, rz, rw] = [rest.rot[o], rest.rot[o + 1], rest.rot[o + 2], rest.rot[o + 3]];
    product(D, 0, rot[o], rot[o + 1], rot[o + 2], rot[o + 3], -rx, -ry, -rz, rw);
    vectorOf(D, 0, V, 0);
    turnOf(D, 0, V[0] * cos + V[2] * sin, V[1], V[2] * cos - V[0] * sin);
    product(rot, o, D[0], D[1], D[2], D[3], rx, ry, rz, rw);
    const [dx, dz] = [pos[t] - rest.pos[t], pos[t + 2] - rest.pos[t + 2]];
    pos[t] = rest.pos[t] + dx * cos + dz * sin;
    pos[t + 2] = rest.pos[t + 2] + dz * cos - dx * sin;
    const [wide, deep] = [scl[t] - rest.scl[t], scl[t + 2] - rest.scl[t + 2]];
    scl[t] = rest.scl[t] + wide * cos * cos + deep * sin * sin;
    scl[t + 2] = rest.scl[t + 2] + deep * cos * cos + wide * sin * sin;
  }
}
