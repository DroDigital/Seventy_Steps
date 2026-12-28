/**
 * "Still as no living man is": nothing moves in him but the regard he turns on you, and that slowly.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MAN } from '../motionKinds';
import { man } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.5, 0.5]),
  train: { feet: [{ foot: /^(shin|foot)L$/, toe: /^toeL$/ }, { foot: /^(shin|foot)R$/, toe: /^toeR$/ }], beyond: 1.6 }, // (his robe lies on the floor about his shoes)
  carriage: { hips: 5, chest: 4, list: 2.6, sway: 0.01, bob: 0.009, arms: 12, elbow: 6 },
  breath: null,
  shift: null,
  gaze: { chest: 0.06, yaw: 62, up: 40, down: 34, hz: 0.5, keep: 0 },
  lean: { start: 0.24, pace: 2.4, most: 6 },
  still: { share: 0, why: 'he stands as no living man does: only the regard he turns on you moves' },
  hurt: { // the flesh of him gives to a blade and he does not: no cry, no hand to the place. His face comes round to where he was struck, in his own time, and then back to you
    give: 1.15, back: 0.5, damp: 1.6, pain: 0, looks: 1, dwells: 1.1, slow: 1.3, clip: 0.55, knock: { far: 0.03, hz: 0.8, damp: 1, tilt: 2 },
    own: [
      { at: /^head$/, over: 1.7, does: [{ bones: /^(neck|head)$/, turn: [3, -15, 5], hold: 0.45 }] },
      { at: /^(arm|leg)$/, over: 1.4, does: [{ bones: /^(spine|chest)$/, turn: [0, 5, 2.5], hold: 0.35 }] },
    ],
  },
};
