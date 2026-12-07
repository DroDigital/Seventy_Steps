/**
 * Whether two creatures' clips are the same clip (docs/CREATURE_MODELS.md §8: "no two creatures' clips are the same tracks, a
 * mirror or a scaled copy"). Each clip is read at a fixed number of moments through its length (so one played faster or slower is
 * still itself), bone by bone by the bones' names; a mirror is tried by trading left for right and reflecting each rotation.
 */

import type { CreatureModel, ModelClip } from '../src/render/models/modelFormat';
import { createPose, sampleClip } from '../src/render/models/modelPose';

const MOMENTS = 24;
export const SAME_WITHIN = 3 * Math.PI / 180; // a mean difference of each bone's rotation under this is the same motion

const other = (name: string): string => (/[LR]$/.test(name) ? name.slice(0, -1) + (name.endsWith('L') ? 'R' : 'L') : name);

/** Each clip's motion, read once (2026-12-07: every pair read both afresh, past four minutes once there were thirty models). */
const READ = [new WeakMap<ModelClip, Map<string, Float32Array>>(), new WeakMap<ModelClip, Map<string, Float32Array>>()];
function motion(model: CreatureModel, clip: ModelClip, mirror: boolean): Map<string, Float32Array> {
  const kept = READ[mirror ? 1 : 0];
  if (!kept.has(clip)) kept.set(clip, motionOf(model, clip, mirror));
  return kept.get(clip)!;
}

/** Each moving bone's rotation at each moment, by name: only bones the clip turns from its own first moment (a body family's shared rest is not a likeness). */
function motionOf(model: CreatureModel, clip: ModelClip, mirror: boolean): Map<string, Float32Array> {
  const pose = createPose(model.bones.length);
  const out = new Map<string, Float32Array>();
  for (const b of model.bones) out.set(mirror ? other(b.name) : b.name, new Float32Array(MOMENTS * 4));
  for (let m = 0; m < MOMENTS; m++) {
    sampleClip(clip, (m / (MOMENTS - 1)) * clip.frames * (clip.loop ? (MOMENTS - 1) / MOMENTS : 1), pose);
    model.bones.forEach((b, i) => {
      const q = out.get(mirror ? other(b.name) : b.name)!;
      const s = mirror ? -1 : 1; // across the body's middle: a turn about y or z is turned the other way
      q.set([pose.rot[i * 4], s * pose.rot[i * 4 + 1], s * pose.rot[i * 4 + 2], pose.rot[i * 4 + 3]], m * 4);
    });
  }
  return out;
}

const angle = (a: Float32Array, b: Float32Array, at: number): number => 2 * Math.acos(Math.min(1, Math.abs(a[at] * b[at] + a[at + 1] * b[at + 1] + a[at + 2] * b[at + 2] + a[at + 3] * b[at + 3])));

/** The mean difference, in radians, between two clips over the bones both have that either moves; Infinity if they share no moving bone. */
export function clipDistance(am: CreatureModel, a: ModelClip, bm: CreatureModel, b: ModelClip, mirror = false): number {
  const [ma, mb] = [motion(am, a, false), motion(bm, b, mirror)];
  let [sum, count] = [0, 0];
  for (const [name, qa] of ma) {
    const qb = mb.get(name);
    if (!qb) continue;
    let moves = 0;
    for (let m = 1; m < MOMENTS; m++) moves = Math.max(moves, angle(qa, qa.subarray(m * 4, m * 4 + 4), 0), angle(qb, qb.subarray(m * 4, m * 4 + 4), 0));
    if (moves < 0.02) continue;
    for (let m = 0; m < MOMENTS; m++) sum += angle(qa, qb, m * 4);
    count += MOMENTS;
  }
  return count ? sum / count : Infinity;
}

/** The same tracks, a mirror of them, or either at another pace. */
export const sameClip = (am: CreatureModel, a: ModelClip, bm: CreatureModel, b: ModelClip): boolean => Math.min(clipDistance(am, a, bm, b), clipDistance(am, a, bm, b, true)) < SAME_WITHIN;
