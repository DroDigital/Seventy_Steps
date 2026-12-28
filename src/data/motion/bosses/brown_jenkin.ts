/**
 * No bigger than a good-sized rat, and never at rest; the bearded face is carried up and looks where it goes.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST, cries, EAR_SOFT, HEAD_SOFT, TAIL_SOFT } from '../motionKinds';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...BEAST,
  carriage: { hips: 8, chest: 6, list: 4, sway: 0.02, bob: 0.02, arms: 0, elbow: 0, arch: 12 },
  breath: { every: 2.2, chest: 1.8, shoulders: 1, belly: 1.4, winded: 1.2 },
  gaze: { chest: 0.12, yaw: 66, up: 50, down: 20, hz: 2.2 },
  soft: [HEAD_SOFT, TAIL_SOFT, EAR_SOFT],
  hurt: { // no blow takes a part of him: it takes him. He is thrown his own length, over on his side with his legs going, and is on them again squealing
    guard: 0, looks: 0, knock: { far: 1.15, hz: 0.72, damp: 0.9, tilt: 58, drop: -0.7 },
    own: [
      cries(22, 0.9),
      { over: 0.9, does: [{ bones: /^tail[1-4]$/, turn: [0, 14, 8], beats: 2, late: 0.07 }, { bones: /^(spine|chest)$/, turn: [0, 10, 0], beats: 1.5 }] },
    ],
  },
  habits: [ // The tail whisks. He titters, with his bearded face on one side.
    { every: [2, 4.5], over: 0.8, does: [{ bones: /^tail[1-4]$/, turn: [0, 20, 0], beats: 2, late: 0.06 }] },
    { every: [3, 6], over: 1, does: [{ bones: /^jaw$/, turn: [13, 0, 0], hold: 0.5 }, { bones: /^jaw$/, turn: [7, 0, 0], beats: 5 }, { bones: /^chest$/, turn: [0, 0, 4], beats: 5 }, { bones: /^head$/, turn: [-6, 0, 12], hold: 0.5 }] },
  ],
};
