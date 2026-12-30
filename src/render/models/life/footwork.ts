/**
 * Where a clip that is no gait takes the feet of itself (docs/BOSS_MOTION.md). In a blow a foot on the ground is held where it stands
 * while the body is flung over it (feet.ts); but one its clip slides, sweeps or shuffles along the ground does that on purpose, and must
 * not be nailed down. So how fast each clip carries each foot is measured off it, once; and when it sets it down again, for a foot it lifts
 * for a tap of a few frames to be where it is going by then. Pure numbers, no Three.js.
 */

import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip } from '../modelPose';
import type { Rig } from './rig';
import { createStand, placeOn, solveStand } from './stand';

const EVERY = 2; // frames between one measure and the next
const PICKED = 0.05; // of the leg: a foot that goes no higher than this in a clip is shuffled on, not picked up

export interface Footwork {
  goes: Float32Array; // for each measure, for each leg: how fast its foot goes, metres a second to the body's left and ahead
  lands: Float32Array; // and, of one it truly picks up, in how many frames it is on the ground again (Infinity: not again, or it is never well off it)
}

const works = new WeakMap<ModelClip, Footwork>();

/** `ground`: how low each foot is when it is on the ground, metres. */
export function footworkOf(model: CreatureModel, rig: Rig, clip: ModelClip, ground: readonly number[]): Footwork {
  let work = works.get(clip);
  if (work) return work;
  const n = rig.legs.length;
  const beats = Math.floor(clip.frames / EVERY) + 1;
  const [pose, stand] = [createPose(model.bones.length), createStand(model.bones.length)];
  const at = new Float32Array(beats * n * 3);
  for (let k = 0; k < beats; k++) {
    sampleClip(clip, k * EVERY, pose);
    solveStand(model, pose, stand);
    rig.legs.forEach((leg, i) => placeOn(model, stand, leg.point.bone, leg.point.at, at, (k * n + i) * 3));
  }
  const goes = new Float32Array(beats * n * 2);
  const lands = new Float32Array(beats * n);
  lands.fill(Infinity);
  for (let i = 0; i < n; i++) {
    const high = (k: number): number => at[(k * n + i) * 3 + 1] - ground[i];
    for (let from = 0; from < beats; from++) {
      if (high(from) < 0) continue;
      let to = from;
      let most = 0;
      for (; to < beats && high(to) >= 0; to++) most = Math.max(most, high(to));
      if (to < beats && most > PICKED * rig.legs[i].length) for (let k = from; k < to; k++) lands[k * n + i] = (to - k) * EVERY;
      from = to;
    }
  }
  for (let k = 0; k < beats; k++) {
    const [from, to] = [Math.max(0, k - 1), Math.min(beats - 1, k + 1)];
    const per = 60 / Math.max(1, (to - from) * EVERY);
    for (let i = 0; i < n; i++) {
      const [a, b] = [(from * n + i) * 3, (to * n + i) * 3];
      goes[(k * n + i) * 2] = (at[b] - at[a]) * per;
      goes[(k * n + i) * 2 + 1] = (at[b + 2] - at[a + 2]) * per;
    }
  }
  work = { goes, lands };
  works.set(clip, work);
  return work;
}

const measureAt = (work: Footwork, n: number, frame: number): number => Math.min(work.lands.length / n - 1, Math.max(0, Math.round(frame / EVERY)));

/** The frames till foot `i` of `n`, picked up by its clip, is on the ground again. */
export function landsIn(work: Footwork, n: number, frame: number, i: number): number {
  const k = measureAt(work, n, frame);
  return Math.max(0, work.lands[k * n + i] - (frame - k * EVERY));
}

/** Whether, at `frame`, the clip itself carries foot `i` of `n` along the ground: faster than `most`, metres a second, and not only back under a body that goes over it at (`left`, `ahead`). */
export function carries(work: Footwork, n: number, frame: number, i: number, most: number, left: number, ahead: number): boolean {
  const k = measureAt(work, n, frame);
  const [x, z] = [work.goes[(k * n + i) * 2], work.goes[(k * n + i) * 2 + 1]];
  const fast = Math.hypot(x, z);
  return fast > most && Math.hypot(x + left, z + ahead) > 0.5 * fast;
}
