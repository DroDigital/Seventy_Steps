/**
 * A lumpish thing under yellow silk that pads and never strides: it rocks from hip to hip, and is never still under there.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { arms, HEAD, legs, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  rig: { // (its silk hangs from the very ground it stands on, and not from what wears it: driven by the hips, the heap went and left its robe standing there)
    hips: 'root', trunk: ['hips', 'spine', 'chest'], neck: ['neck'], head: 'head', beside: /^robe[ABC]\d\d$/,
    arms: arms(null, 'arm*', 'fore*', 'paw*', [0.4, 0.4]), legs: legs('foot*', 'pad*', 'pad*'),
  },
  steps: { turn: { hips: 0.4, chest: 0.15, feet: 0.5 }, stride: [0.75, 1.25], lift: 0.05 },
  carriage: { hips: 6, chest: 4, list: 6, sway: 0.02, bob: 0.006, arms: 7, elbow: 5 },
  breath: { every: 4.8, chest: 1.6, shoulders: 0, belly: 1.2, winded: 0.8 },
  shift: { every: [3, 7], over: 1.8, far: 0.022, list: 3, turn: 1.8 },
  gaze: { chest: 0.24, yaw: 42, up: 18, down: 26, hz: 0.9 },
  lean: { start: 0.3, pace: 3, most: 8 },
  drive: { back: 0.025, down: 0.02, pitch: 5, twist: 6 },
  waves: [
    { bones: /^(spine|chest|neck)$/, deg: 1.8, every: 5.6, late: 0.22 },
    { bones: /^stir[123]$/, deg: 4, every: 2.6, late: 0 },
  ],
  swells: [{ bones: /^(hips|spine|chest)$/, much: 0.035, every: 4.8, late: 0.2 }],
  late: { head: 1.6, fore: 1.6, hand: 3, digits: 0 },
  soft: [
    { bones: /^head$/, hz: 1.9, damp: 0.42, share: 0.3, most: 9 },
    { bones: /^paw[LR]$/, hz: 2.8, damp: 0.38, share: 0.4, most: 15 },
  ],
  bends: [{ bones: /^maskF1$/, most: 7 }, { bones: /^maskF[2-4]$/, most: 9 }, { bones: /^maskB[1-3]$/, most: 6 }, { bones: /^capeB[12]$/, most: 9 }],
  hurt: { // under the silk there is no saying what was hit: the robe goes in, the fall of it runs out to the hem, and something stirs behind the mask; the mask itself is knocked askew
    guard: 0, give: 1.2, pain: 1, looks: 0.35, slow: 1.15, clip: 0.8, knock: { far: 0.042, hz: 1.1, damp: 0.55, tilt: 4.5 },
    dent: { bones: /^(rob[eA-C]*\d+|sw[FLRB]|slv[LR]|cape([FSB][LR])?|hips|spine|chest)$/, push: 0.034, girth: 0.14, reach: 0.25, speed: 1.6, hz: 1.7, damp: 0.24, over: true },
    own: [
      { over: 1.3, does: [{ bones: /^stir[123]$/, turn: [8, 12, 0], beats: 3 }] },
      { at: /^head$/, over: 1.7, does: [{ bones: /^mask$/, turn: [3, -10, 10], hold: 0.45 }, { bones: /^(chest|neck)$/, turn: [-7, -6, 3], hold: 0.25 }] },
      { at: /^arm$/, over: 1.2, does: [{ bones: /^(spine|chest)$/, turn: [4, 6, 4], hold: 0.25 }] },
    ],
  },
  holds: [{ thing: 'flute', by: ['pawL', 'pawR'] }, { thing: 'bare', by: ['pawL'] }], // (`bare`: the paw that shows out of its sleeve as he comes)
  habits: [ // Something stirs behind the silk; it is inclined to you; and under the robe a thing goes over from one side to the other.
    { every: [2.5, 5.5], over: 1.4, does: [{ bones: /^stir[123]$/, turn: [8, 12, 0], beats: 3 }] },
    { every: [4, 9], over: 2.4, does: [{ bones: HEAD, turn: [7, 5, 10], hold: 0.5, late: 0.06 }, { bones: /^chest$/, turn: [3, 0, 0], hold: 0.4 }] },
    { every: [4, 8], over: 1.5, does: [{ bones: TRUNK, turn: [0, 6, 6], beats: 1.5, late: 0.12 }] },
  ],
};
