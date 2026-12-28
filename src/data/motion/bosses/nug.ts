/**
 * Its forefeet bury their weight before the hind legs follow; the crown of feelers is never still.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { beast, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...BEAST,
  skin: [ // (its maker hung its forefeet and its beaks in part on its hind end, and made the forelegs and the flanks they lay against as one)
    { of: /^(fore|arm)[LR]/, not: /^(hips|spine|thigh[LR])$/, folds: 12 },
    { of: /^beak/, not: /^(hips|spine)$/ },
  ],
  rig: { ...beast('hand*'), neck: [], limbs: /^((bel|rump)[LR]\d|feel\d\d|eye[LR]\d)$/ },
  carriage: { hips: 6, chest: 5, list: 4.5, sway: 0.018, bob: 0.014, arms: 0, elbow: 0, arch: 6 },
  breath: { every: 2.9, chest: 1.8, shoulders: 0, belly: 1.6, winded: 1.2 },
  gaze: { chest: 0.14, yaw: 46, up: 30, down: 26, hz: 1.1 },
  waves: [
    { bones: /^feel\d[0-2]$/, deg: 4.5, every: 2.6, late: 0.17, deeper: 1.15, still: 0.3 },
    { bones: /^eye[LR][01]$/, deg: 4, every: 3.4, late: 0.2 },
    { bones: /^(bel|rump)[LR][01]$/, deg: 2.5, every: 3.2, late: 0.2 },
  ],
  swells: [{ bones: /^(throat|fold[LR]|knot\d|lip[LR])$/, much: 0.06, every: 2.9, late: 0.1 }],
  hurt: { // all its feelers are in at once, as a snail's horns go, and come out again one after another; the beak shuts twice on nothing
    guard: 0, give: 1.15, pain: 1.1, looks: 0.5,
    dent: { bones: /^(fold[LR]|throat|knot\d|lip[LR]|spine|hips)$/, push: 0.014, girth: 0.07, reach: 0.25, speed: 1.6, hz: 2.3, damp: 0.24, over: true },
    shy: [{ bones: /^(feel\d[0-5]|eye[LR][0-3])$/, deg: 15, reach: 0.95 }, { bones: /^(bel|rump)[LR]\d$/, deg: 11, reach: 0.4 }],
    own: [{ over: 0.9, does: [{ bones: /^beak[01]$/, turn: [9, 0, 0], beats: 2 }] }],
  },
  habits: [ // Its feelers go out to you; the beak clacks; the stalked eyes part, and look two ways.
    { every: [2.5, 5.5], over: 1.6, does: [{ bones: /^feel\d[0-3]$/, turn: [-9, 0, 0], side: 'own', hold: 0.4, late: 0.05 }] },
    { every: [3, 7], over: 0.7, does: [{ bones: /^beak[01]$/, turn: [13, 0, 0], beats: 2 }] },
    { every: [4, 8], over: 1.7, does: [{ bones: /^eye[LR][0-2]$/, turn: [0, 12, 8], side: 'pair', hold: 0.45, late: 0.05 }] },
    { every: [5, 10], over: 1.8, does: [{ bones: TRUNK, turn: [0, 4, 6], beats: 1, late: 0.08 }, { bones: /^head$/, turn: [5, 0, -8], beats: 1, from: 0.1 }] },
  ],
};
