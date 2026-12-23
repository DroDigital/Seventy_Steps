/**
 * Whether two creatures' clips are the same clip (docs/CREATURE_MODELS.md §8: "no two creatures' clips are the same tracks, a
 * mirror or a scaled copy"). Each clip is read at a fixed number of moments through its length (so one played faster or slower is
 * still itself), bone by bone by the bones' names; a mirror is tried by trading left for right and reflecting each rotation.
 */

import type { CreatureModel, ModelClip } from '../src/render/models/modelFormat';
import { createPose, sampleClip } from '../src/render/models/modelPose';

const MOMENTS = 24;
export const SAME_WITHIN = 3 * Math.PI / 180; // a mean difference of each bone's rotation under this is the same motion
/** The fewest moving bones two clips must share by name to be one motion (2026-12-08): two bodies of unlike kits that share a name or two, the Haunter's `root` and `hood` and a man's, are not one clip because those barely stir in both. */
const SHARED_LEAST = 3;

const other = (name: string): string => (/[LR]$/.test(name) ? name.slice(0, -1) + (name.endsWith('L') ? 'R' : 'L') : name);

/** Each clip's motion, read once (2026-12-07: every pair read both afresh, past four minutes once there were thirty models). */
interface Track { q: Float32Array; moves: number } // a bone's rotation at each moment, and the furthest it is turned from its first
const READ = [new WeakMap<ModelClip, Map<string, Track>>(), new WeakMap<ModelClip, Map<string, Track>>()];
function motion(model: CreatureModel, clip: ModelClip, mirror: boolean): Map<string, Track> {
  const kept = READ[mirror ? 1 : 0];
  if (!kept.has(clip)) kept.set(clip, motionOf(model, clip, mirror));
  return kept.get(clip)!;
}

/** Each moving bone's rotation at each moment, by name: only bones the clip turns from its own first moment (a body family's shared rest is not a likeness). */
function motionOf(model: CreatureModel, clip: ModelClip, mirror: boolean): Map<string, Track> {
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
  return new Map([...out].map(([name, q]) => {
    let moves = 0;
    for (let m = 1; m < MOMENTS; m++) moves = Math.max(moves, angle(q, q, m * 4, 0));
    return [name, { q, moves }];
  }));
}

const angle = (a: Float32Array, b: Float32Array, at: number, to = at): number => 2 * Math.acos(Math.min(1, Math.abs(a[at] * b[to] + a[at + 1] * b[to + 1] + a[at + 2] * b[to + 2] + a[at + 3] * b[to + 3])));

/**
 * The mean difference, in radians, between two clips over the bones both have that either moves; Infinity if they share fewer than
 * `SHARED_LEAST` moving bones, or as soon as it cannot be under `within` (2026-12-23: the pairs are near two million).
 */
export function clipDistance(am: CreatureModel, a: ModelClip, bm: CreatureModel, b: ModelClip, mirror = false, within = Infinity): number {
  const [ma, mb] = [motion(am, a, false), motion(bm, b, mirror)];
  const most = within * MOMENTS * Math.min(ma.size, mb.size); // the sum of a mean of `within` over all the bones they could share
  let [sum, count, bones] = [0, 0, 0];
  for (const [name, ta] of ma) {
    const tb = mb.get(name);
    if (!tb || Math.max(ta.moves, tb.moves) < 0.02) continue;
    for (let m = 0; m < MOMENTS; m++) sum += angle(ta.q, tb.q, m * 4);
    if (sum > most) return Infinity;
    count += MOMENTS;
    bones++;
  }
  return count && bones >= SHARED_LEAST ? sum / count : Infinity;
}

/** How far a clip moves, on the mean, over the bones it shares with another: each from its first moment (radians). */
function motionSize(am: CreatureModel, a: ModelClip, bm: CreatureModel, b: ModelClip): number {
  const [ma, mb] = [motion(am, a, false), motion(bm, b, false)];
  let [sum, count] = [0, 0];
  for (const [name, { q }] of ma) {
    if (!mb.has(name)) continue;
    for (let m = 1; m < MOMENTS; m++) sum += angle(q, q, m * 4, 0); // (from its first moment)
    count += MOMENTS - 1;
  }
  return count ? sum / count : 0;
}

/**
 * The same tracks, a mirror of them, or either at another pace: nearer than `SAME_WITHIN`, and nearer than half of what the clips
 * themselves move (2026-12-08: two bodies that barely stir, the Haunter's heaving and the Unnamable's, are under 3° apart only
 * because neither moves 3°; a copy is far nearer to its original than its own motion).
 */
export const sameClip = (am: CreatureModel, a: ModelClip, bm: CreatureModel, b: ModelClip): boolean => {
  const near = Math.min(clipDistance(am, a, bm, b, false, SAME_WITHIN), clipDistance(am, a, bm, b, true, SAME_WITHIN));
  return near < SAME_WITHIN && near < 0.5 * Math.max(motionSize(am, a, bm, b), motionSize(bm, b, am, a));
};
