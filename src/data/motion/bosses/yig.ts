/**
 * The father of serpents: a man's trunk reared out of a coil, the head held level while the rest sways; the coil goes the way he goes,
 * and its end comes last.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, GIANT } from '../motionKinds';
import { arms } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...GIANT,
  skin: [{ of: /^wing/, not: /^nape$/ }], // (its maker hung the wings' ends in part on the nape)
  rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck', 'nape'], head: 'head', arms: arms('scap*', 'arm*', 'fore*', 'hand*', [0.6, 0.6]), base: 'coil1' },
  steps: { turn: { hips: 0.12, chest: 0.05, feet: 0.72 }, stride: [0.8, 1.35] },
  carriage: { hips: 6, chest: 6, list: 3, sway: 0.014, bob: 0.006, arms: 9, elbow: 7 },
  serpent: { line: /^(coil\d+|tail\d|rattle)$/, coil: /^(coil\d+|tail1)$/, shoots: /^yig_(strike|fangs|slither)$/ },
  breath: { every: 4.4, chest: 1.9, shoulders: 1.5, belly: 0.8, winded: 0.9 },
  shift: null,
  gaze: { chest: 0.16, yaw: 60, up: 34, down: 42, hz: 1.7 },
  lean: { start: 0.42, pace: 5, most: 11 },
  waves: [
    { bones: /^(hips|spine|chest)$/, deg: 1.6, every: 4.8, late: 0.18 },
    { bones: /^coil([2-9]|1\d)$/, deg: 1.3, every: 5, late: 0.09, axes: [1, 0] },
    { bones: /^wing(tip)?[LR]$/, deg: 4, every: 4.4, late: 0.2 },
  ],
  soft: [
    { bones: /^head$/, hz: 2.4, damp: 0.55, share: 0.2, most: 7 },
    { bones: /^hand[LR]$/, hz: 3.2, damp: 0.42, share: 0.38, most: 16 },
    { bones: /^wing(tip)?[LR]$/, hz: 2, damp: 0.34, share: 0.35, most: 14 },
    { bones: /^tongue\d$/, hz: 5, damp: 0.3, share: 0.5, most: 22 },
  ],
  hurt: { // struck, he draws back and rears as a snake does before it strikes, his chin tucked and his wings half out, and the rattle goes
    give: 1.5, pain: 1.35, looks: 0.4, slow: 0.95,
    own: [
      cries(17, 1),
      { not: /^(head|wing|tail)$/, over: 1.3, does: [{ bones: /^(spine|chest)$/, turn: [-9, 0, 0], hold: 0.35 }, { bones: /^(neck|nape)$/, turn: [-14, 0, 0], hold: 0.35, late: 0.04 }, { bones: /^head$/, turn: [27, 0, 0], hold: 0.35, late: 0.06 }] },
      { at: /^head$/, over: 1.3, does: [{ bones: /^(neck|nape)$/, turn: [7, -12, -9], hold: 0.25 }, { bones: /^head$/, turn: [0, 10, 9], beats: 2.5, from: 0.2 }] }, // (his neck goes round on itself, and he shakes his head as a snake does with a bitten one)
      { at: /^wing$/, over: 1.4, does: [{ bones: /^wing[LR]$/, turn: [0, 26, -20], hold: 0.4 }, { bones: /^wingtip[LR]$/, turn: [0, 30, 0], hold: 0.4, late: 0.04 }, { bones: /^(spine|chest)$/, turn: [0, 6, 6], hold: 0.3 }] },
      { at: /^wing$/, over: 1.2, does: [{ bones: /^wing[LR]$/, turn: [0, -12, 22], side: 'far', beats: 2 }] },
      { at: /^tail$/, over: 1.5, does: [{ bones: /^coil([3-9]|1[0-5])$/, turn: [0, 5, 0], beats: 1.5, late: 0.03, side: 'own' }, { bones: /^(hips|spine)$/, turn: [-3, 9, 0], hold: 0.35 }] }, // (the coil is drawn in from it, bend by bend, and he turns to see)
      { over: 1.7, does: [{ bones: /^tail[12]$/, turn: [12, 0, 0], hold: 0.5 }, { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 9 }] },
      { not: /^wing$/, over: 1.2, does: [{ bones: /^wing[LR]$/, turn: [0, -14, 20], side: 'pair' }, { bones: /^wingtip[LR]$/, turn: [0, -8, 8], side: 'pair', late: 0.08 }] },
    ],
  },
  habits: [ // The rattle; the tongue; the head weaving level over a neck that bends under it; the wings half opened.
    { every: [2.5, 5], over: 1.5, does: [{ bones: /^tail[12]$/, turn: [11, 0, 0], hold: 0.5 }, { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 9 }] },
    { every: [1.6, 4], over: 0.6, does: [{ bones: /^jaw$/, turn: [7, 0, 0], hold: 0.4 }, { bones: /^tongue[12]$/, turn: [-14, 0, 0], beats: 2, late: 0.08 }] },
    { every: [3.5, 7], over: 2.6, does: [{ bones: /^(neck|nape)$/, turn: [0, 6, 9], beats: 1 }, { bones: /^head$/, turn: [0, -8, -17], beats: 1 }] },
    { every: [6, 12], over: 1.7, does: [{ bones: /^wing[LR]$/, turn: [0, -11, 17], side: 'pair' }, { bones: /^wingtip[LR]$/, turn: [0, -7, 9], side: 'pair', late: 0.08 }] },
  ],
};
