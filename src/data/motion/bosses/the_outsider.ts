/**
 * "A hideous hollow breathing", slow and deep; a heavy stagger, the trunk rolled over each foot, the arms loose from the shoulders.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { FINGERS, MAN } from '../motionKinds';
import { ARM, FORE, HAND, HEAD, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  skin: [{ of: /^thigh/, not: /^f\d/ }], // (its maker hung its thighs in part on its fingers)
  steps: { turn: { hips: 0.5, chest: 0.14, feet: 0.56 }, stride: [0.72, 1.3], lift: 0.05, quick: 1.15 },
  carriage: { hips: 7, chest: 5, list: 8, sway: 0.027, bob: 0.017, arms: 16, elbow: 5 },
  breath: { every: 4.6, chest: 4.8, shoulders: 5, belly: 1.2, winded: 0.9 },
  shift: { every: [2.4, 5.5], over: 1.5, far: 0.037, list: 5.4, turn: 4 },
  gaze: { chest: 0.2, yaw: 54, up: 34, down: 34, hz: 1.1 },
  lean: { start: 0.5, pace: 5.5, most: 12 },
  soft: [
    { bones: /^head$/, hz: 1.9, damp: 0.45, share: 0.32, most: 13 },
    { bones: /^hand[LR]$/, hz: 2.8, damp: 0.36, share: 0.5, most: 22 },
    { bones: FINGERS, hz: 4, damp: 0.34, share: 0.5, most: 20 },
  ],
  hurt: { // rotten in every joint: what is struck flies loose and swings on, and he nearly goes over with it before he has hauled himself upright
    give: 1.4, back: 0.75, damp: 0.5, pain: 0.7, looks: 0.25, slow: 1.3, knock: { far: 0.05, hz: 1.1, damp: 0.5, tilt: 4 },
    own: [
      { at: /^head$/, over: 1.6, does: [{ bones: /^(neck|head)$/, turn: [7, 0, 13], hold: 0.45 }] },
      { not: /^(head|arm)$/, over: 1.3, does: [{ bones: /^arm[LR]$/, turn: [-10, 0, 17], side: 'pair', hold: 0.1 }] },
    ],
  },
  habits: [ // His head lolls and is hauled upright; an arm jerks as if on a string; he reaches out to you, as he did to the glass.
    { every: [3.5, 7], over: 1.8, does: [{ bones: HEAD, turn: [6, 0, 14], hold: 0.35, late: 0.05 }, { bones: TRUNK, turn: [2, 0, 4], hold: 0.3 }] },
    { every: [4, 8], over: 0.8, does: [{ bones: ARM, turn: [-9, 0, 7], beats: 2 }, { bones: FORE, turn: [-16, 0, 0], beats: 3 }] },
    { every: [7, 13], over: 2.6, does: [{ bones: ARM, turn: [-30, 0, 5], hold: 0.45 }, { bones: FORE, turn: [-12, 0, 0], from: 0.06, hold: 0.45 }, { bones: HAND, turn: [-18, 0, 0], from: 0.12, hold: 0.45 }, { bones: TRUNK, turn: [4, 4, 0], hold: 0.4 }] },
  ],
};
