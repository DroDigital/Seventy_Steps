/**
 * No bigger than a good-sized rat, and never at rest; the bearded face is carried up and looks where it goes.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST, cries, EAR_SOFT, HEAD_SOFT, TAIL_SOFT } from '../motionKinds';
import type { Motion, MotionStroke } from '../motionTypes';

/** Before he springs his haunches tread and his tail lashes, as a cat's do, and all the while his face never leaves you. */
const GATHERS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-6, 0, 0], move: [0, -0.06, -0.09], hold: 0.55 },
  { bones: /^hips$/, turn: [0, -24, 9], move: [0.09, 0, 0], beats: 2.5 },
  { bones: /^spine$/, turn: [0, 28, -9], beats: 2.5 },
  { bones: /^tail[1-4]$/, turn: [0, 17, 0], beats: 2.5, late: 0.05 },
];

/** He comes down into all four hands, and his tail comes down after him. */
const LANDS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-4, 0, 0], move: [0, -0.1, 0.03], hold: 0.1 },
  { bones: /^(chest|neck)$/, turn: [7, 0, 0], hold: 0.1, from: 0.04 },
  { bones: /^tail[1-3]$/, turn: [-14, 0, 0], beats: 1, late: 0.08 },
];

/** He titters: his jaw goes and his whole small body shakes with it, his bearded face laid to one side. */
const TITTERS: readonly MotionStroke[] = [
  { bones: /^jaw$/, turn: [14, 0, 0], hold: 0.6 },
  { bones: /^jaw$/, turn: [9, 0, 0], beats: 5 },
  { bones: /^chest$/, turn: [4, 0, 5], beats: 5 },
  { bones: /^(neck|head)$/, turn: [-6, 0, 11], hold: 0.6 },
  { bones: /^tail[1-4]$/, turn: [0, 15, 0], beats: 1.5, late: 0.07 },
];

export const MOTION: Motion = {
  ...BEAST,
  carriage: { hips: 8, chest: 6, list: 4, sway: 0.02, bob: 0.02, arms: 0, elbow: 0, arch: 12 },
  breath: { every: 2, chest: 3, shoulders: 1, belly: 2.4, winded: 1.2 },
  gaze: { chest: 0.12, yaw: 66, up: 50, down: 20, hz: 2.2 },
  waves: [{ bones: /^tail[1-4]$/, deg: 6, every: 2.4, late: 0.16, deeper: 1.15, still: 0.4 }],
  soft: [HEAD_SOFT, TAIL_SOFT, EAR_SOFT],
  adds: {
    jenkin_nip: [{ from: 7, to: 32, does: GATHERS }, { from: 41, to: 58, does: LANDS }, { from: 54, to: 84, does: TITTERS }],
    jenkin_hands: [{ from: 8, to: 30, does: GATHERS }, { from: 58, to: 74, does: LANDS }, { from: 70, to: 94, does: TITTERS }],
    jenkin_heart: [{ from: 2, to: 23, does: GATHERS }, { from: 52, to: 66, does: LANDS }, { from: 62, to: 86, does: TITTERS }],
    jenkin_scurry: [{ from: 8, to: 38, does: GATHERS }, { from: 74, to: 92, does: LANDS }, { from: 88, to: 122, does: TITTERS }],
    jenkin_gnaw: [{ from: 7, to: 31, does: GATHERS }],
  },
  hurt: { // no blow takes a part of him: it takes him. He is thrown his own length, over on his side with his legs going, and is on them again squealing
    guard: 0, looks: 0, knock: { far: 1.15, hz: 0.72, damp: 0.9, tilt: 58, drop: -0.7 },
    own: [
      cries(26, 1.3),
      { over: 1.15, does: [ // (he writhes in the air to have the ground under him again, his hands snatching at nothing)
        { bones: /^(spine|chest|neck)$/, turn: [0, 19, 0], beats: 2, late: 0.05 },
        { bones: /^(arm|fore)L$/, turn: [30, 0, 0], side: 'own', beats: 3, late: 0.05 },
        { bones: /^(arm|fore)R$/, turn: [-30, 0, 0], side: 'own', beats: 3, late: 0.05 },
        { bones: /^tail[1-4]$/, turn: [0, 22, 12], beats: 2, late: 0.07 },
      ] },
    ],
  },
  habits: [ // The tail whisks. He titters, with his bearded face on one side. He snuffs at you.
    { every: [2, 4.5], over: 1.9, does: [{ bones: /^tail[1-4]$/, turn: [0, 24, 0], beats: 2, late: 0.06 }] },
    { every: [4, 8], over: 2.3, does: TITTERS },
    { every: [4, 9], over: 1.6, does: [{ bones: /^(neck|head)$/, turn: [-9, 0, 0], hold: 0.55 }, { bones: /^head$/, turn: [6, 0, 0], beats: 4, from: 0.12 }, { bones: /^ear/, turn: [0, 0, 20], side: 'pair', beats: 2 }] },
  ],
};
