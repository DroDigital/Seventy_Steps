/**
 * A hole for a head, a slow wind in it; it goes on four of its ten hands and the others reach.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { many, odd } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...BEAST,
  rig: { hips: 'hips', trunk: ['spine', 'chest'], head: 'hood', legs: many('palm#', 'up_#', 'hand_#', [4, 5, 8, 9], odd, 'fore_#'), limbs: /^(up|fore|hand)_[012367]$/ },
  steps: { turn: { hips: 0.25, chest: 0.08, feet: 0.45 }, stride: [0.72, 1.32], lift: 0.09 },
  trails: { bones: /^tail[A-Z]+2$/, cloth: true }, // (the hem of what it wears lies on the floor all round it)
  scuttles: /^creep_\d+$/, // (the small hands along that hem)
  carriage: { hips: 5, chest: 5, list: 3.5, sway: 0.016, bob: 0.013, arms: 0, elbow: 0 },
  breath: { every: 4.2, chest: 1.4, shoulders: 0, belly: 0.8, winded: 0.8 },
  gaze: { chest: 0.14, yaw: 46, up: 20, down: 44, hz: 0.85 },
  waves: [{ bones: /^(up|fore|hand)_[012367]$/, deg: 2.4, every: 3.8, late: 0.17, still: 0.1 }],
  soft: [
    { bones: /^hood$/, hz: 1.8, damp: 0.5, share: 0.22, most: 7 },
    { bones: /^hand_[012367]$/, hz: 2.8, damp: 0.38, share: 0.38, most: 16 },
    { bones: /^(th|in|mi|ri|pi|xx)[12]_[012367]$/, hz: 3.8, damp: 0.34, share: 0.45, most: 18 },
  ],
  hurt: { // its hands know of it before the rest of it does: the one that was struck is snatched in, the others go to the place, and the hole where a face should be comes round to look
    guard: 0, looks: 0.8, dwells: 0.6,
    shy: [{ bones: /^(up|fore)_[012367]$/, deg: 16, after: 'place', reach: 0.6 }],
    own: [{ over: 1.1, does: [{ bones: /^hood$/, turn: [0, 0, 7], beats: 1.5 }, { bones: /^hand_[012367]$/, turn: [-12, 0, 0], beats: 1, side: 'own' }] }],
  },
  habits: [ // The hands that carry nothing open and close; one is lifted to where a face should be; the hole itself is tilted at you.
    { every: [2.5, 5.5], over: 1.5, does: [{ bones: /^hand_[012367]$/, turn: [-15, 0, 0], side: 'own', beats: 1.5 }, { bones: /^(in|mi|ri|pi)1_[012367]$/, turn: [20, 0, 0], side: 'own', beats: 1.5, from: 0.06 }] },
    { every: [5, 10], over: 2.4, does: [{ bones: /^up_[012]$/, turn: [-20, 0, 8], hold: 0.4 }, { bones: /^fore_[012]$/, turn: [-26, 0, 0], from: 0.05, hold: 0.4 }] },
    { every: [4, 9], over: 2.4, does: [{ bones: /^hood$/, turn: [0, 11, 15], hold: 0.5 }] },
  ],
};
