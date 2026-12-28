/**
 * A dog's bones in a dog's gaits, and no breath in them: the head low and turning to the scent, the wings raised and now and then
 * rustling.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST, cries, HEAD_SOFT, TAIL_SOFT } from '../motionKinds';
import { HEAD } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...BEAST,
  carriage: { hips: 6, chest: 5, list: 4, sway: 0.014, bob: 0.016, arms: 0, elbow: 0, arch: 13 },
  breath: null,
  gaze: { chest: 0.1, yaw: 68, up: 36, down: 40, hz: 2, keep: 0.75 }, // (its head dips and casts about as it stands: that is its own)
  waves: [{ bones: /^wing[LR][1-5]$/, deg: 1.9, every: 3.6, late: 0.13 }],
  soft: [
    HEAD_SOFT, TAIL_SOFT,
    { bones: /^wing[LR][2-5]$/, hz: 2.4, damp: 0.32, share: 0.32, most: 13 },
    { bones: /^jaw$/, hz: 3.6, damp: 0.4, share: 0.3, most: 8 },
  ],
  hurt: { // its spine bends away from it, the wing on that side snaps open, its tail goes under it, and it has skipped off its feet and is on them again; a wing that is struck is folded in
    guard: 0, give: 1.1, back: 1.35, damp: 0.85, looks: 0.7, slow: 0.75, knock: { far: 0.07, hz: 2, damp: 0.8 },
    own: [
      cries(20, 0.7),
      { not: /^wing$/, over: 0.95, does: [{ bones: /^wing[LR]1$/, turn: [0, 8, 24], hold: 0.15 }, { bones: /^wing[LR][2-5]$/, turn: [0, 6, 9], hold: 0.15, late: 0.06 }] },
      { at: /^wing$/, over: 1.2, does: [{ bones: /^wing[LR]1$/, turn: [0, 14, -24], hold: 0.35 }, { bones: /^wing[LR][2-5]$/, turn: [0, 5, -7], hold: 0.35, late: 0.04 }] },
      { at: /^head$/, over: 1, does: [{ bones: /^(neck|head)$/, turn: [0, 4, 9], beats: 3, from: 0.2 }] },
      { not: /^tail$/, over: 1, does: [{ bones: /^tail[1-3]$/, turn: [-15, 0, 0], late: 0.05 }] },
    ],
  },
  habits: [ // It rustles its wings; it throws up its head to the scent; it shakes itself from end to end, as a dog does.
    { every: [2.5, 5.5], over: 0.9, does: [{ bones: /^wing[LR]1$/, turn: [0, -6, 15], side: 'pair', beats: 2 }, { bones: /^wing[LR][2-5]$/, turn: [0, 0, 6], side: 'pair', beats: 2, late: 0.05 }] },
    { every: [4, 8], over: 1.8, does: [{ bones: HEAD, turn: [-12, 5, 0], hold: 0.45, late: 0.05 }, { bones: /^head$/, turn: [-4, 0, 0], beats: 4, from: 0.2, to: 0.85 }] },
    { every: [8, 14], over: 1.1, does: [{ bones: /^(spine|chest|neck|head)$/, turn: [0, 0, 8], beats: 4, late: 0.06 }, { bones: /^tail[1-3]$/, turn: [0, 9, 0], beats: 4, late: 0.06 }] },
    { every: [5, 10], over: 0.9, does: [{ bones: /^jaw$/, turn: [17, 0, 0], to: 0.5, hold: 0.1 }, { bones: /^jaw$/, turn: [17, 0, 0], from: 0.48, hold: 0.1 }] },
  ],
};
