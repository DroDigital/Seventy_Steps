/**
 * Spare, with a slight stoop; an unhurried gentleman's walk.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { COLLAR, HEAD, man } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.85, 0.85]),
  breath: { every: 4.4, chest: 2.6, shoulders: 3, belly: 0.5, winded: 1 },
  shift: { every: [3.5, 7.5], over: 1.5, far: 0.027, list: 3.6, turn: 3.4 },
  gaze: { chest: 0.16, yaw: 56, up: 36, down: 34, hz: 1.4 },
  hurt: { // a gentleman run through: he doubles over it, and his chin is up again before his hand is off the place
    looks: 0.5,
    own: [
      cries(9, 0.6),
      { not: /^head$/, over: 1.3, does: [{ bones: /^(neck|head)$/, turn: [-7, 6, 0], from: 0.42, hold: 0.2 }] },
    ],
  },
  habits: [ // A gentleman of a former day: his chin goes up and he looks down his nose; a hand goes to his lapel; he hears something below.
    { every: [5, 10], over: 2.4, does: [{ bones: HEAD, turn: [-7, 4, 0], hold: 0.5 }, { bones: /^chest$/, turn: [-3.5, 0, 0], hold: 0.5 }, { bones: COLLAR, turn: [0, 8, 0], side: 'pair', hold: 0.5 }] },
    { every: [7, 13], over: 1.9, does: [{ bones: /^armL$/, turn: [-12, 10, 0], side: 'own', hold: 0.35 }, { bones: /^foreL$/, turn: [-40, -14, 0], side: 'own', from: 0.04, hold: 0.35 }] },
    { every: [9, 16], over: 2.2, does: [{ bones: HEAD, turn: [6, 12, 9], hold: 0.5, late: 0.05 }] },
  ],
};
