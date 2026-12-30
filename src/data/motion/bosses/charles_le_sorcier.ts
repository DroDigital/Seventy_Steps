/**
 * A withered man in a dead man's robe, long fingers crooking; a shallow breath, the head forward.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { ARM, FORE, HAND, man, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.5, 0.5]),
  carriage: { hips: 6, chest: 5.5, list: 4, sway: 0.014, bob: 0.01, arms: 14, elbow: 10 },
  breath: { every: 3.7, chest: 2.6, shoulders: 3.6, winded: 1 },
  gaze: { chest: 0.16, yaw: 56, up: 38, down: 30, hz: 1.2 },
  hurt: { // withered, and quick to spare himself: he doubles over it; struck high, both long hands are up before his face
    give: 1.1, pain: 1.1, looks: 0.4,
    own: [
      cries(14, 0.7),
      { at: /^(head|chest)$/, over: 1, does: [{ bones: /^arm[LR]$/, turn: [-24, 0, -6], side: 'pair' }, { bones: /^fore[LR]$/, turn: [-38, 0, 0], side: 'pair', from: 0.05 }] },
    ],
  },
  habits: [ // His long fingers crook; he thrusts his head out to see you better; he mutters in his beard.
    { every: [4, 8], over: 1.8, does: [{ bones: ARM, turn: [-8, 0, 4], side: 'pair' }, { bones: FORE, turn: [-22, -6, 0], side: 'pair', hold: 0.5 }, { bones: HAND, turn: [15, 0, 0], side: 'pair', beats: 2.5, from: 0.1 }] },
    { every: [5, 10], over: 2, does: [{ bones: /^neck$/, turn: [15, 0, 0], hold: 0.5 }, { bones: /^head$/, turn: [-10, 5, 8], hold: 0.5 }, { bones: TRUNK, turn: [4, 0, 0], hold: 0.4 }] },
    { every: [6, 11], over: 1.9, does: [{ bones: /^jaw$/, turn: [5, 0, 0], hold: 0.6 }, { bones: /^jaw$/, turn: [4, 0, 0], beats: 6 }, { bones: /^head$/, turn: [0, 7, 0], beats: 3 }] },
  ],
};
