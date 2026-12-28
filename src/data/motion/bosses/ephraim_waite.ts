/**
 * An old man's will in a young woman's body: she stands still, the stare held, the right hand working; short firm steps.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { COLLAR, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  skin: [{ of: /^(arm|chest)/, not: /^thigh/ }],
  rig: man([0.8, 0.7]),
  carriage: { hips: 8, chest: 6, list: 4.5, sway: 0.013, bob: 0.01, arms: 16, elbow: 14 },
  breath: { every: 4.6, chest: 2.1, shoulders: 2.4, winded: 1.1 },
  shift: { every: [4, 8.5], over: 1.4, far: 0.024, list: 3.8, turn: 3.2 },
  gaze: { chest: 0.1, yaw: 60, up: 38, down: 34, hz: 1.1, keep: 0.15 },
  hurt: { // an old man's temper in a young woman's body: she wrenches away from it and is back at once, the right hand clawed
    give: 1.05, back: 1.2, pain: 0.9, looks: 0.6, slow: 0.85,
    own: [
      cries(12, 0.5),
      { at: /^(trunk|arm)$/, over: 0.75, does: [{ bones: /^(spine|chest)$/, turn: [-2, 8, 0], hold: 0.15 }] },
      { over: 1.2, does: [{ bones: /^foreR$/, turn: [-24, 0, 0], side: 'own', from: 0.15 }, { bones: /^handR$/, turn: [16, 0, 0], side: 'own', from: 0.2 }] },
    ],
  },
  habits: [ // The old man in her works her right hand, chuckles, and holds you with a stare that tilts.
    { every: [4, 8], over: 1.8, does: [{ bones: /^foreR$/, turn: [-24, 0, 0], side: 'own', hold: 0.5 }, { bones: /^handR$/, turn: [18, 0, 0], side: 'own', beats: 2.5, from: 0.1 }] },
    { every: [7, 13], over: 1.5, does: [{ bones: HEAD, turn: [5, 0, 5], hold: 0.5 }, { bones: COLLAR, turn: [0, 0, 7], side: 'pair', beats: 4 }, { bones: TRUNK, turn: [2.5, 0, 0], beats: 4 }, { bones: /^jaw$/, turn: [7, 0, 0], hold: 0.5 }] },
    { every: [6, 11], over: 2.6, does: [{ bones: HEAD, turn: [4, -4, 10], hold: 0.6, late: 0.04 }] },
  ],
};
