/**
 * Four men high, the weight on one leg, swaying to a measure it alone hears.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { GIANT } from '../motionKinds';
import { ARM, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...GIANT,
  rig: man([0.4, 0.8]),
  carriage: { hips: 9, chest: 7, list: 6, sway: 0.017, bob: 0.01, arms: 14, elbow: 12 },
  shift: { every: [4, 8], over: 2, far: 0.022, list: 4, turn: 3 },
  gaze: { chest: 0.18, yaw: 50, up: 20, down: 46, hz: 0.95 },
  waves: [{ bones: /^(spine|chest|neck)$/, deg: 1.5, every: 5.6, late: 0.16 }],
  hurt: { // mild gods, dancing: a blow in the leg it stands on all but topples it, its arms go out for its balance, and the measure takes it up again
    pain: 0.75, looks: 0.5, slow: 1.1, knock: { far: 0.035, hz: 0.9, damp: 0.45, tilt: 3.5 },
    own: [
      { at: /^leg$/, over: 1.6, does: [{ bones: /^arm[LR]$/, turn: [0, 0, 32], side: 'pair', hold: 0.35 }, { bones: /^(spine|chest)$/, turn: [0, 0, 7], beats: 1, hold: 0.2 }] },
      { at: /^head$/, over: 1.1, does: [shaped({ lids: 0.95 }, { to: 0.5, hold: 0.4 })] },
      { over: 1.5, does: [shaped({ mirth: -1, round: 0.45 }, { hold: 0.35 })] }, // (it is the end of their smile, for as long as it hurts)
      { not: /^leg$/, over: 1.4, does: [{ bones: /^arm[LR]$/, turn: [-14, 0, -20], side: 'far' }, { bones: /^(neck|head)$/, turn: [-6, 0, 4] }] },
    ],
  },
  habits: [ // They dance to what they hear: an arm floats up and out with it, the head goes over.
    { every: [3, 6], over: 3.2, does: [{ bones: ARM, turn: [-14, 0, 30] }, { bones: FORE, turn: [-22, 0, 0], from: 0.05 }, { bones: HAND, turn: [-16, 0, 0], from: 0.12 }, { bones: TRUNK, turn: [0, 0, -4] }, { bones: HEAD, turn: [0, -5, 7], from: 0.06 }] },
    { every: [4, 8], over: 2.8, does: [{ bones: HEAD, turn: [6, 9, 9], hold: 0.35, late: 0.05 }] },
    { every: [5, 12], over: 1.3, does: [shaped({ lids: 0.95 }, { hold: 0.25 })] }, // (and their long narrow eyes close over, slowly, and open)
  ],
  later: [{ from: 1, floats: true }], // "I am falling into the sky": from then on its feet hang clear of the ground
};
