/**
 * Only partly material, and borne on a wind: it hangs, lies over into its way, and what trails from it trails late. (This is the greater
 * of the two bodies.)
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'base', trunk: ['core', 'mid', 'crown'], limbs: /^pod[LR]\d_\d$/ },
  hover: { far: 0.012, up: 0.02, every: 4.6 },
  waves: [
    { bones: /^(base|core|mid|crown)$/, deg: 2.4, every: 4.4, late: 0.18 },
    { bones: /^pod[LR]\d_\d$/, deg: 5, every: 3, late: 0.17, deeper: 1.15, still: 0.2 },
    { bones: /^curl\d+_\d$/, deg: 2.6, every: 2.8, late: 0.12, deeper: 1.05, still: 0.3 },
    { bones: /^siphon$/, deg: 5, every: 2.8, late: 0 },
  ],
  swells: [{ bones: /^(base|core|mid|crown)$/, much: 0.055, every: 3.4, late: 0.2 }],
  soft: [
    { bones: /^(mid|crown|siphon)$/, hz: 1.7, damp: 0.32, share: 0.3, most: 8 },
    { bones: /^(pod[LR]\d|curl\d+)_\d$/, hz: 2.2, damp: 0.3, share: 0.32, most: 13 },
  ],
  hurt: {
    guard: 0, pain: 0.6, give: 1.6, draws: 1.2, knock: { far: 0.075, hz: 0.75, damp: 0.5, tilt: 4.5, drop: 0.015, spin: 22 },
    dent: { bones: /^(base|core|mid|crown)$/, push: 0.044, girth: 0.15, reach: 0.32, speed: 1.6, hz: 1.4, damp: 0.17 },
    shy: [{ bones: /^pod[LR]\d_\d$/, deg: 16, reach: 0.4 }, { bones: /^curl\d+_\d$/, deg: 8, reach: 0.3 }],
    own: [
      { over: 1.1, does: [{ bones: /^siphon$/, turn: [17, 0, 10], beats: 2 }] },
      { not: /^limb$/, over: 1.7, does: [{ bones: /^(core|mid|crown)$/, turn: [-5, 3, 5], beats: 1.5, late: 0.1, hold: 0.1 }] },
      { at: /^limb$/, over: 1.5, does: [{ bones: /^base$/, turn: [0, 8, -11], hold: 0.2 }, { bones: /^(core|mid|crown)$/, turn: [2, 3, -4], late: 0.08, hold: 0.2 }] },
    ],
  },
  habits: [
    { every: [2.5, 5.5], over: 1.4, does: [{ bones: /^siphon$/, turn: [17, 9, 0], beats: 2.5 }, { bones: /^(mid|crown)$/, turn: [-4, 0, 0], hold: 0.3 }] },
    { every: [4, 9], over: 2.4, does: [{ bones: /^(base|core|mid|crown)$/, turn: [0, 8, 4], beats: 1, late: 0.1 }] },
    { every: [3.5, 7.5], over: 1.8, does: [{ bones: /^pod[LR]\d_\d$/, turn: [0, 0, -12], side: 'pair', hold: 0.25, late: 0.05 }, { bones: /^curl\d+_\d$/, turn: [-4, 0, 0], side: 'own', hold: 0.25, late: 0.03 }] },
  ],
};
