/**
 * How a body comes round where it stands (docs/BOSS_MOTION.md). Its turning loop was made for a slow shuffle, and the simulation brings
 * it round several times as fast; gone round with the ground, that loop would patter under it, a man's a dozen steps a second. So it goes
 * as a walk does: half of being quicker is quicker steps and half longer ones, and past a pace its size can keep all of it is longer
 * steps (each foot set down that much further round: course.ts). Pure numbers, no Three.js.
 */

import { WHEEL } from '../../../data/motion/motionTuning';
import type { ModelClip } from '../modelFormat';
import type { Gait } from './gait';
import type { Rig } from './rig';

export interface Wheel {
  rate: number; // turns of its loop a second, now
  round: number; // the radians it comes round in each, + to its left (the loop goes backward for a body that turns to its right)
}

const LEAST = 0.05; // radians a second: under this it does not turn

/** How `clip` goes round for a body that turns `yaw` radians a second: into `out`. */
export function wheelAt(clip: ModelClip, yaw: number, out: Wheel): void {
  const made = 60 / clip.frames;
  const quick = Math.abs(yaw / (clip.stride || 1)) / made; // against the pace it was made for, by its own steps
  if (Math.abs(yaw) < LEAST) {
    [out.rate, out.round] = [0, 0];
    return;
  }
  out.rate = made * Math.min(WHEEL.most, Math.sqrt(quick));
  out.round = (yaw * Math.sign(clip.stride || 1)) / out.rate;
}

/** Where in its loop it begins, turning to its left (`to` 1) or its right (-1): the foot on that side, the first of a beast's, just taken up. */
export function wheelsFrom(gait: Gait, rig: Rig, to: number): number {
  let first = rig.legs.findIndex((l) => l.side === to && l.fore);
  if (first < 0) first = rig.legs.findIndex((l) => l.side === to);
  const line = gait.feet[first];
  if (!line || line.duty >= 1) return 0;
  return to > 0 ? line.lands - line.air * (1 - WHEEL.first) : line.lands - line.air * WHEEL.first; // (to its right the loop goes backward: it is taken up where it would else come down)
}
