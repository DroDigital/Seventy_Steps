/**
 * Stooped, a thin breath, his weight on a cane that stays where he plants it; and then tall.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { COLLAR, HEAD, legs, man, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  rig: { ...man([0.55, 0]), legs: [...legs('foot*', 'thigh*', 'foot*'), { foot: 'caneTip', from: 'armR', to: 'cane', knee: 'foreR', side: 0 }] },
  steps: { turn: { hips: 0.5, chest: 0.16, feet: 0.6 }, stride: [0.72, 1.28], lift: 0.05, quick: 0.95 },
  carriage: { hips: 5, chest: 5, list: 5, sway: 0.016, bob: 0.01, arms: 11, elbow: 8 },
  breath: { every: 3.4, chest: 2.6, shoulders: 3.6, winded: 1.1 },
  shift: { every: [3.2, 7], over: 1.5, far: 0.025, list: 3.8, turn: 3.2 },
  gaze: { chest: 0.14, yaw: 54, up: 40, down: 28, hz: 0.9 },
  hurt: { // it goes through him into the cane: he hangs on that, bent over it and shaking, until he has his breath
    give: 1.05, looks: 0.5, slow: 1.15,
    own: [
      cries(10, 0.7),
      { over: 1.3, does: [{ bones: /^(spine|chest)$/, turn: [5, -4, 4], side: 'own', hold: 0.4 }, { bones: /^head$/, turn: [2.5, 2, 0], beats: 5, side: 'own' }] },
    ],
  },
  later: [{
    from: 1,
    breath: { every: 5, chest: 2.8, shoulders: 2.8, winded: 0.9 },
    shift: { every: [5, 10], over: 1.4, far: 0.023, list: 3, turn: 3.2 },
    gaze: { chest: 0.12, yaw: 60, up: 36, down: 36, hz: 1.6 },
    hurt: { // tall, he is what he was at sea: it only straightens him, and he looks at the place, and then at you
      give: 0.85, back: 1.1, damp: 1.2, pain: 0.3, guard: 0, looks: 0.9, dwells: 0.8, clip: 0.6, knock: { far: 0.024, hz: 1.4, damp: 1 },
      own: [{ not: /^(head|leg)$/, over: 1.5, does: [{ bones: /^(spine|chest)$/, turn: [-4, 0, 0], hold: 0.4 }, { bones: /^clav[LR]$/, turn: [0, 9, 0], side: 'pair', hold: 0.4 }] }],
    },
  }],
  habits: [ // Bent, he coughs over his cane and mumbles to the bottles; tall, he squares his shoulders and looks along the sky.
    { every: [4, 9], over: 1.5, until: 1, does: [{ bones: TRUNK, turn: [4.5, 0, 0], hold: 0.5 }, { bones: TRUNK, turn: [2, 0, 0], beats: 4 }, { bones: HEAD, turn: [6, 0, 0], hold: 0.5 }, { bones: /^head$/, turn: [4, 0, 0], beats: 4 }, { bones: COLLAR, turn: [0, 0, 7], side: 'pair', beats: 4 }] },
    { every: [5, 10], over: 1.8, until: 1, does: [{ bones: /^jaw$/, turn: [4, 0, 0], hold: 0.6 }, { bones: /^jaw$/, turn: [4, 0, 0], beats: 5 }, { bones: HEAD, turn: [5, 0, 4], beats: 2.5 }] },
    { every: [5, 10], over: 2.6, from: 1, does: [{ bones: COLLAR, turn: [0, 11, 3], side: 'pair', hold: 0.5 }, { bones: TRUNK, turn: [-3.5, 0, 0], hold: 0.5 }, { bones: HEAD, turn: [-3, 12, 0], hold: 0.55, late: 0.04 }] },
  ],
};
