/**
 * It never leaves its chair, and nothing in it breathes: a mask and a pair of gloves, worked from elsewhere.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { arms } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  rig: { hips: 'hips', trunk: ['belly', 'chest'], neck: ['neck'], head: 'head', arms: arms(null, 'upperArm*', 'foreArm*', 'hand*', [0, 0]) },
  steps: null,
  late: { head: 1.6, fore: 1.2, hand: 2.4, digits: 3.6 },
  soft: [
    { bones: /^head$/, hz: 2.6, damp: 0.4, share: 0.3, most: 8 },
    { bones: /^hand[LR]$/, hz: 3.4, damp: 0.42, share: 0.35, most: 12 },
  ],
  still: { share: 0, why: 'what sits in the chair is a mask and a pair of gloves: nothing in them breathes' },
  hurt: { // wax, and gloves, and a dressing gown: the chair rocks with it, the head lolls over, and nothing in it puts itself right but by its weight
    give: 1.1, back: 0.8, damp: 0.55, pain: 0, guard: 0, looks: 0, clip: 0.5, knock: { far: 0.004, hz: 1.2, damp: 0.4 },
    own: [
      { at: /^chair$/, over: 1.4, does: [{ bones: /^root$/, turn: [-3.6, 0, 3], beats: 2, hold: 0.05 }, { bones: /^table$/, turn: [3.2, 0, -2.6], beats: 2, hold: 0.05 }, { bones: /^head$/, turn: [7, 0, -5], beats: 1.5, from: 0.08 }] },
      { not: /^chair$/, over: 1.2, does: [{ bones: /^root$/, turn: [-1.6, 0, 1.4], beats: 1.5, hold: 0.1 }, { bones: /^table$/, turn: [1.4, 0, -1.2], beats: 1.5, hold: 0.1 }] },
      { not: /^chair$/, over: 1.8, does: [{ bones: /^(neck|head)$/, turn: [5, -6, 11], hold: 0.45 }] },
    ],
  },
};
