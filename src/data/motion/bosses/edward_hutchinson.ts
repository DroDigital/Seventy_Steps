/**
 * Tall and very still, a hooded head turned slowly, his hands held before him: only the fingers move.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MAN } from '../motionKinds';
import { FORE, HEAD, man } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const [ARML, FOREL, HANDL] = [/^armL$/, /^foreL$/, /^handL$/];
const [ARMR, FORER, HANDR] = [/^armR$/, /^foreR$/, /^handR$/];

/** His hands, each in the sleeve of the other. */
const sleeved: MotionStroke[] = [
  { bones: ARML, turn: [-6, -34, -36], side: 'own' },
  { bones: FOREL, turn: [-12, 3, 20], side: 'own' },
  { bones: HANDL, turn: [-1, -16, -11], side: 'own' },
  { bones: ARMR, turn: [-1, 31, 37], side: 'own' },
  { bones: FORER, turn: [-12, 4, -20], side: 'own' },
  { bones: HANDR, turn: [-6, 14, 12], side: 'own' },
];

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.06, 0.06]),
  carriage: { hips: 5, chest: 3.5, list: 3, sway: 0.012, bob: 0.008, arms: 10, elbow: 0 },
  breath: { every: 5.4, chest: 1.7, shoulders: 1.8, winded: 0.9 },
  shift: { every: [7, 13], over: 2, far: 0.016, list: 2, turn: 1.8 },
  gaze: { chest: 0.08, yaw: 60, up: 38, down: 34, hz: 0.75 },
  still: { share: 0.7, why: 'he stands tall and very still, and only his hooded head turns' },
  adds: {
    idle: [{ from: 0, to: 480, round: true, does: sleeved }],
  },
  hurt: { // he rocks as a board does, all of him at once, his hands in his sleeves: only the hood is shaken, and the sleeves swing
    give: 0.7, back: 0.9, pain: 0.5, guard: 0, looks: 0.45, slow: 1.3, clip: 0.6, knock: { far: 0.048, hz: 0.95, damp: 0.42, tilt: 7 },
    own: [
      { over: 0.9, does: [{ bones: /^hood$/, turn: [-6, 0, 0], beats: 1, hold: 0.1 }, { bones: /^sleeve[LR]$/, turn: [9, 0, 0], beats: 1.5, side: 'own' }] },
      { at: /^head$/, over: 1.5, does: [{ bones: /^hood$/, turn: [-5, -9, 4], hold: 0.45 }] },
    ],
  },
  habits: [ // Only the hood turns, as if someone behind him had spoken; and in the sleeves the hands go over each other.
    { every: [5, 10], over: 3.4, does: [{ bones: HEAD, turn: [3, 15, 4], hold: 0.55, late: 0.05 }] },
    { every: [6, 12], over: 2.4, does: [{ bones: FORE, turn: [-8, 6, 0], side: 'pair', beats: 2 }] },
  ],
};
