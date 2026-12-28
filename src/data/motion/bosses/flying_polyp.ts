/**
 * Only partly material, and borne on a wind: it hangs, lies over into its way, and what trails from it trails late.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'base', trunk: ['core', 'mid', 'crown'], limbs: /^pod[LR]\d_\d$/ },
  hover: { far: 0.016, up: 0.026, every: 5 },
  waves: [
    { bones: /^(base|core|mid|crown)$/, deg: 2.8, every: 5, late: 0.19 },
    { bones: /^pod[LR]\d_\d$/, deg: 6, every: 3.4, late: 0.18, deeper: 1.18, still: 0.2 },
    { bones: /^siphon$/, deg: 6, every: 3, late: 0 },
  ],
  swells: [{ bones: /^(base|core|mid|crown)$/, much: 0.06, every: 3.8, late: 0.2 }],
  soft: [
    { bones: /^(mid|crown|siphon)$/, hz: 1.7, damp: 0.32, share: 0.3, most: 9 },
    { bones: /^pod[LR]\d_\d$/, hz: 2, damp: 0.28, share: 0.4, most: 18 },
  ],
  hurt: { // only partly matter, and borne on a wind: it is blown away on the blow, rolls over with it, and rights itself; what trails from it is drawn in
    guard: 0, pain: 0.6, give: 1.5, draws: 1.2, knock: { far: 0.095, hz: 0.75, damp: 0.5, tilt: 5, drop: 0.02, spin: 25 },
    dent: { bones: /^(base|core|mid|crown)$/, push: 0.055, girth: 0.17, reach: 0.35, speed: 2, hz: 1.5, damp: 0.18 },
    shy: [{ bones: /^pod[LR]\d_\d$/, deg: 19, reach: 0.5 }],
    own: [
      { over: 1, does: [{ bones: /^siphon$/, turn: [18, 0, 11], beats: 2 }] },
      { not: /^limb$/, over: 1.7, does: [{ bones: /^(core|mid|crown)$/, turn: [-6, 4, 6], beats: 1.5, late: 0.1, hold: 0.1 }] },
      { at: /^limb$/, over: 1.5, does: [{ bones: /^base$/, turn: [0, 9, -13], hold: 0.2 }, { bones: /^(core|mid|crown)$/, turn: [2, 3, -5], late: 0.08, hold: 0.2 }] }, // (it is pulled over on the side that was cut)
    ],
  },
  habits: [ // It pipes; it turns about on the wind; what trails from it is gathered in and let go.
    { every: [2.5, 5.5], over: 1.4, does: [{ bones: /^siphon$/, turn: [17, 9, 0], beats: 2.5 }, { bones: /^(mid|crown)$/, turn: [-5, 0, 0], hold: 0.3 }] },
    { every: [4, 9], over: 2.4, does: [{ bones: /^(base|core|mid|crown)$/, turn: [0, 9, 5], beats: 1, late: 0.1 }] },
    { every: [3.5, 7.5], over: 1.7, does: [{ bones: /^pod[LR]\d_\d$/, turn: [0, 0, -14], side: 'pair', hold: 0.25, late: 0.05 }] },
  ],
};
