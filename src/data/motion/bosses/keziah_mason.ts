/**
 * Bent double, a shallow old breath, claws that never rest; short steps under a trunk that rocks over them. She looks up at you from
 * under her brows.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { COLLAR, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.3, 0.2]),
  steps: { turn: { hips: 0.5, chest: 0.16, feet: 0.6 }, stride: [0.72, 1.3], lift: 0.055, quick: 0.85 },
  carriage: { hips: 6, chest: 6, list: 5.5, sway: 0.018, bob: 0.011, arms: 10, elbow: 6 },
  breath: { every: 3.2, chest: 2.6, shoulders: 4, winded: 1 },
  shift: { every: [2.6, 5.5], over: 1.1, far: 0.027, list: 4, turn: 3.6 },
  gaze: { chest: 0.14, yaw: 56, up: 44, down: 18, hz: 1.7 },
  hurt: { // old and light: a blow goes far with her. She curls up over it screeching, the bowl hugged to her and the knife flung up between you
    give: 1.15, back: 1.1, looks: 0.5, knock: { far: 0.045, hz: 2, damp: 0.9 },
    own: [
      cries(17, 0.8),
      { not: /^arm$/, over: 0.95, does: [{ bones: /^armR$/, turn: [-26, 0, 0], side: 'own' }, { bones: /^foreR$/, turn: [-30, 0, 0], side: 'own', from: 0.05 }] },
      { at: /^(trunk|head)$/, over: 1, does: [{ bones: /^armL$/, turn: [-6, -12, -5], side: 'own' }, { bones: /^foreL$/, turn: [-16, -16, 0], side: 'own' }] },
    ],
  },
  habits: [ // She cackles; she turns the knife about in her claw; she peers at you with her head on one side.
    { every: [4, 8], over: 1.6, does: [{ bones: /^jaw$/, turn: [12, 0, 0], hold: 0.55 }, { bones: /^jaw$/, turn: [6, 0, 0], beats: 5 }, { bones: TRUNK, turn: [2.6, 0, 0], beats: 5 }, { bones: COLLAR, turn: [0, 0, 6], side: 'pair', beats: 5 }, { bones: HEAD, turn: [-6, 3, 8], hold: 0.5 }] },
    { every: [5, 10], over: 1.5, does: [{ bones: /^foreR$/, turn: [-22, 0, 0], side: 'own', hold: 0.5 }, { bones: /^handR$/, turn: [0, 0, 28], side: 'own', beats: 1.5, from: 0.15, to: 0.95 }] },
    { every: [7, 13], over: 2.2, does: [{ bones: HEAD, turn: [0, 5, 13], hold: 0.55, late: 0.04 }, { bones: TRUNK, turn: [4, 0, 3], hold: 0.5 }] },
  ],
};
