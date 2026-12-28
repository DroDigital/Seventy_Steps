/**
 * Crouched, arms hung forward, the head craned; an insolent stride, hips rolled and the shoulders thrown back against them. Later she has
 * her wings.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN, MAN_SOFT } from '../motionKinds';
import { COLLAR, FORE, HAND, HEAD } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  carriage: { hips: 11, chest: 9.5, list: 7, sway: 0.019, bob: 0.012, arms: 20, elbow: 15 },
  breath: { every: 3.3, chest: 3.2, shoulders: 3.4, belly: 0.7, winded: 1.2 },
  shift: { every: [2.4, 5], over: 1.1, far: 0.034, list: 5.8, turn: 5 },
  gaze: { chest: 0.2, yaw: 62, up: 40, down: 36, hz: 2.3 },
  waves: [{ bones: /^wing(fore|tip)?[LR]$/, deg: 3, every: 3.8, late: 0.16, deeper: 1.25 }],
  soft: [...MAN_SOFT, { bones: /^wing(fore|tip)[LR]$/, hz: 2, damp: 0.34, share: 0.35, most: 14 }],
  hurt: { // a cat's answer: she bends round it and spits, and the claws of the other hand are up before she has straightened. Once she has wings, both start open
    back: 1.15, looks: 0.45, slow: 0.85,
    own: [
      cries(20, 0.7),
      { over: 0.9, does: [{ bones: /^arm[LR]$/, turn: [-20, 0, -12], side: 'far' }, { bones: /^fore[LR]$/, turn: [-36, 0, 0], side: 'far', from: 0.04 }] },
      { over: 0.95, does: [{ bones: /^wing[LR]$/, turn: [0, -10, 16], side: 'pair', hold: 0.1 }, { bones: /^wing(fore|tip)[LR]$/, turn: [0, 8, 10], side: 'pair', hold: 0.1, late: 0.08 }] },
    ],
  },
  habits: [ // She tosses her head, rolls one shoulder and then the other, tries her claws; and once she has wings she ruffles them.
    { every: [4, 8], over: 1.1, does: [{ bones: HEAD, turn: [-13, 8, 6], hold: 0.05, late: 0.08 }, { bones: /^chest$/, turn: [-5, 0, 0], hold: 0.1 }] },
    { every: [4, 8], over: 1.6, does: [{ bones: COLLAR, turn: [0, 11, 13], to: 0.7 }, { bones: COLLAR, turn: [0, -11, -13], side: 'far', from: 0.3 }, { bones: /^chest$/, turn: [0, 8, 5], beats: 1 }] },
    { every: [6, 11], over: 1.3, does: [{ bones: FORE, turn: [-14, 6, 0], side: 'pair', hold: 0.4 }, { bones: HAND, turn: [16, 0, 0], side: 'pair', beats: 2 }] },
    { every: [3, 6], over: 1.1, from: 1, does: [{ bones: /^wing[LR]$/, turn: [0, -6, 15], side: 'pair', beats: 1.5 }, { bones: /^wing(fore|tip)[LR]$/, turn: [0, 6, 9], side: 'pair', beats: 1.5, late: 0.09 }] },
  ],
};
