/**
 * How a body is put together where it is not made like a man (docs/BOSS_MOTION.md; 2026-12-28). Some of its bones are one thing though
 * they are several: a hoof, and the stalk of jelly it stands on. Whatever is done to one of such a set is done to all of it, as if it were
 * one bone, or the skin between them is drawn out like dough. And some of it is wood, that does not bend: what lands on the wing of a chair
 * is felt by the chair. And some is not of it at all, and only stands beside it. Read once from its data (`MotionRig.together`, `rigid`,
 * `apart`). Pure numbers, no Three.js.
 */

import type { MotionRig } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { massesOf } from './mass';
import { product, turnedBy, writeLocal, carryBone, type Lay, type Stand } from './stand';

export interface Made {
  sets: readonly (readonly number[])[]; // the bones that are one, the first of each set the one the others go with
  first: Int16Array; // by bone: the one it goes with (-1: it goes by itself)
  leads: Uint8Array; // by bone: whether others go with it
  stiff: Uint8Array; // by bone: whether it is wood
  apart: Uint8Array; // by bone: whether it stands by itself
  takes: Int16Array; // by bone: the one that a blow on it turns
  turns: Float32Array; // how hard each is to turn (mass.ts), a set of them together
  by: Float32Array; // how the first of the set in hand has been turned, from how its clip has it
}

export function madeOf(model: CreatureModel, rig: MotionRig = {}): Made {
  const n = model.bones.length;
  const [first, leads, stiff, apart] = [new Int16Array(n).fill(-1), new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)];
  const weighs = massesOf(model).turns;
  const sets: number[][] = [];
  for (const names of rig.together ?? []) {
    const all = model.bones.flatMap((b, i) => (names.test(b.name) ? [i] : []));
    const set = all.filter((b) => model.bones[b].parent === model.bones[all[0]].parent); // (what hangs from one of them goes with it as it is)
    if (set.length > 1) sets.push(set);
  }
  const turns = sets.length ? weighs.slice() : weighs;
  for (const [lead, ...others] of sets) {
    leads[lead] = 1;
    for (const b of others) {
      first[b] = lead;
      turns[lead] += weighs[b];
    }
  }
  if (rig.rigid) model.bones.forEach((b, i) => (stiff[i] = rig.rigid!.test(b.name) ? 1 : 0));
  if (rig.apart) model.bones.forEach((b, i) => (apart[i] = rig.apart!.test(b.name) ? 1 : 0));
  const takes = Int16Array.from(model.bones, (_, i) => {
    let b = i;
    while (stiff[b] && model.bones[b].parent >= 0) b = model.bones[b].parent;
    return first[b] < 0 ? b : first[b];
  });
  return { sets, first, leads, stiff, apart, takes, turns, by: new Float32Array(4) };
}

/** What is laid on any of a set is laid on the first of it: what they are all asked for once, and of what they are asked for apart the most. */
export function gather({ sets }: Made, { turn, bend }: Lay): void {
  for (const set of sets) for (const of of [turn, bend]) {
    let [x, y, z, all] = [0, 0, 0, 0];
    for (const b of set) {
      const o = b * 3;
      const much = of[o] * of[o] + of[o + 1] * of[o + 1] + of[o + 2] * of[o + 2];
      x += of[o] * much;
      y += of[o + 1] * much;
      z += of[o + 2] * much;
      all += much;
    }
    if (all < 1e-12) continue;
    const o = set[0] * 3;
    [of[o], of[o + 1], of[o + 2]] = [x / all, y / all, z / all];
  }
}

const D = new Float32Array(3);

/** Bone `i`, the first of a set, was turned from `q` (its turn as its clip had it). */
export function led({ by }: Made, stand: Stand, i: number, [x, y, z, w]: readonly [number, number, number, number]): void {
  const r = i * 4;
  product(by, 0, stand.q[r], stand.q[r + 1], stand.q[r + 2], stand.q[r + 3], -x, -y, -z, w);
}

/** Bone `i` goes with the first of its set, as if the two were one: turned as that is, about that one's joint. */
export function follow({ first, by }: Made, model: CreatureModel, pose: Pose, stand: Stand, i: number): void {
  const { p, q } = stand;
  const [r, o, f] = [i * 4, i * 3, first[i] * 3];
  const [x, y, z] = [p[o] - p[f], p[o + 1] - p[f + 1], p[o + 2] - p[f + 2]];
  if (Math.abs(x) + Math.abs(y) + Math.abs(z) > 1e-5) {
    turnedBy(by, 0, [x, y, z], D);
    carryBone(model, pose, stand, i, D[0] - x, D[1] - y, D[2] - z);
    for (let c = 0; c < 3; c++) p[o + c] = p[f + c] + D[c];
  }
  product(q, r, by[0], by[1], by[2], by[3], q[r], q[r + 1], q[r + 2], q[r + 3]);
  writeLocal(model, pose, stand, i);
}

/** Bone `i`, that stands by itself, is left where its clip has it (`clip`), whatever became of what bears it. */
export function standApart(model: CreatureModel, pose: Pose, clip: Stand, stand: Stand, i: number): void {
  const [r, o] = [i * 4, i * 3];
  const { p, q } = stand;
  carryBone(model, pose, stand, i, clip.p[o] - p[o], clip.p[o + 1] - p[o + 1], clip.p[o + 2] - p[o + 2]);
  for (let c = 0; c < 3; c++) p[o + c] = clip.p[o + c];
  for (let c = 0; c < 4; c++) q[r + c] = clip.q[r + c];
  writeLocal(model, pose, stand, i);
}
