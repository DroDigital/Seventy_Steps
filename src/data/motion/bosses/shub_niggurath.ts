/**
 * A black boiling mass, a forest breathing, over eight goat's legs that bear a great weight.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import { many, odd, run } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MASS,
  lies: /^rope\d/,
  rig: { hips: 'low', trunk: ['mid', 'top'], legs: many('hoof#', 'leg_#a', 'hoof_#', run(8, 1), odd, 'leg_#c'), limbs: /^(rope\d_\d+|hang\d+[abc])$/ },
  steps: { turn: { hips: 0.12, chest: 0.05, feet: 0.4 }, stride: [0.75, 1.3] },
  carriage: { hips: 2.5, chest: 2.5, list: 2.5, sway: 0.012, bob: 0.01, arms: 0, elbow: 0 },
  lean: { start: 0.2, pace: 2, most: 6 },
  waves: [
    { bones: /^(low|mid|top)$/, deg: 0.9, every: 3.6, late: 0.18 },
    { bones: /^rope\d_\d+$/, deg: 1.8, every: 2.4, late: 0.08, deeper: 1.05, still: 0.3 },
    { bones: /^bank\d[a-d]$/, deg: 2.2, every: 2.8, late: 0.18 },
  ],
  swells: [{ bones: /^(low|mid|top|belly|womb|lobe\d+)$/, much: 0.04, every: 2.8, late: 0.13 }],
  soft: [
    { bones: /^rope\d_([1-9]|1[01])$/, hz: 2.4, damp: 0.32, share: 0.28, most: 9 },
    { bones: /^horn[LR][2-4]$/, hz: 4, damp: 0.4, share: 0.2, most: 5 },
  ],
  hurt: { // a cloud has nothing to hurt: it boils up from where it was struck. But a hoof that is struck stamps, and every mouth in it cries out at once
    guard: 0, pain: 0.8, give: 1.2,
    dent: { bones: /^(low|mid|top|belly|womb|lobe\d+|bank\d[a-d])$/, push: 0.018, girth: 0.07, reach: 0.24, speed: 0.9, hz: 1.4, damp: 0.24 },
    shy: [{ bones: /^rope\d_\d+$/, deg: 5, reach: 0.35 }, { bones: /^hang\d+[abc]$/, deg: 10, reach: 0.25 }],
    own: [{ over: 1.2, does: [{ bones: /^jaw\d$/, turn: [12, 0, 0], side: 'own', hold: 0.4 }, { bones: /^lip\d$/, turn: [-6, 0, 0], side: 'own', hold: 0.4 }] }],
  },
  habits: [ // The mouths gape, one after another; the top of the cloud tosses its horns.
    { every: [2, 5], over: 1.8, does: [
      { bones: /^jaw[01]$/, turn: [15, 0, 0], side: 'own', to: 0.5 }, { bones: /^jaw[23]$/, turn: [15, 0, 0], side: 'own', from: 0.15, to: 0.65 },
      { bones: /^jaw[45]$/, turn: [15, 0, 0], side: 'own', from: 0.3, to: 0.8 }, { bones: /^jaw[67]$/, turn: [15, 0, 0], side: 'own', from: 0.45 },
    ] },
    { every: [4, 8], over: 1.7, does: [{ bones: /^(mid|top)$/, turn: [-3, 4, 4], beats: 1, late: 0.1 }] },
  ],
};
