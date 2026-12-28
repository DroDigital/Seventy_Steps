/**
 * Bigger than a barn, on two dozen legs that are never all at once: the bulk rides over them, and the trunks go their own ways.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import { many, odd, run } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MASS,
  rig: { hips: 'hips', trunk: ['belly', 'waist', 'chest'], head: 'face', legs: many('sole#', 'thigh#', 'sole#', run(20), odd), limbs: /^((trunk|maw)[LR]\d(_\d)?|rope\d_\d)$/ },
  steps: { turn: { hips: 0.12, chest: 0.04, feet: 0.4 }, stride: [0.75, 1.3] },
  lean: { start: 0.22, pace: 2, most: 6 },
  gaze: { chest: 0.1, yaw: 16, up: 8, down: 20, hz: 1 },
  waves: [{ bones: /^(belly|waist|chest)$/, deg: 1.1, every: 4.4, late: 0.2 }],
  swells: [{ bones: /^(hips|belly|waist|chest|crown)$/, much: 0.03, every: 3.6, late: 0.18 }],
  soft: [{ bones: /^trunk[LR]\d_[2-7]$/, hz: 2, damp: 0.34, share: 0.25, most: 9 }],
  hurt: { // nothing so small moves the barn of it: the trunks and the ropes near the place are snatched from it, the leg that was struck comes up, and the half of a face on top writhes
    guard: 0, give: 1.5, pain: 1.1, draws: 1.2,
    dent: { bones: /^(belly|hips|waist|chest|crown)$/, push: 0.015, girth: 0.06, reach: 0.2, speed: 0.9, hz: 1.7, damp: 0.18 },
    shy: [{ bones: /^(trunk|maw)[LR]\d/, deg: 8, reach: 0.4 }, { bones: /^rope\d_\d$/, deg: 15, reach: 0.4 }],
    own: [{ over: 1.1, does: [{ bones: /^jaw$/, turn: [14, 0, 0], hold: 0.4 }, { bones: /^brow$/, turn: [8, 0, 0], hold: 0.4 }, { bones: /^face$/, turn: [0, 6, 5], beats: 1 }] }],
  },
  habits: [ // The trunks of one side go up together; half a face works its mouth; the barn of it is heaved over on its other legs.
    { every: [2.5, 5.5], over: 1.8, does: [{ bones: /^trunk[LR]\d_[1-5]$/, turn: [-2, 0, 7], late: 0.03 }] },
    { every: [4, 8], over: 1.7, does: [{ bones: /^jaw$/, turn: [13, 0, 0], hold: 0.3 }, { bones: /^jaw$/, turn: [6, 0, 0], beats: 3 }, { bones: /^brow$/, turn: [7, 0, 0], hold: 0.5 }, { bones: /^face$/, turn: [0, 9, 7], beats: 1 }] },
    { every: [5, 10], over: 2.2, does: [{ bones: /^(belly|waist|chest)$/, turn: [0, 2.5, 3.5], beats: 1, late: 0.12 }] },
  ],
};
