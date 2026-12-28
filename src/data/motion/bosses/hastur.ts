/**
 * Tatters, and a pallid mask, and no one in them: it goes over the ground without touching it, and the hem comes after.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import { ARM, arms, FORE } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'chest', trunk: [], head: 'hood', arms: arms(null, 'arm*', 'fore*', 'palm*', [0.4, 0.4]) },
  lean: { start: 0.5, pace: 6.5, most: 12 },
  hover: { far: 0.007, up: 0.011, every: 5 },
  gaze: { chest: 0, yaw: 44, up: 10, down: 15, hz: 0.95 }, // (bowed further, the cowl shuts over the dark that looks out of it)
  trails: { bones: /^(c\d\d3|s\d\d[4-7])$/ }, // (the train it draws over the ground)
  waves: [{ bones: /^s\d\d[1-7]$/, deg: 0.7, every: 3.6, late: 0.12, deeper: 1.12, still: 0.4 }],
  late: { head: 1.6, fore: 1.6, hand: 2.8, digits: 4 },
  soft: [
    { bones: /^hood$/, hz: 1.9, damp: 0.46, share: 0.28, most: 8 },
    { bones: /^palm[LR]$/, hz: 2.6, damp: 0.4, share: 0.36, most: 14 },
    { bones: /^f\d[ab][LR]$/, hz: 3.4, damp: 0.36, share: 0.4, most: 15 },
  ],
  hurt: { // there is no one in it. The mantle caves in where it was struck and billows out again, a wind goes down the tatters, and the cowl comes round to the place by itself
    guard: 0, pain: 0.3, give: 1.2, looks: 0.9, dwells: 0.8, slow: 1.2, clip: 1.15, back: 0.7, knock: { far: 0.055, hz: 0.7, damp: 0.55, tilt: 7 },
    dent: { bones: /^(c\d\d\d|t\d\d0|s\d\d0|chest)$/, push: 0.05, girth: 0.12, reach: 0.22, speed: 1.4, hz: 0.9, damp: 0.33 },
    own: [
      { at: /^head$/, over: 1.8, does: [{ bones: /^hood$/, turn: [-13, 14, 12], hold: 0.35 }] }, // (it is knocked round on nothing, and turns back)
      { at: /^arm$/, over: 1.5, does: [{ bones: /^arm[LR]$/, turn: [-14, 0, 34], hold: 0.2 }, { bones: /^fore[LR]$/, turn: [-22, 18, 0], hold: 0.2, late: 0.08 }] }, // (an empty sleeve goes up as one does on a line)
    ],
  },
  holds: [{ thing: 'sign', by: ['palmL', 'palmR'], near: 0.08 }], // the Sign, worn at the breast, held out on a palm, and at the last carried on it
  habits: [ // The cowl comes round by itself; an empty sleeve is lifted as by a wind; the wind goes down the tatters.
    { every: [3, 6.5], over: 2.4, does: [{ bones: /^hood$/, turn: [2, 18, 7], hold: 0.5 }] },
    { every: [4, 8], over: 2.2, does: [{ bones: ARM, turn: [-12, 0, 22] }, { bones: FORE, turn: [-18, 10, 0], from: 0.06 }, { bones: /^palm[LR]$/, turn: [-14, 0, 0], from: 0.12 }] },
    { every: [4, 8], over: 1.9, does: [{ bones: /^s\d\d[1-6]$/, turn: [5, 0, 0], side: 'own', beats: 1, late: 0.04 }] },
  ],
};
