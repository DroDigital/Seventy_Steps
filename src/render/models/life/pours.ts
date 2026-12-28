/**
 * What runs out over the ground from under a body that hangs clear of it (docs/BOSS_MOTION.md; 2026-12-28): the currents that the Colour
 * lets out at its foot. Its clips have them lie on the ground, and as it is borne up over that they would hang in the air with it. So
 * they run down to it: every link of them goes from where its joint is now to as high over the ground as its clip has its far end, the
 * way it went. Which way it lies there as its body goes on and turns is the ground's (render/models/dragged.ts). Pure numbers, no
 * Three.js; nothing is allocated a frame.
 */

import { lyingOf, type Lying } from '../lying';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { faceOf, product, solveBone, writeLocal, type Stand } from './stand';

const STEEP = 0.42; // the sine of how steeply any one link runs down at the most

export type Pours = Pick<Lying, 'on' | 'dir' | 'long'>;

export const poursOf = (model: CreatureModel, bones: RegExp): Pours => lyingOf(model, bones);

const V = new Float32Array(3);

/** Brings all of `pours` down to the ground, that `clip` has lie on it: as much of the way as `amount`. */
export function pourDown({ on, dir, long }: Pours, model: CreatureModel, pose: Pose, clip: Stand, stand: Stand, amount: number): void {
  const { q, p } = stand;
  for (let b = 0; b < on.length; b++) {
    if (!on[b]) continue;
    solveBone(model, pose, stand, b);
    if (long[b] < 1e-6) continue;
    const [o, r] = [b * 3, b * 4];
    faceOf(clip, b, dir[o], dir[o + 1], dir[o + 2], V);
    const end = clip.p[o + 1] + V[1] * long[b];
    faceOf(stand, b, dir[o], dir[o + 1], dir[o + 2], V);
    const flat = Math.hypot(V[0], V[2]);
    if (flat < 0.05) continue; // (it stands on its end: there is no telling which way it is to go)
    const to = Math.asin(Math.min(STEEP, Math.max(-STEEP, (end - p[o + 1]) / long[b])));
    const half = ((to - Math.atan2(V[1], flat)) * amount) / 2;
    const s = Math.sin(half);
    product(q, r, (-V[2] / flat) * s, 0, (V[0] / flat) * s, Math.cos(half), q[r], q[r + 1], q[r + 2], q[r + 3]);
    writeLocal(model, pose, stand, b);
  }
}
