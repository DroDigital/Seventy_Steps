/**
 * A congeries of bubbles that rolls: the lip of it goes the way it goes, the skirts run back along it, and what it puts out comes after.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MASS,
  rig: { hips: 'core', trunk: ['crown'], limbs: /^pod[LR]\d_\d$/ },
  surges: /^(core|belly|crown|flank[LR]|skirt[FBLR])$/,
  waves: [
    { bones: /^(core|crown)$/, deg: 1.8, every: 6, late: 0.24 },
    { bones: /^pod[LR]\d_\d$/, deg: 4.5, every: 4, late: 0.17, deeper: 1.12 },
  ],
  swells: [{ bones: /^(core|belly|crown|flank[LR]|skirt[FBLR])$/, much: 0.055, every: 4, late: 0.2 }],
  soft: [
    { bones: /^crown$/, hz: 1.7, damp: 0.32, share: 0.35, most: 9 },
    { bones: /^flank[LR]$/, hz: 2, damp: 0.32, share: 0.3, most: 8 },
    { bones: /^pod[LR]\d_[1-4]$/, hz: 2.2, damp: 0.3, share: 0.35, most: 14 },
  ],
  hurt: { // nothing in it to break: the blade sinks in, the dent runs out round it in a ring, the pods beside it are pulled in, and the mouth comes open on what it was taught to say
    guard: 0, give: 1.2, draws: 1.25,
    dent: { bones: /^(core|belly|crown|flank[LR]|skirt[FBLR]|eye\d+)$/, push: 0.06, girth: 0.16, reach: 0.4, speed: 2.2, hz: 1.7, damp: 0.19 },
    shy: [{ bones: /^pod[LR]\d_\d$/, deg: 17, reach: 0.5 }],
    own: [{ at: /^limb$/, over: 1.1, does: [{ bones: /^core$/, turn: [-4, 0, 7], hold: 0.25 }, { bones: /^crown$/, turn: [-5, 0, 9], hold: 0.25 }] }, { over: 1, does: [{ bones: /^mawLipD$/, turn: [16, 0, 0], hold: 0.4 }, { bones: /^mawLipU$/, turn: [-12, 0, 0], hold: 0.4 }] }],
  },
  habits: [ // The mouth tries over what it was taught to say; a limb is put out of it to feel; the top of it is heaved up.
    { every: [2.5, 5.5], over: 1.6, does: [{ bones: /^mawLipD$/, turn: [10, 0, 0], hold: 0.5 }, { bones: /^mawLipD$/, turn: [9, 0, 0], beats: 3 }, { bones: /^mawLipU$/, turn: [-8, 0, 0], beats: 3 }, { bones: /^mawLip[LR]$/, turn: [0, 10, 0], side: 'pair', beats: 2 }] },
    { every: [2.5, 5.5], over: 1.8, does: [{ bones: /^pod[LR]\d_\d$/, turn: [-9, 0, 9], late: 0.06 }] },
    { every: [4, 9], over: 2, does: [{ bones: /^crown$/, turn: [-9, 5, 9], beats: 1 }, { bones: /^core$/, turn: [-3, 0, 4], beats: 1 }] },
  ],
};
