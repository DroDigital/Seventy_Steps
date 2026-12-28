/**
 * The sole of a foot is the foot's (docs/BOSS_MOTION.md; 2026-12-28). Some models hung it in part on what is over the ankle: half of each of
 * Brown Jenkin's paws went with the shin, and near half of each of the colossus' hind feet with its shin and its thigh. So as the leg came
 * over a foot that stood, its sole crept along over the ground with it and tipped up, however still the foot itself was held. What of a
 * foot's skin lies under its ankle goes with the foot, wholly at the ground and less and less up to the joint. Pure numbers, no Three.js.
 */

import type { Leg } from './life/rig';
import type { CreatureModel, ModelLod } from './modelFormat';

const OWN = 0.3; // how much of it has to hang on the foot for it to be the foot's skin at all (a hem that brushes it is not)
const WHOLE = 0.6; // how far down from the ankle to the ground it is the foot's alone

/** The skin of `lod` that lies under the ankles of `legs`, hung on their feet. */
export function footed(model: CreatureModel, lod: ModelLod, legs: readonly Leg[]): void {
  const { pos, bones: on, weights, verts } = lod;
  for (const leg of legs) {
    if (leg.bones.length < 3) continue; // (a foot under a hem has no ankle)
    const ankle = leg.bones[leg.bones.length - 1];
    const foot = new Set([ankle, ...leg.below]);
    const high = model.bones[ankle].at[1];
    if (high <= 0) continue;
    for (let v = 0; v < verts; v++) {
      const down = (high - pos[v * 3 + 1]) / high;
      if (down <= 0) continue;
      const o = v * 4;
      let own = 0;
      for (let k = 0; k < 4; k++) if (foot.has(on[o + k])) own += weights[o + k];
      if (own < OWN * 255 || own >= 255) continue;
      const t = Math.min(1, down / WHOLE);
      const more = own + (255 - own) * t * t * (3 - 2 * t);
      let [sum, most] = [0, 0];
      for (let k = 0; k < 4; k++) {
        weights[o + k] = Math.round(weights[o + k] * (foot.has(on[o + k]) ? more / own : (255 - more) / (255 - own)));
        sum += weights[o + k];
        if (weights[o + k] > weights[o + most]) most = k;
      }
      weights[o + most] += 255 - sum;
    }
  }
}
