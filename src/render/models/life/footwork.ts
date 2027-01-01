/**
 * Where a clip that is no gait takes the feet of itself (docs/BOSS_MOTION.md). In a blow a foot on the ground is held where it stands
 * while the body is flung over it (feet.ts); but one its clip slides, sweeps or shuffles along the ground does that on purpose, and must
 * not be nailed down. So how fast each clip carries each foot is measured off it, once; and when it sets it down again, for a foot it lifts
 * for a tap of a few frames to be where it is going by then. Pure numbers, no Three.js.
 */

import { FEET, LEANS } from '../../../data/motion/motionTuning';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip } from '../modelPose';
import type { Rig } from './rig';
import { createStand, placeOn, solveStand, type Stand } from './stand';

const EVERY = 2; // frames between one measure and the next
const PICKED = 0.05; // of the leg: a foot that goes no higher than this in a clip is shuffled on, not picked up

export interface Footwork {
  goes: Float32Array; // for each measure, for each leg: how fast its foot goes, metres a second to the body's left and ahead
  lands: Float32Array; // and, of one it truly picks up, in how many frames it is on the ground again (Infinity: not again, or it is never well off it)
  sweeps: Uint8Array; // and whether it is on the ground there only to be swept along it (1), from where it comes down to where it is taken up: the hands of one that wades with them, that rakes the floor
}

const works = new WeakMap<Rig, WeakMap<ModelClip, Footwork>>();

/** `over`: how high foot `i` is over where it is on the ground, metres, as `stand` has the body. */
export function footworkOf(model: CreatureModel, rig: Rig, clip: ModelClip, over: (stand: Stand, i: number) => number): Footwork {
  let known = works.get(rig);
  if (!known) works.set(rig, (known = new WeakMap()));
  let work = known.get(clip);
  if (work) return work;
  const n = rig.legs.length;
  const beats = Math.floor(clip.frames / EVERY) + 1;
  const [pose, stand] = [createPose(model.bones.length), createStand(model.bones.length)];
  const at = new Float32Array(beats * n * 3);
  const highs = new Float32Array(beats * n);
  for (let k = 0; k < beats; k++) {
    sampleClip(clip, k * EVERY, pose);
    solveStand(model, pose, stand);
    rig.legs.forEach((leg, i) => {
      placeOn(model, stand, leg.point.bone, leg.point.at, at, (k * n + i) * 3);
      highs[k * n + i] = over(stand, i);
    });
  }
  const goes = new Float32Array(beats * n * 2);
  const lands = new Float32Array(beats * n);
  lands.fill(Infinity);
  for (let i = 0; i < n; i++) {
    const high = (k: number): number => highs[k * n + i];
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
  const sweeps = new Uint8Array(beats * n);
  for (let i = 0; i < n; i++) {
    const { length } = rig.legs[i];
    const lies = (k: number): boolean => highs[k * n + i] < FEET.low * length;
    for (let from = 0; from < beats; from++) {
      if (!lies(from)) continue;
      let to = from + 1;
      while (to < beats && lies(to)) to++;
      const fast = Array.from({ length: to - from }, (_, k) => Math.hypot(goes[((from + k) * n + i) * 2], goes[((from + k) * n + i) * 2 + 1])).sort((a, b) => a - b); // (by the middling of it: where it turns about it is all but still)
      if (fast[fast.length >> 1] > LEANS.sweeps * length) {
        const near = (k: number): boolean => k >= 0 && k < beats && highs[k * n + i] < PICKED * length; // (as it comes to it and leaves it as well: a clip is blended with the last, and its hands come late in it)
        let [a, b] = [from, to];
        while (near(a - 1)) a--;
        while (near(b)) b++;
        for (let k = a; k < b; k++) sweeps[k * n + i] = 1;
      }
      from = to;
    }
  }
  work = { goes, lands, sweeps };
  known.set(clip, work);
  return work;
}

const measureAt = (work: Footwork, n: number, frame: number): number => Math.min(work.lands.length / n - 1, Math.max(0, Math.round(frame / EVERY)));

/** The frames till foot `i` of `n`, picked up by its clip, is on the ground again. */
export function landsIn(work: Footwork, n: number, frame: number, i: number): number {
  const k = measureAt(work, n, frame);
  return Math.max(0, work.lands[k * n + i] - (frame - k * EVERY));
}

/** Whether, at `frame`, the clip itself carries foot `i` of `n` along the ground (`rakes`). */
export function carries(work: Footwork, n: number, frame: number, i: number, most: number, left: number, ahead: number): boolean {
  const k = measureAt(work, n, frame);
  return rakes(work.goes[(k * n + i) * 2], work.goes[(k * n + i) * 2 + 1], most, left, ahead);
}

/** Whether, at `frame`, foot `i` of `n` is on the ground only to be swept along it, and not left there by a body that goes over it at (`left`, `ahead`), metres a second. */
export function swept(work: Footwork, n: number, frame: number, i: number, left: number, ahead: number): boolean {
  const k = measureAt(work, n, frame);
  return !!work.sweeps[k * n + i] && rakes(work.goes[(k * n + i) * 2], work.goes[(k * n + i) * 2 + 1], 0, left, ahead);
}

/** Whether what goes at (`x`, `z`), metres a second to the body's left and ahead, is carried along the ground: faster than `most`, and not only back under a body that goes over it at (`left`, `ahead`). */
export function rakes(x: number, z: number, most: number, left: number, ahead: number): boolean {
  const fast = Math.hypot(x, z);
  return fast > most && Math.hypot(x + left, z + ahead) > 0.5 * fast;
}
