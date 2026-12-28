/**
 * "His stillness is quite complete", and no breath moves the robe.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MAN } from '../motionKinds';
import { man } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.4, 0.2]),
  carriage: { hips: 6, chest: 4.5, list: 3.4, sway: 0.012, bob: 0.008, arms: 12, elbow: 8 },
  breath: null,
  shift: null,
  gaze: { chest: 0.08, yaw: 60, up: 36, down: 38, hz: 0.6, keep: 0.1 },
  lean: { start: 0.24, pace: 2.6, most: 6 },
  still: { share: 0, why: 'his stillness is quite complete, and no breath moves the robe' },
  hurt: { // the robe takes it. He inclines his head to you, and the empty hand turns out from him, palm up: pray go on
    give: 1, back: 0.6, damp: 1.6, pain: 0.1, guard: 0, looks: 0, slow: 1.3, clip: 0.7, knock: { far: 0.026, hz: 0.9, damp: 1, tilt: 2 },
    own: [
      { over: 2, does: [{ bones: /^neck$/, turn: [6, 0, 0], from: 0.12, hold: 0.35 }, { bones: /^head$/, turn: [11, 0, 5], from: 0.12, hold: 0.35 }] },
      { not: /^(arm|head)$/, over: 2.2, does: [{ bones: /^armL$/, turn: [-6, 0, 13], from: 0.2, hold: 0.35, side: 'own' }, { bones: /^foreL$/, turn: [-20, 22, 0], from: 0.2, hold: 0.35, side: 'own' }] },
    ],
  },
  habits: [ // He stands as he stands. But as he walks he lectures, and the empty hand turns out to show you.
    { every: [3, 6], over: 2, does: [{ bones: /^armL$/, turn: [-9, 0, 11], side: 'own', hold: 0.4 }, { bones: /^foreL$/, turn: [-28, 15, 0], side: 'own', from: 0.04, hold: 0.4 }, { bones: /^handL$/, turn: [-14, 0, 0], side: 'own', from: 0.1, hold: 0.4 }] },
  ],
};
