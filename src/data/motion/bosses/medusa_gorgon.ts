/**
 * "Graceful as a tigress": upright and still as a portrait, the weight eased from foot to foot; a slow gliding walk, hips rolling under a
 * head that goes level.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { ARM, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.8, 0.8]),
  skin: [{ of: /^(shin|foot|toe)L$/, not: /^(shin|foot|toe)R$/, apart: true }], // (its maker hung the inner side of each foot in part on the other)
  steps: { turn: { hips: 0.6, chest: 0.2, feet: 0.66 }, stride: [0.72, 1.36], quick: 1.1 },
  carriage: { hips: 12, chest: 7.5, list: 7.5, sway: 0.02, bob: 0.006, arms: 15, elbow: 12 },
  breath: { every: 5.2, chest: 2.4, shoulders: 2.4, belly: 0.5, winded: 0.9 },
  shift: { every: [3.8, 8], over: 1.9, far: 0.034, list: 6.4, turn: 4.6 },
  gaze: { chest: 0.2, yaw: 60, up: 38, down: 34, hz: 1.05 },
  hurt: { // she does not stoop to it: she is drawn up, her head goes back and a hand is laid on the place. It is her hair that goes for you
    pain: 0.85, looks: 0.35, slow: 1.1, loose: 0.8,
    shy: [{ bones: /^(braid[LR]|tress\d)[1-3]$/, deg: 21, after: 'foe', reach: 1.25 }], // (it is swung forward from its roots, at its whole length: bent all along it, it only rolled up into a ball)
    own: [
      cries(8, 0.6),
      { not: /^head$/, over: 1.2, does: [{ bones: /^(neck|head)$/, turn: [-9, 5, 0], from: 0.28 }, { bones: /^chest$/, turn: [-6, 0, 0], from: 0.28 }] },
    ],
  },
  habits: [ // It is her hair that is restless. She only tilts her head at you, or lifts a hand and forgets it.
    { every: [3, 6], over: 2.2, does: [{ bones: /^(braid[LR]|tress\d)[1-3]$/, turn: [-5, 0, 9], side: 'pair', beats: 1, late: 0.05 }] },
    { every: [5, 10], over: 3, does: [{ bones: HEAD, turn: [-2, 6, 10], hold: 0.5, late: 0.05 }, { bones: TRUNK, turn: [0, -3, -4], hold: 0.5 }] },
    { every: [6, 11], over: 2.4, does: [{ bones: ARM, turn: [-10, 0, 12] }, { bones: FORE, turn: [-34, 10, 0], from: 0.04 }, { bones: HAND, turn: [16, 0, 0], from: 0.1 }] },
  ],
};
