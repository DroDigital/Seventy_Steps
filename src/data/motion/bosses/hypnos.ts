/**
 * Asleep first, swaying as weed does in deep water, and he looks at nothing; then he wakes.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { ARM, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.8, 0.8]),
  carriage: { hips: 6, chest: 5, list: 4, sway: 0.015, bob: 0.008, arms: 15, elbow: 12 },
  breath: { every: 6.4, chest: 2, shoulders: 1.4, belly: 0.6, winded: 0.5 },
  shift: { every: [7, 13], over: 3, far: 0.02, list: 2.4, turn: 2 },
  gaze: null,
  waves: [{ bones: /^(hips|spine|chest|neck)$/, deg: 1.7, every: 8.5, late: 0.14 }],
  hurt: { // asleep, he goes with a blow as weed goes with the water, and does not wake
    give: 1.4, back: 0.5, damp: 1.1, pain: 0.3, guard: 0, looks: 0, slow: 1.8, clip: 0.6, knock: { far: 0.055, hz: 0.5, damp: 0.75, tilt: 4 },
    own: [
      { at: /^leg$/, over: 2.6, does: [{ bones: /^(spine|chest)$/, turn: [3, 4, 5], hold: 0.3 }, { bones: /^(neck|head)$/, turn: [4, 0, 6], hold: 0.35, late: 0.08 }] }, // (all of him lies over to that side)
      { at: /^head$/, over: 2.6, does: [{ bones: /^(neck|head)$/, turn: [5, -5, 11], hold: 0.45, late: 0.06 }] }, // (and his head rolls as a sleeper's does)
    ],
  },
  later: [{
    from: 1,
    breath: MAN.breath,
    shift: { every: [4, 8], over: 1.4, far: 0.022, list: 3, turn: 2.6 },
    gaze: { chest: 0.18, yaw: 58, up: 38, down: 34, hz: 1.6 },
    waves: [],
    hurt: { // awake, he starts at it
      looks: 0.6,
      own: [cries(12, 0.7), { over: 0.7, does: [{ bones: /^(neck|head)$/, turn: [-8, 0, 0], hold: 0.1 }, { bones: /^arm[LR]$/, turn: [-6, 0, 15], side: 'pair', hold: 0.1 }] }],
    },
  }],
  habits: [ // Asleep, his head sinks and comes up again, and a hand starts; awake, he lifts his face and passes a hand over his brow.
    { every: [3, 7], over: 4.2, until: 1, does: [{ bones: HEAD, turn: [9, 0, 6], hold: 0.35, late: 0.06 }, { bones: TRUNK, turn: [3, 0, 2], hold: 0.3 }] },
    { every: [9, 16], over: 1, until: 1, does: [{ bones: ARM, turn: [-7, 0, 5], hold: 0.1 }, { bones: HAND, turn: [-16, 0, 0], beats: 2 }] },
    { every: [5, 10], over: 2.2, from: 1, does: [{ bones: HEAD, turn: [-10, 6, 0], hold: 0.5, late: 0.05 }, { bones: /^chest$/, turn: [-4, 0, 0], hold: 0.4 }] },
    { every: [6, 12], over: 2.2, from: 1, does: [{ bones: ARM, turn: [-34, 0, 4], hold: 0.4 }, { bones: FORE, turn: [-52, -14, 0], from: 0.04, hold: 0.4 }, { bones: HEAD, turn: [7, 0, 0], from: 0.2 }] },
  ],
};
