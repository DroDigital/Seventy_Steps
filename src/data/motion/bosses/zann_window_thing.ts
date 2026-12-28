/**
 * The window, and what plays at it: the curtains breathe with what is outside; the player looks at nothing, and has not for a long time.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HEAD } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head' },
  steps: null,
  waves: [
    { bones: /^cur[LR][ab][1-7]$/, deg: 1.6, every: 4.4, late: 0.11, deeper: 1.08, still: 0.5 },
    { bones: /^fume\d\d$/, deg: 5, every: 4, late: 0.17 },
    { bones: /^case[LR]$/, deg: 1.2, every: 6, late: 0, axes: [0, 1] },
  ],
  soft: [
    { bones: /^head$/, hz: 2, damp: 0.34, share: 0.4, most: 13 },
    { bones: /^hand[LR]$/, hz: 3.2, damp: 0.4, share: 0.25, most: 9 },
  ],
  hurt: { // it is the window that takes it: whatever was struck of that bangs or streams, and the rest of it rattles; he starts in his chair, his head goes over, and he does not stop playing
    guard: 0, give: 0.8, pain: 0.4, looks: 0, knock: { far: 0.004, hz: 1.6, damp: 0.8 },
    own: [
      { at: /^frame$/, over: 1, does: [
        { bones: /^frame$/, turn: [-1.7, 0, 1.3], beats: 3, hold: 0, side: 'own' }, // (all of it shudders on its sill)
        { bones: /^case[LR]$/, turn: [0, 17, 0], side: 'pair', beats: 2.5, hold: 0.1 },
        { bones: /^shut$/, turn: [0, 13, 0], side: 'own', beats: 2.5, hold: 0.1 },
        { bones: /^cur[LR][ab][1-6]$/, turn: [-3, 0, 0], side: 'own', hold: 0.15, late: 0.03 },
      ] },
      { at: /^casement[LR]$/, over: 1.4, does: [{ bones: /^case[LR]$/, turn: [0, 38, 0], beats: 1.5, hold: 0.1 }, { bones: /^frame$/, turn: [-0.7, 0, 0.6], beats: 3, side: 'own', to: 0.6 }] },
      { at: /^shutter$/, over: 1.6, does: [{ bones: /^shut$/, turn: [0, 34, 0], beats: 1.5, side: 'own', hold: 0.1 }, { bones: /^frame$/, turn: [-0.7, 0, -0.6], beats: 3, side: 'own', to: 0.6 }] },
      { at: /^curtain[LR]$/, over: 1.6, does: [{ bones: /^cur[LR][ab][1-6]$/, turn: [-10, 0, 0], hold: 0.15, late: 0.04 }, { bones: /^cur[LR][ab][1-6]$/, turn: [-3, 0, 0], side: 'far', from: 0.15, hold: 0.15, late: 0.04 }] },
      { at: /^(coat|arm[LR])$/, over: 1.2, does: [{ bones: /^(spine|chest)$/, turn: [7, 9, 5], hold: 0.2 }, { bones: /^(neck|head)$/, turn: [-7, -6, 4], from: 0.1, hold: 0.25 }, { bones: /^armR$/, turn: [0, 0, -16], beats: 1.5, side: 'own' }] }, // (the bow skids)
      { at: /^head$/, over: 1.9, does: [{ bones: /^(neck|head)$/, turn: [-4, -13, 17], hold: 0.45 }, { bones: /^chest$/, turn: [-4, 0, 4], hold: 0.2 }] }, // (it goes over, and stays over)
      { at: /^(chair|legs|viol)$/, over: 1.2, does: [{ bones: /^seat$/, turn: [-3, 0, 3], beats: 2, hold: 0.05 }, { bones: /^viol$/, turn: [0, 0, 9], beats: 1.5 }, { bones: /^head$/, turn: [8, 0, 5], hold: 0.2 }] },
    ],
  },
  habits: [ // His head goes over on the viol; a casement swings; the shutter bangs; the curtains belly into the room.
    { every: [3, 6.5], over: 2.4, does: [{ bones: HEAD, turn: [6, -5, 12], hold: 0.5, late: 0.04 }] },
    { every: [3, 6.5], over: 1.9, does: [{ bones: /^case[LR]$/, turn: [0, 17, 0], beats: 1 }] },
    { every: [6, 12], over: 0.8, does: [{ bones: /^shut$/, turn: [0, 19, 0], side: 'own', beats: 2 }] },
    { every: [4, 8], over: 2, does: [{ bones: /^cur[LR][ab][1-6]$/, turn: [-4, 0, 0], side: 'own', hold: 0.2, late: 0.04 }] },
  ],
};
