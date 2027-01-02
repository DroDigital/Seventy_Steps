/**
 * When a clip has each joint of the arms a body has strewn about it on the ground, and for how long (docs/BOSS_MOTION.md): measured off the
 * clip once. An arm that is up has to be over the place where it will be laid by the time it comes down there; and it is laid the further
 * ahead the longer it will lie as the body goes on. Pure numbers, no Three.js.
 */

import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip } from '../modelPose';
import { createStand, solveStand, type Stand } from './stand';

const BEATS = 64; // a loop is looked at so many times
const EVERY = 2; // and any other clip once in so many frames

/** The measures of one clip: `on[k * joints + j]`: whether joint `j` is down at the `k`th. */
export interface Clock { loop: boolean; beats: number; joints: number; on: Uint8Array }

/** `down`: which joints lie on the ground as `stand` has the body, into its second. */
export function clockOf(model: CreatureModel, clip: ModelClip, joints: number, down: (stand: Stand, into: Uint8Array) => void): Clock {
  const loop = clip.loop;
  const beats = loop ? BEATS : Math.floor(clip.frames / EVERY) + 1;
  const [pose, stand] = [createPose(model.bones.length), createStand(model.bones.length)];
  const on = new Uint8Array(beats * joints);
  for (let k = 0; k < beats; k++) {
    sampleClip(clip, loop ? (k / BEATS) * clip.frames : k * EVERY, pose);
    solveStand(model, pose, stand);
    down(stand, on.subarray(k * joints, (k + 1) * joints));
  }
  return { loop, beats, joints, on };
}

/** Where a clip is among its measures: a loop at `phase` (turns of it), or any other at `frame`. */
export const beatOf = ({ loop, beats }: Clock, at: number): number => (loop ? (at - Math.floor(at)) * beats : Math.min(beats - 1, Math.max(0, at / EVERY)));

/** Of joint `j` at `beat`, off the ground: how many measures on it comes down, and how many it lies there then; a loop that goes backward (`back`) is read so. Infinity: it does not come down again. */
export function comesDown({ loop, beats, joints, on }: Clock, j: number, beat: number, back: boolean, out: [soon: number, stays: number]): void {
  const step = back ? -1 : 1;
  const is = (k: number): number => {
    const at = loop ? (((beat | 0) + step * k) % beats + beats) % beats : (beat | 0) + k;
    return at < beats ? on[at * joints + j] : -1;
  };
  let soon = 0;
  while (soon <= beats && is(soon) === 0) soon++;
  if (soon > beats || is(soon) < 0) {
    [out[0], out[1]] = [Infinity, 0];
    return;
  }
  let stays = 0;
  while (stays <= beats && is(soon + stays) === 1) stays++;
  const into = beat - Math.floor(beat); // (it goes on from one measure to the next without a jolt)
  [out[0], out[1]] = [Math.max(0, back ? soon - 1 + into : soon - into), stays > beats || is(soon + stays) < 0 ? Infinity : stays];
}

/** The seconds one measure of a clip takes: of a loop that goes round `rate` times a second, or of any other. */
export const beatLong = ({ loop, beats }: Clock, rate: number): number => (loop ? 1 / (beats * Math.max(1e-3, Math.abs(rate))) : EVERY / 60);
