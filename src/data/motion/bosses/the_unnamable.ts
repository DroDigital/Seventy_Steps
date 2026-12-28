/**
 * "A gelatin, a slime, yet it had shapes, a thousand shapes of horror": what comes up in it goes under again, and it is never of one
 * form.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MASS,
  rig: { hips: 'bulk', trunk: [], limbs: /^(horns|hoof|hand[LR])$/ },
  lean: { start: 0.55, pace: 5, most: 12 },
  surges: /^(bulk|base|fore[LR]|lip|back|side[LR]|top)$/,
  waves: [
    { bones: /^bulk$/, deg: 2.4, every: 4.4, late: 0 },
    { bones: /^(fore[LR]|back|side[LR]|top|lip)$/, deg: 4.2, every: 3.6, late: 0.1 },
    { bones: /^(horns|hoof|hand[LR])$/, deg: 5, every: 3.2, late: 0 },
  ],
  swells: [{ bones: /^(bulk|base|fore[LR]|back|side[LR]|top|lip)$/, much: 0.085, every: 3.4, late: 0.17, still: 0.3 }],
  soft: [{ bones: /^(fore[LR]|back|side[LR]|top|lip|horns|hoof|hand[LR])$/, hz: 2, damp: 0.3, share: 0.35, most: 12 }],
  hurt: { // "a gelatin, a slime, yet it had shapes": the blade goes into it as into a bog, and the horns, the hoof and the hands that stand out of it near there are drawn under
    guard: 0, give: 1.3, pain: 0.9,
    dent: { bones: /^(bulk|base|fore[LR]|lip|back|side[LR]|top|eye\d)$/, push: 0.07, girth: 0.22, reach: 0.4, speed: 2, hz: 1.5, damp: 0.18 },
    shy: [{ bones: /^(horns|hoof|hand[LR])$/, deg: 32, reach: 0.8 }],
    own: [{ at: /^limb$/, over: 1.2, does: [{ bones: /^bulk$/, turn: [-7, 0, 8], hold: 0.25 }, { bones: /^(horns|hoof|hand[LR])$/, turn: [-26, 0, 0], hold: 0.4 }, { bones: /^top$/, turn: [-9, 0, 6], hold: 0.25 }] }],
  },
  habits: [ // A hand comes up out of it and is taken back; the top lolls over; the lip gapes; a hoof kicks.
    { every: [2.5, 5.5], over: 1.7, does: [{ bones: /^hand[LR]$/, turn: [-36, 0, 15], hold: 0.35 }] },
    { every: [3, 6.5], over: 2, does: [{ bones: /^top$/, turn: [6, 8, 17], beats: 1 }, { bones: /^bulk$/, turn: [0, 0, 5], beats: 1 }] },
    { every: [4, 8], over: 1.5, does: [{ bones: /^lip$/, turn: [17, 0, 0], hold: 0.35 }, { bones: /^fore[LR]$/, turn: [0, 11, 0], side: 'pair' }] },
    { every: [5, 10], over: 0.9, does: [{ bones: /^hoof$/, turn: [-30, 0, 0], side: 'own', beats: 1.5 }] },
  ],
};
