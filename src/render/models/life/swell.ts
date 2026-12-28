/**
 * A soft body that is never of one shape (docs/BOSS_MOTION.md): a slow swelling goes through its mass from bone to bone, and what widens
 * grows lower, as flesh with nothing hard in it does. It is laid on each bone's own swell (modelPose.ts `scl`), which its children do not
 * share, so nothing hung from a lobe is moved by it. Pure numbers, no Three.js.
 */

import type { MotionSwell } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import { isGlobes, type Pose } from '../modelPose';
import { drift } from './drift';

const BESIDE = 0.17; // of a wave: how far apart those that hang from one bone are
const STRIKING = 0.2; // of it, what is left while the body strikes

interface Lobe { bone: number; behind: number }
export interface Swelling { spec: MotionSwell; lobes: readonly Lobe[]; globes: boolean }

export function swellsOf(model: CreatureModel, specs: readonly MotionSwell[]): Swelling[] {
  return specs.map((spec) => {
    const depth = new Int16Array(model.bones.length).fill(-1);
    const beside = new Map<number, number>();
    const lobes: Lobe[] = [];
    model.bones.forEach((b, i) => {
      if (!spec.bones.test(b.name)) return;
      depth[i] = b.parent >= 0 && depth[b.parent] >= 0 ? depth[b.parent] + 1 : 0;
      const k = beside.get(b.parent) ?? 0;
      beside.set(b.parent, k + 1);
      lobes.push({ bone: i, behind: depth[i] * spec.late + k * BESIDE });
    });
    return { spec, lobes, globes: isGlobes(model) };
  });
}

/** Bone `bone` made `wide` wider, and `tall` as much higher. */
function widen({ scl }: Pose, bone: number, wide: number, tall: number, globes: boolean): void {
  scl[bone * 3] *= 1 + wide;
  if (globes) return; // (a ball is as wide every way)
  scl[bone * 3 + 1] *= 1 + tall * wide;
  scl[bone * 3 + 2] *= 1 + wide;
}

/** The whole of its flesh drawn in or heaved out at once, `much` of its girth: with a breath, a cry, a blow. */
export function layHeave(pose: Pose, swells: readonly Swelling[], much: number): void {
  for (const { spec, lobes, globes } of swells) for (const { bone } of lobes) widen(pose, bone, much, spec.tall ?? -0.7, globes);
}

/** `t`: its own clock, seconds; `strike`: how near it is to a blow's own frames (1 in them); `root`: the time its size takes. */
export function laySwells(pose: Pose, swells: readonly Swelling[], t: number, amount: number, strike: number, root: number): void {
  for (const { spec, lobes, globes } of swells) {
    const much = amount * spec.much * (1 - strike * (1 - (spec.still ?? STRIKING)));
    if (much <= 1e-5) continue;
    const turns = t / (spec.every * root);
    for (const { bone, behind } of lobes) {
      widen(pose, bone, much * (0.8 * Math.sin(2 * Math.PI * (turns - behind)) + 0.35 * drift(turns * 4.1, bone)), spec.tall ?? -0.7, globes);
    }
  }
}
