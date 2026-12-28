/**
 * A congeries of bubbles that rolls: the lip of it goes the way it goes, the skirts run back along it, and what it puts out comes after.
 * (This is the greater of the two bodies.)
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MASS,
  rig: { hips: 'belly', trunk: ['core', 'chest'], head: 'crown', limbs: /^pod[LR]\d_\d$/ },
  surges: /^(belly|core|chest|crown|crest[LR]|flank(L|R|FL|FR)|skirt[FBLR])$/,
  waves: [
    { bones: /^(core|chest|crown)$/, deg: 1.7, every: 4.8, late: 0.2 },
    { bones: /^crest[LR]$/, deg: 2.6, every: 4.2, late: 0 },
    { bones: /^pod[LR]\d_\d$/, deg: 2.8, every: 3.4, late: 0.15, deeper: 1.08, still: 0.2 },
  ],
  swells: [{ bones: /^(belly|core|chest|crown|crest[LR]|flank(L|R|FL|FR)|skirt[FBLR])$/, much: 0.05, every: 3.8, late: 0.17 }],
  soft: [
    { bones: /^(chest|crown)$/, hz: 1.7, damp: 0.34, share: 0.25, most: 7 },
    { bones: /^crest[LR]$/, hz: 2.2, damp: 0.32, share: 0.35, most: 10 },
    { bones: /^pod[LR]\d_[1-5]$/, hz: 2.4, damp: 0.32, share: 0.28, most: 11 },
  ],
  hurt: { // the same, and the size of a house: the ring takes its time, and all the eyes on the way ride over it
    guard: 0, give: 1.4, draws: 1.25,
    dent: { bones: /^(belly|core|chest|crown|crest[LR]|flank(L|R|FL|FR)|skirt[FBLR]|eye\d+)$/, push: 0.042, girth: 0.14, reach: 0.34, speed: 1.6, hz: 1.6, damp: 0.17 },
    shy: [{ bones: /^pod[LR]\d_\d$/, deg: 12, reach: 0.4 }],
    own: [{ at: /^limb$/, over: 1.2, does: [{ bones: /^(core|chest)$/, turn: [-3, 0, 5], hold: 0.25 }, { bones: /^crown$/, turn: [-3, 0, 6], hold: 0.25 }] }, { over: 1.1, does: [{ bones: /^mawLipD$/, turn: [15, 0, 0], hold: 0.4 }, { bones: /^mawLipU$/, turn: [-11, 0, 0], hold: 0.4 }] }],
  },
  habits: [
    { every: [2.5, 5.5], over: 1.6, does: [{ bones: /^mawLipD$/, turn: [10, 0, 0], hold: 0.5 }, { bones: /^mawLipD$/, turn: [9, 0, 0], beats: 3 }, { bones: /^mawLipU$/, turn: [-8, 0, 0], beats: 3 }, { bones: /^mawLip[LR]$/, turn: [0, 10, 0], side: 'pair', beats: 2 }] },
    { every: [2.5, 5.5], over: 1.9, does: [{ bones: /^pod[LR]\d_\d$/, turn: [-5, 0, 6], late: 0.05 }] },
    { every: [4, 9], over: 2.2, does: [{ bones: /^(chest|crown)$/, turn: [-4, 3, 5], beats: 1, late: 0.12 }, { bones: /^crest[LR]$/, turn: [0, 0, 9], side: 'pair', beats: 1, from: 0.1 }] },
  ],
};
