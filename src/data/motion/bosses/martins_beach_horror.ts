/**
 * Reared on its forelegs, a slow breath drawn through the gills; it does not walk, it heaves itself up the sand.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { legs } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...BEAST,
  skin: [{ of: /^foot/, not: /^spine/ }],
  rig: { hips: 'root', trunk: ['spine1'], head: 'head', legs: legs('foot*', 'foreleg*', 'foot*') },
  steps: { turn: { hips: 0.3, chest: 0.1, feet: 0.45 }, stride: [0.75, 1.25], lift: 0.06 },
  carriage: { hips: 3, chest: 4, list: 3, sway: 0.012, bob: 0.01, arms: 0, elbow: 0 },
  breath: { every: 3.8, chest: 1.6, shoulders: 0, belly: 0.8, winded: 1 },
  shift: { every: [3, 7], over: 2, far: 0.016, list: 2, turn: 1.6 },
  gaze: { chest: 0.12, yaw: 48, up: 22, down: 42, hz: 1, plumb: /^rope/ },
  waves: [
    { bones: /^spine[2-6]$/, deg: 2.6, every: 4.2, late: 0.15, deeper: 1.1, axes: [1, 0.15] },
    { bones: /^rope[2-6]$/, deg: 4, every: 3, late: 0.15 },
  ],
  swells: [{ bones: /^gill[LR]$/, much: 0.14, every: 3.8, late: 0 }],
  soft: [
    { bones: /^head$/, hz: 1.8, damp: 0.48, share: 0.25, most: 8 },
    { bones: /^jaw$/, hz: 2.6, damp: 0.42, share: 0.3, most: 7 },
    { bones: /^spine[3-6]$/, hz: 1.5, damp: 0.36, share: 0.25, most: 9 },
    { bones: /^rope[2-6]$/, hz: 2.2, damp: 0.3, share: 0.4, most: 15 },
  ],
  hurt: { // the head goes up and the gills stand open; it rocks on its two forelegs, a bend runs away down the length of it, and the rope swings about its jaw
    guard: 0, looks: 0.5,
    own: [
      { over: 1.2, does: [{ bones: /^jaw$/, turn: [14, 0, 0] }, { bones: /^gill[LR]$/, turn: [0, 18, 0], side: 'pair', beats: 1.5 }] },
      { not: /^head$/, over: 1.2, does: [{ bones: /^head$/, turn: [-9, 0, 4], hold: 0.2 }] },
      { over: 1.4, does: [{ bones: /^spine[2-5]$/, turn: [0, 6, 0], beats: 1, late: 0.08 }] },
    ],
  },
  habits: [ // It gapes for breath with its gills standing out; a bend runs away down the length of it; it shakes its head at the rope.
    { every: [4, 8], over: 2, does: [{ bones: /^jaw$/, turn: [16, 0, 0], hold: 0.4 }, { bones: /^gill[LR]$/, turn: [0, 19, 0], side: 'pair', beats: 2 }, { bones: /^head$/, turn: [-7, 0, 0], hold: 0.4 }] },
    { every: [4, 8], over: 2.2, does: [{ bones: /^spine[2-6]$/, turn: [0, 7, 0], beats: 1, late: 0.09 }] },
    { every: [6, 12], over: 1.2, does: [{ bones: /^head$/, turn: [0, 8, 6], beats: 2.5 }] },
  ],
};
