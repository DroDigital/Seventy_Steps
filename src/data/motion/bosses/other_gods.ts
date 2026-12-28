/**
 * "They dance slowly, awkwardly, and absurdly": the weight over one foot, the trunk a beat late, the arms last of all.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { GIANT } from '../motionKinds';
import { legs } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...GIANT,
  lies: /^feel\d/,
  rig: { hips: 'hips', trunk: ['t1', 't2', 't3', 't4'], head: 't5', legs: legs('sole*', 'thigh*', 'foot*'), hands: legs('paw*', 'arm*_0', 'paw*', 'arm*_3'), limbs: /^(arm(R|L|RR|LL)_\d|(paw|pad)(R|L|RR|LL))$/ },
  steps: { turn: { hips: 0.45, chest: 0.12, feet: 0.5 }, stride: [0.75, 1.3], lift: 0.09, quick: 1.15 },
  carriage: { hips: 6, chest: 5, list: 4, sway: 0.014, bob: 0.012, arms: 0, elbow: 0 },
  breath: null,
  shift: null,
  gaze: null,
  late: null,
  swells: [{ bones: /^(belly|rump|flank[LR]|back)$/, much: 0.045, every: 3.6, late: 0.14 }],
  soft: [
    { bones: /^t5$/, hz: 1.8, damp: 0.4, share: 0.25, most: 8 },
    { bones: /^arm(R|L|RR|LL)_[2-7]$/, hz: 2, damp: 0.34, share: 0.25, most: 9 },
    { bones: /^(snout|tip|feel\d+_\d)$/, hz: 3, damp: 0.34, share: 0.4, most: 14 },
  ],
  hurt: { // they dance awkwardly and absurdly, and a blow puts them out of step: the trunk swings the wrong way, the four arms go after it, and the foot is late
    guard: 0, give: 1.4, back: 0.85, damp: 0.7, pain: 1.1, looks: 0, clip: 0.7, knock: { far: 0.045, hz: 0.9, damp: 0.35, tilt: 5 },
    dent: { bones: /^(belly|rump|flank[LR]|back)$/, push: 0.012, girth: 0.06, reach: 0.25, speed: 1.4, hz: 1.9, damp: 0.2, over: true },
    own: [
      { not: /^(head|leg)$/, over: 1.6, does: [{ bones: /^t[345]$/, turn: [0, 8, 6], beats: 1, late: 0.06 }, { bones: /^arm(R|L|RR|LL)_[0-3]$/, turn: [0, 0, 8], side: 'pair', beats: 1, late: 0.05 }] },
      { at: /^head$/, over: 1.6, does: [{ bones: /^t[45]$/, turn: [-9, 0, -7], beats: 1.5, late: 0.05 }, { bones: /^arm(R|L|RR|LL)_[0-3]$/, turn: [-10, 0, 0], late: 0.05 }] },
      { at: /^leg$/, over: 1.6, does: [{ bones: /^t[1-3]$/, turn: [5, 0, -7], late: 0.05 }, { bones: /^arm(R|L|RR|LL)_[0-3]$/, turn: [0, 0, 13], side: 'pair', late: 0.05 }] },
      { over: 1.4, does: [{ bones: /^feel\d+_\d$/, turn: [-9, 0, 0], side: 'own' }] },
    ],
  },
  habits: [ // It nods to its own pipes; the feelers are shaken; two arms go up for no reason.
    { every: [2.5, 5], over: 1.8, does: [{ bones: /^t[45]$/, turn: [7, 0, 4], beats: 2, late: 0.05 }, { bones: /^(snout|tip)$/, turn: [10, 0, 0], beats: 2, from: 0.08, late: 0.05 }] },
    { every: [4, 8], over: 1.4, does: [{ bones: /^feel\d+_\d$/, turn: [-13, 0, 0], side: 'own', beats: 1.5, late: 0.05 }] },
    { every: [5, 10], over: 2, does: [{ bones: /^arm(R|L|RR|LL)_[0-3]$/, turn: [-4, 0, 11], hold: 0.2, late: 0.04 }] },
  ],
};
