/**
 * Five heads for each forepaw, and a tread the ground shakes under: the weight is brought over each foot before the next comes up.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { HEAD, legs } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...BEAST,
  skin: [{ of: /^(arm|fore)[LR]/, not: /^(spine|neck|chest)$/ }], // (its maker hung its arms in part on its back)
  rig: { hips: 'pelvis', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head', legs: [...legs('palm*', 'arm*', 'paw*'), ...legs('foot*', 'thigh*', 'foot*')] },
  steps: { turn: { hips: 0.28, chest: 0.1, feet: 0.5 }, stride: [0.75, 1.3] },
  carriage: { hips: 6, chest: 6, list: 4, sway: 0.016, bob: 0.013, arms: 0, elbow: 0, arch: 7 },
  breath: { every: 3.2, chest: 2, shoulders: 0, belly: 1.4, winded: 1 },
  shift: { every: [3, 7], over: 1.6, far: 0.018, list: 2.2, turn: 1.8 },
  gaze: { chest: 0.12, yaw: 42, up: 14, down: 18, hz: 1.3 }, // (seen from under it: bowed further it shows a crown and hides the maw)
  waves: [
    { bones: /^tail[1-3]$/, deg: 3.4, every: 3.6, late: 0.17, deeper: 1.15 },
    { bones: /^paw[LR]_(h\d|t\d[ab])$/, deg: 2.4, every: 2.2, late: 0.18 },
    { bones: /^lip[LR]\d(tip)?$/, deg: 3.5, every: 2.4, late: 0.2 },
  ],
  soft: [
    { bones: /^head$/, hz: 2.2, damp: 0.55, share: 0.2, most: 7 },
    { bones: /^tail[1-3]$/, hz: 1.8, damp: 0.32, share: 0.32, most: 14 },
    { bones: /^lip[LR]\d(tip)?$/, hz: 4, damp: 0.34, share: 0.45, most: 18 },
  ],
  hurt: { // too much of it to be moved: the heads of that forepaw start back from the blade and snap at it, its lips draw off its teeth and the tail goes over
    guard: 0, give: 1.4, pain: 1.25, looks: 0.6, dwells: 0.6,
    own: [
      { at: /^(paw|arm)[LR]$/, over: 1.1, does: [{ bones: /^paw[LR]_h\d$/, turn: [-15, 0, 0], beats: 2 }, { bones: /^paw[LR]_j\d$/, turn: [12, 0, 0], beats: 2, from: 0.1 }] },
      { at: /^trunk$/, over: 1.7, does: [shaped({ breathe: -1, heave: -1 }, { to: 0.4, hold: 0.3 }), shaped({ breathe: 1, heave: 1 }, { from: 0.32, to: 0.7, hold: 0.15 }), shaped({ breathe: 1, heave: 0.8 }, { from: 0.66, hold: 0.1 })] }, // (its breath is knocked out of it, and it heaves for it twice)
      { over: 1.1, does: [{ bones: /^lip[LR]\d$/, turn: [-14, 0, 0], side: 'pair' }, { bones: /^tail[0-2]$/, turn: [0, 13, 0], beats: 1, late: 0.1 }, { bones: /^jaw$/, turn: [11, 0, 0], to: 0.8 }] },
    ],
  },
  habits: [ // The five heads of a paw look about them, each its own way; the lips are drawn off the teeth; the tail goes over.
    { every: [2.5, 5.5], over: 1.3, does: [{ bones: /^paw[LR]_h[024]$/, turn: [-14, 8, 0], beats: 1.5 }, { bones: /^paw[LR]_h[13]$/, turn: [-11, -10, 0], beats: 1.5, from: 0.12 }, { bones: /^paw[LR]_j\d$/, turn: [14, 0, 0], beats: 2, from: 0.05 }] },
    { every: [4, 8], over: 1.4, does: [{ bones: /^lip[LR]\d$/, turn: [-13, 0, 0], side: 'pair', hold: 0.4 }, { bones: /^jaw$/, turn: [10, 0, 0], hold: 0.35 }, { bones: HEAD, turn: [-4, 0, 6], hold: 0.35 }] },
    { every: [4, 9], over: 1.6, does: [{ bones: /^tail[0-2]$/, turn: [0, 14, 0], beats: 1, late: 0.09 }] },
    { every: [6, 12], over: 1.7, does: [{ bones: HEAD, turn: [4, 9, 6], beats: 1.5, late: 0.06 }] },
  ],
};
