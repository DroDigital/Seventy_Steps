/**
 * "I could not even perceive that he breathed": nothing in his chest moves. He walks measured and upright, the left arm held clear of
 * what cools him.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MAN } from '../motionKinds';
import { ARM, FORE, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  skin: [{ of: /^(thigh|tail)/, not: /^f\d/ }], // (its maker hung his coat in part on his fingers)
  rig: man([0.12, 0.85]),
  carriage: { hips: 5.5, chest: 4.5, list: 3, sway: 0.011, bob: 0.009, arms: 15, elbow: 11 },
  breath: null,
  shift: { every: [6, 12], over: 1.8, far: 0.014, list: 1.8, turn: 1.4 },
  gaze: { chest: 0.1, yaw: 58, up: 36, down: 34, hz: 0.9 },
  lean: { start: 0.3, pace: 2.4, most: 7 },
  still: { share: 0.7, why: 'he has been dead for eighteen years: he does not breathe, and what else he does he does with care' },
  hurt: { // dead flesh, kept cold: the blow jerks it, and he sets it back with care. He does not cry out; a spasm goes through his arms
    give: 1, back: 0.55, damp: 1.5, pain: 0.85, looks: 0.6, slow: 1.25, clip: 0.6,
    own: [{ over: 1.1, does: [{ bones: /^fore[LR]$/, turn: [-6, 0, 4], beats: 5, side: 'pair' }, { bones: /^head$/, turn: [2, 0, 2.5], beats: 4 }] }],
  },
  habits: [ // A spasm goes through his arms, and he masters it; he inclines himself to you, for he has excellent manners.
    { every: [6, 12], over: 0.9, does: [{ bones: FORE, turn: [-9, 0, 7], side: 'pair', beats: 5 }, { bones: ARM, turn: [0, 0, 5], side: 'pair', beats: 4 }, { bones: /^head$/, turn: [3, 0, 4], beats: 4 }] },
    { every: [7, 13], over: 2.4, does: [{ bones: HEAD, turn: [10, 0, 4], hold: 0.35, late: 0.05 }, { bones: TRUNK, turn: [6, 0, 0], hold: 0.3 }] },
  ],
};
