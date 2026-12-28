/**
 * Borne up on a black thing's wings, whose two sides do not beat to the frame together; the three-lobed eye stays on you.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'mass', trunk: [], head: 'hood' },
  lean: { start: 0.7, pace: 10, most: 16 },
  hover: { far: 0.016, up: 0.022, every: 4.6 },
  gaze: { chest: 0, yaw: 44, up: 20, down: 46, hz: 1.2 },
  waves: [
    { bones: /^wing[LR][3-6][ab]$/, deg: 4, every: 2.7, late: 0.2 },
    { bones: /^wing[LR][12]$/, deg: 2.4, every: 3.9, late: 0.15 },
    { bones: /^(fore|back|side[LR]|skirt)$/, deg: 2.6, every: 3.6, late: 0.2 },
  ],
  swells: [{ bones: /^(mass|hood|fore|back|side[LR]|skirt)$/, much: 0.055, every: 3.8, late: 0.16 }],
  soft: [
    { bones: /^hood$/, hz: 2, damp: 0.45, share: 0.3, most: 9 },
    { bones: /^wing[LR][3-6][ab]$/, hz: 2.4, damp: 0.34, share: 0.35, most: 14 },
    { bones: /^skirt$/, hz: 1.8, damp: 0.32, share: 0.4, most: 13 },
  ],
  hurt: { // its wings miss a beat and it drops out of the air, tipping over the way it was struck; then it beats itself up again
    guard: 0, pain: 0.9, give: 1.3, looks: 0.7, knock: { far: 0.07, hz: 0.8, damp: 0.5, tilt: 6, drop: 0.1, spin: 23 },
    dent: { bones: /^(mass|hood|fore|back|side[LR]|skirt)$/, push: 0.024, girth: 0.09, reach: 0.3, speed: 2, hz: 1.8, damp: 0.2, over: true },
    own: [{ over: 1.3, does: [{ bones: /^wing[LR][12]$/, turn: [0, 0, -13], side: 'pair', to: 0.45, hold: 0.1 }, { bones: /^wing[LR]1$/, turn: [0, 0, 21], side: 'pair', from: 0.35, beats: 2.5, hold: 0.2 }, { bones: /^wing[LR][3-6][ab]$/, turn: [0, 0, -7], side: 'pair', from: 0.35, beats: 2.5, late: 0.05 }] }],
  },
  habits: [ // The wings are shaken out; the hood with the burning eye in it is laid over; the bulk swings round under them.
    { every: [2.5, 5.5], over: 1, does: [{ bones: /^wing[LR]1$/, turn: [0, 0, 14], side: 'pair', beats: 2.5 }, { bones: /^wing[LR](2|[3-6][ab])$/, turn: [0, 0, 6], side: 'pair', beats: 2.5, late: 0.06 }] },
    { every: [3.5, 7.5], over: 2.2, does: [{ bones: /^hood$/, turn: [4, 11, 17], hold: 0.5 }] },
    { every: [5, 10], over: 2.6, does: [{ bones: /^mass$/, turn: [0, 13, 7], beats: 1 }, { bones: /^skirt$/, turn: [9, 0, 0], beats: 1, from: 0.1 }] },
  ],
};
