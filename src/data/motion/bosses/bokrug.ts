/**
 * The water lizard: on its belly at first, then high on its forelegs, the weight going from side to side and the long tail after it.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST, HEAD_SOFT, TAIL_SOFT } from '../motionKinds';
import { legs } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...BEAST,
  lies: /^tail\d/,
  rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck', 'nape'], head: 'head', legs: [...legs('hand*', 'arm*', 'paw*'), ...legs('foot*', 'thigh*', 'foot*')] },
  carriage: { hips: 8, chest: 6, list: 4, sway: 0.018, bob: 0.012, arms: 0, elbow: 0, arch: 6 },
  breath: { every: 3.4, chest: 1.6, shoulders: 0, belly: 1.4, winded: 1.2 },
  shift: { every: [3, 7], over: 1.6, far: 0.02, list: 2.2, turn: 2 },
  gaze: { chest: 0.1, yaw: 60, up: 34, down: 34, hz: 1.3 },
  waves: [
    { bones: /^tail[1-5]$/, deg: 2.6, every: 4.4, late: 0.13, deeper: 1.12, axes: [1, 0.1] },
    { bones: /^fin\d+$/, deg: 2.4, every: 3, late: 0 },
  ],
  swells: [{ bones: /^(chest|neck)$/, much: 0.03, every: 3.4, late: 0.18 }],
  soft: [HEAD_SOFT, TAIL_SOFT],
  hurt: { // a lizard's answer: its head is at the place with the jaws open, and the tail comes round the other way after whatever did it; the sail of it shivers
    guard: 0, looks: 0.9,
    own: [
      { over: 1, does: [{ bones: /^jaw$/, turn: [15, 0, 0], from: 0.1, hold: 0.35 }] },
      { not: /^tail$/, over: 1.2, does: [{ bones: /^tail[1-5]$/, turn: [0, -11, 0], hold: 0.1, late: 0.07 }] },
      { at: /^head$/, over: 1, does: [{ bones: /^(neck|nape|head)$/, turn: [0, 6, 6], beats: 2, from: 0.15 }, { bones: /^(neck|nape)$/, turn: [-8, 0, 0], from: 0.02, to: 0.92, hold: 0.35 }, shaped({ pouch: 0.62 }, { from: 0.04, to: 0.9, hold: 0.3 })] }, // (and it lifts its head to blow out the pouch of its throat, clear of the ground)
      { over: 0.9, does: [{ bones: /^fin\d+$/, turn: [9, 0, 0], beats: 3 }] },
    ],
  },
  habits: [ // It gapes as a crocodile does; the sail goes up; the tail is drawn round; the head is cast from side to side.
    { every: [5, 9], over: 1.8, does: [{ bones: /^jaw$/, turn: [21, 0, 0], hold: 0.45 }, { bones: /^(neck|nape|head)$/, turn: [-5, 0, 0], hold: 0.4 }] },
    { every: [3, 6], over: 1.1, does: [{ bones: /^fin\d+$/, turn: [14, 0, 0], beats: 1.5 }] },
    { every: [3, 7], over: 1.8, does: [{ bones: /^tail[1-5]$/, turn: [0, 9, 0], beats: 1, late: 0.08 }] },
    { every: [5, 10], over: 2, does: [{ bones: /^(neck|nape|head)$/, turn: [2, 8, 0], beats: 1.5, late: 0.06 }] },
  ],
};
