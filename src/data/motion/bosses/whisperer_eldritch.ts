/**
 * One of the Outer Ones, held up by its wings: the many-jointed legs hang under it and come after it.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'thorax', trunk: [], head: 'head', limbs: /^(leg[ABC][LR]\d|nip[ABC][LR]|abd\d)$/ },
  hover: { far: 0.012, up: 0.02, every: 3.8 },
  gaze: { chest: 0, yaw: 48, up: 32, down: 40, hz: 2.2 },
  lean: { start: 0.55, pace: 9, most: 14 },
  waves: [
    { bones: /^abd[1-4]$/, deg: 3, every: 3.4, late: 0.17, deeper: 1.15 },
    { bones: /^leg[ABC][LR][1-3]$/, deg: 4.2, every: 3, late: 0.2, still: 0.1 },
  ],
  swells: [{ bones: /^abd[1-4]$/, much: 0.045, every: 1.5, late: 0.13, tall: 0.4 }],
  soft: [
    { bones: /^head$/, hz: 3, damp: 0.5, share: 0.25, most: 9 },
    { bones: /^abd[1-4]$/, hz: 2.6, damp: 0.34, share: 0.3, most: 11 },
    { bones: /^(leg[ABC][LR][23]|nip[ABC][LR])$/, hz: 3, damp: 0.32, share: 0.4, most: 17 },
  ],
  hurt: { // it drops as its wings miss, every jointed leg snatched in under it and its body curled over them, and it buzzes itself level again; struck in a wing it goes over on that side
    guard: 0, looks: 0.6, slow: 0.85, draws: 0.8, knock: { far: 0.05, hz: 1, damp: 0.5, tilt: 4, drop: 0.05, spin: 24 },
    shy: [{ bones: /^leg[ABC][LR][1-3]$/, deg: 12, reach: 1 }, { bones: /^feel[LMR]\d$/, deg: 16, reach: 0.6 }],
    own: [
      { not: /^wing$/, over: 1, does: [{ bones: /^wingArm[LR]$/, turn: [0, 0, 14], side: 'pair', beats: 5 }, { bones: /^abd[1-4]$/, turn: [-9, 0, 0], hold: 0.35, late: 0.04 }] },
      { at: /^wing$/, over: 1.3, does: [{ bones: /^thorax$/, turn: [0, 0, -17], hold: 0.25 }, { bones: /^wingArm[LR]$/, turn: [0, 38, -26], hold: 0.35 }, { bones: /^wingF\d[LR]$/, turn: [0, 24, 0], hold: 0.35, late: 0.03 }] }, // (that one is folded in, and the other beats for two)
      { at: /^wing$/, over: 1.3, does: [{ bones: /^wingArm[LR]$/, turn: [0, 0, 24], side: 'far', beats: 6, hold: 0.4 }, { bones: /^abd[1-4]$/, turn: [-4, 0, 9], hold: 0.25, late: 0.05 }] },
    ],
  },
  habits: [ // The feelers go; the wings buzz and are still; the head is laid over further than a head goes; the nippers work.
    { every: [2, 4.5], over: 1.1, does: [{ bones: /^feel[LMR]\d$/, turn: [-11, 10, 0], side: 'own', beats: 2, late: 0.06 }] },
    { every: [3, 6.5], over: 0.9, does: [{ bones: /^wingArm[LR]$/, turn: [0, 0, 12], side: 'pair', beats: 5 }, { bones: /^wingF\d[LR]$/, turn: [0, 0, 6], side: 'pair', beats: 5, late: 0.04 }] },
    { every: [3.5, 7.5], over: 1.7, does: [{ bones: /^head$/, turn: [0, 10, 21], hold: 0.6 }] },
    { every: [3, 6], over: 1, does: [{ bones: /^nip[ABC][LR]$/, turn: [22, 0, 0], side: 'own', beats: 2.5 }, { bones: /^leg[ABC][LR]3$/, turn: [-9, 0, 0], side: 'own', beats: 1 }] },
  ],
};
