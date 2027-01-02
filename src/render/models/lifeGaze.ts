/**
 * Where a small life looks (2026-12-31): its clip turns its head this way and that, and when somebody comes near enough to matter, its neck and then
 * its head go round after them. A cat's glides; a bird's goes in quick jerks, and is quite still between them. No Three.js.
 */

import type { CreatureModel } from './modelFormat';
import { createPose, mixBones, sampleClip, type Pose } from './modelPose';

const NECK = 0.4; // the share of the turn its neck takes; its head has the rest
const HELD = 0.85; // how much of its clip's own turning of the head it leaves off while it looks at somebody

export interface Gaze {
  yaw: number; // where its head is, from straight ahead (radians)
  pitch: number;
  heed: number; // 0..1: how far it looks at somebody, and not at what its clip would
  toYaw: number; // where it is going
  toPitch: number;
  next: number; // when a bird looks again
}

export const createGaze = (): Gaze => ({ yaw: 0, pitch: 0, heed: 0, toYaw: 0, toPitch: 0, next: 0 });

export interface Watch {
  most: number; // radians its head goes round to either side at the most
  jerks: boolean; // as a bird's
}

/** Goes on looking: `at` is where somebody is, from straight ahead and from the level; none, if nobody is there or they are not worth it. */
export function follow(g: Gaze, at: { yaw: number; pitch: number } | undefined, w: Watch, dt: number, t: number, seed: number): void {
  const seen = at && Math.abs(at.yaw) < w.most + 0.35 ? at : undefined; // (past its shoulder it lets them go)
  g.heed += ((seen ? 1 : 0) - g.heed) * Math.min(1, dt * (w.jerks ? 9 : 3));
  if (seen && (!w.jerks || t > g.next || Math.abs(seen.yaw - g.toYaw) > 0.3)) {
    g.toYaw = Math.max(-w.most, Math.min(w.most, seen.yaw));
    g.toPitch = Math.max(-0.7, Math.min(0.6, seen.pitch));
    g.next = t + 0.4 + 0.9 * ((seed * 13.7 + t * 0.618) % 1);
  }
  const k = Math.min(1, dt * (w.jerks ? 16 : 3.6));
  g.yaw += (g.toYaw - g.yaw) * k;
  g.pitch += (g.toPitch - g.pitch) * k;
}

type Q = [number, number, number, number];
const by = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const back = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
const rotOf = (pose: Pose, bone: number): Q => [pose.rot[bone * 4], pose.rot[bone * 4 + 1], pose.rot[bone * 4 + 2], pose.rot[bone * 4 + 3]];

/** How a bone stands in the body's own frame: its turn and all its parents'. */
function standing(model: CreatureModel, pose: Pose, bone: number): Q {
  let q: Q = [0, 0, 0, 1];
  for (let b = bone; b >= 0; b = model.bones[b].parent) q = by(rotOf(pose, b), q);
  return q;
}

/** Turns a bone by `yaw` about the body's upright and `pitch` up. */
function turnBone(model: CreatureModel, pose: Pose, bone: number, yaw: number, pitch: number): void {
  const parent = model.bones[bone].parent;
  const up = parent < 0 ? ([0, 0, 0, 1] as Q) : standing(model, pose, parent);
  const turn = by([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], [Math.sin(-pitch / 2), 0, 0, Math.cos(pitch / 2)]);
  pose.rot.set(by(by(by(back(up), turn), up), rotOf(pose, bone)), bone * 4);
}

/** The bones a model looks with, and how each of its clips holds them as it begins. */
export interface Neck {
  readonly bones: readonly number[];
  readonly held: ReadonlyMap<string, Pose>;
  readonly jaw: number;
}

export function neckOf(model: CreatureModel): Neck {
  const at = (name: string): number => model.bones.findIndex((b) => b.name === name);
  const held = new Map<string, Pose>();
  for (const clip of model.clips.values()) {
    const pose = createPose(model.bones.length);
    sampleClip(clip, 0, pose);
    held.set(clip.name, pose);
  }
  return { bones: ['neck', 'head'].map(at).filter((b) => b >= 0), held, jaw: at('jaw') };
}

/** Lays where it looks over the pose of its clip `name`. */
export function lookPose(model: CreatureModel, n: Neck, pose: Pose, g: Gaze, name: string): void {
  if (g.heed < 0.01 || !n.bones.length) return;
  const held = n.held.get(name);
  if (held) mixBones(pose, held, g.heed * HELD, pose, n.bones);
  const [yaw, pitch] = [g.yaw * g.heed, g.pitch * g.heed];
  if (n.bones.length === 1) return turnBone(model, pose, n.bones[0], yaw, pitch);
  turnBone(model, pose, n.bones[0], yaw * NECK, pitch * NECK);
  turnBone(model, pose, n.bones[1], yaw * (1 - NECK), pitch * (1 - NECK));
}

const GAPE = 0.42; // radians its jaw drops as it cries

/** Opens its mouth, `open` (0..1) of the way. */
export function gape(n: Neck, pose: Pose, open: number): void {
  if (n.jaw < 0 || open <= 0) return;
  const half = (GAPE * open) / 2;
  pose.rot.set(by(rotOf(pose, n.jaw), [Math.sin(half), 0, 0, Math.cos(half)]), n.jaw * 4);
}
