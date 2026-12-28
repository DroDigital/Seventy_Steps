/**
 * He goes as nothing with feet goes, with no step and no lean; and at the last he stops, his cloth as if it were carved.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  rig: { hips: 'sp0', trunk: ['sp1', 'sp2', 'sp3', 'sp4', 'sp5'], neck: ['sp6'], head: 'sp7' },
  steps: null,
  hover: { far: 0.004, up: 0.007, every: 6 },
  darts: true, // (there are no feet under the cloth to gather for a spring: he is only no longer there)
  gaze: { chest: 0.3, yaw: 34, up: 6, down: 16, hz: 0.55 },
  waves: [
    { bones: /^sp[1-6]$/, deg: 0.8, every: 7, late: 0.1 },
    { bones: /^fold[LR][1-7]$/, deg: 1.2, every: 4.6, late: 0.11, still: 0.4 },
  ],
  soft: [{ bones: /^fold[LR][2-7]$/, hz: 2, damp: 0.36, share: 0.3, most: 9 }],
  hurt: { // whatever stands under the cloth is not struck, as far as anyone can tell: the folds run with it from the place to the floor, and he is as he was
    guard: 0, pain: 0, give: 1, back: 0.6, damp: 1.5, looks: 0.25, clip: 0.7, knock: { far: 0.01, hz: 1, damp: 1 },
    dent: { bones: /^(sp\d|sh\d|k\d\d\d|fold[LR]\d)$/, push: 0.034, girth: 0.09, reach: 0.34, speed: 1, hz: 0.9, damp: 0.3, over: true },
  },
  later: [{ from: 2, still: { share: 0, why: 'at the last he stops, and his cloth hangs as if it were carved' } }],
  habits: [ // The shroud is inclined to you, a very little; a stir goes down the cloth, with no wind.
    { every: [4, 9], over: 3, until: 2, does: [{ bones: /^sp[5-7]$/, turn: [5, 0, 2], hold: 0.4, late: 0.04 }] },
    { every: [4, 8], over: 1.9, until: 2, does: [{ bones: /^fold[LR][1-6]$/, turn: [-4, 0, 4], side: 'pair', beats: 1, late: 0.05 }] },
  ],
};
