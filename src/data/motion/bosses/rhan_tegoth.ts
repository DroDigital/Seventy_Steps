/**
 * Six limbs, each of many joints, about a globe with a snout that smells its way to you.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { legs } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...BEAST,
  rig: { hips: 'root', trunk: ['breast'], head: 'head', legs: [...legs('clawf*', 'f*0', 'pawf*', 'f*2'), ...legs('clawh*', 'h*0', 'pawh*', 'h*2')], limbs: /^(m[LR]\d|pawm[LR]|prob\d)$/ },
  steps: { turn: { hips: 0.25, chest: 0.05, feet: 0.45 }, stride: [0.72, 1.32] },
  carriage: { hips: 5, chest: 4, list: 4, sway: 0.016, bob: 0.014, arms: 0, elbow: 0 },
  breath: { every: 3.2, chest: 1.2, shoulders: 0, belly: 0.6, winded: 1.2 },
  gaze: { chest: 0.15, yaw: 44, up: 30, down: 34, hz: 1.2 },
  waves: [
    { bones: /^prob[0-4]$/, deg: 5, every: 2.8, late: 0.16, deeper: 1.12, still: 0.3 },
    { bones: /^lock\d[ab]$/, deg: 4, every: 3, late: 0.2 },
    { bones: /^m[LR][1-4]$/, deg: 2, every: 3.6, late: 0.18 },
  ],
  swells: [{ bones: /^(low|breast|fur[BHTM]|gill\d[LR])$/, much: 0.035, every: 3.2, late: 0.15 }],
  soft: [
    { bones: /^head$/, hz: 2, damp: 0.5, share: 0.22, most: 8 },
    { bones: /^prob[1-4]$/, hz: 2.4, damp: 0.32, share: 0.35, most: 14 },
  ],
  hurt: { // the limb that was struck folds up with its claw shut and the globe of it settles on the others; its snout is drawn in and its gills stand open
    guard: 0, give: 1.4, pain: 1.35, looks: 0.6, draws: 1.2,
    dent: { bones: /^(low|breast|fur[BHTM])$/, push: 0.022, girth: 0.08, reach: 0.25, speed: 1.6, hz: 2.2, damp: 0.24, over: true },
    shy: [{ bones: /^prob\d$/, deg: 15, reach: 0.7 }, { bones: /^lock\d[ab]$/, deg: 10, reach: 0.3 }],
    own: [
      { over: 1, does: [{ bones: /^gill\d[LR]$/, turn: [0, 22, 0], side: 'pair', beats: 1.5 }, shaped({ gill: 0.75 }, { hold: 0.35 })] },
      { at: /^(proboscis|head)$/, over: 1.1, does: [{ bones: /^head$/, turn: [-10, -9, 5], hold: 0.2 }, { bones: /^prob[0-2]$/, turn: [15, 0, 0], hold: 0.35, late: 0.04 }, shaped({ lid0: 0.95, lid1: 0.95, lid2: 0.95 }, { to: 0.65, hold: 0.55 })] },
    ],
  },
  habits: [ // The snout goes out and smells you; the gills flare; the claws of a spare limb open and shut.
    { every: [2.5, 5.5], over: 1.9, does: [{ bones: /^prob[0-4]$/, turn: [-8, 0, 0], hold: 0.4, late: 0.04 }, { bones: /^prob[1-4]$/, turn: [0, 9, 0], beats: 2, from: 0.2 }] },
    { every: [3, 7], over: 1, does: [{ bones: /^gill\d[LR]$/, turn: [0, 21, 0], side: 'pair', beats: 1.5 }] },
    { every: [3, 6], over: 1.3, does: [{ bones: /^m[LR][0-2]$/, turn: [-7, 0, 6] }, { bones: /^jawAm[LR]$/, turn: [14, 0, 0], beats: 2 }, { bones: /^jawBm[LR]$/, turn: [-14, 0, 0], beats: 2 }] },
    { every: [5, 10], over: 2, does: [{ bones: /^head$/, turn: [0, 11, 11], beats: 1 }, { bones: /^breast$/, turn: [0, 0, 5], beats: 1 }] },
  ],
};
