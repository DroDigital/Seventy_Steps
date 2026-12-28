/**
 * A woman's shape over eight tentacles for legs: they plant where they are set, and what they carry sways over them.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, GIANT } from '../motionKinds';
import { ARM, arms, HEAD, many, odd, run, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...GIANT,
  rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head', arms: arms('clav*', 'arm*', 'fore*', 'hand*'), legs: many('plant#', 'st#_1', 'tl#_1', run(8), odd, 'st#_3'), limbs: /^mw\d_\d$/ },
  steps: { turn: { hips: 0.4, chest: 0.12, feet: 0.45 }, stride: [0.75, 1.3] },
  carriage: { hips: 7, chest: 7, list: 4.5, sway: 0.018, bob: 0.012, arms: 14, elbow: 12 },
  breath: { every: 4, chest: 2.1, shoulders: 2, belly: 0.9, winded: 1 },
  shift: { every: [3, 6], over: 1.8, far: 0.022, list: 3, turn: 2.6 },
  waves: [{ bones: /^tl\d_[2-4]$/, deg: 4, every: 2.8, late: 0.18 }],
  swells: [{ bones: /^under$/, much: 0.05, every: 4, late: 0 }],
  soft: [
    { bones: /^head$/, hz: 2.2, damp: 0.52, share: 0.24, most: 8 },
    { bones: /^hand[LR]$/, hz: 3, damp: 0.42, share: 0.38, most: 15 },
    { bones: /^([fc][123]|th)[LR]$/, hz: 3.8, damp: 0.36, share: 0.42, most: 16 },
  ],
  hurt: { // the tendril that was cut is snatched off the ground and those beside it shrink; her crest goes up, her arms come out, and the mouths at her back turn on you
    looks: 0.6, slow: 1.05, give: 1.2,
    shy: [{ bones: /^tl\d_[234]$/, deg: 12, reach: 0.16 }, { bones: /^mw\d_[1-8]$/, deg: 7, after: 'foe', reach: 1.1 }],
    own: [
      cries(14, 0.9),
      { over: 1.1, does: [{ bones: /^crest$/, turn: [-15, 0, 0] }, { bones: /^gill[LR]$/, turn: [0, 16, 0], side: 'pair', beats: 1.5 }] },
      { at: /^leg$/, over: 1.3, does: [{ bones: /^arm[LR]$/, turn: [-6, 0, 18], side: 'pair', hold: 0.2 }] },
    ],
  },
  habits: [ // Her crest goes up and her gills flare; the mouths at her back turn about; her arms come out from her sides and sink again.
    { every: [3, 6], over: 1.4, does: [{ bones: /^crest$/, turn: [-17, 0, 0], hold: 0.35 }, { bones: /^gill[LR]$/, turn: [0, 17, 0], side: 'pair', beats: 2 }, { bones: HEAD, turn: [-6, 0, 0], hold: 0.35 }] },
    { every: [4, 8], over: 2, does: [{ bones: /^mw\d_[1-8]$/, turn: [0, 4, 0], side: 'own', beats: 1.5, late: 0.03 }] },
    { every: [5, 10], over: 2.2, does: [{ bones: TRUNK, turn: [0, 5, 4], beats: 1, late: 0.1 }, { bones: ARM, turn: [0, 0, 10], side: 'pair', hold: 0.3 }, { bones: HEAD, turn: [0, 5, 7], beats: 1, from: 0.12 }] },
  ],
};
