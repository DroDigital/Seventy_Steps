/**
 * A toad the size of a room, wet, furred and more than half asleep: a breath fills it slowly, and the look comes round slower.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { beast, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...BEAST,
  skin: [
    { of: /^(arm|ear)/, not: /^(spine|hips)$/ },
    { of: /^(hand|foot)/, not: /^(hips|spine|chest|belly)$/, claims: true }, // (some of his claws hung on his rump, and were drawn out like thorns at every step)
  ],
  rig: { ...beast('hand*'), neck: [] },
  sole: { of: /^(hips|spine|belly)$/, lobes: 4, begins: 45, high: 0.24, rim: 0.06, far: 1.5, pulled: { by: /^foot[LR]$/, round: true } },
  steps: { turn: { hips: 0.25, chest: 0.1, feet: 0.45 }, stride: [0.75, 1.25], lift: 0.06, quick: 1.2 },
  carriage: { hips: 4, chest: 4, list: 3.5, sway: 0.016, bob: 0.01, arms: 0, elbow: 0 },
  breath: { every: 5, chest: 1.5, shoulders: 0, belly: 1.6, winded: 0.8 },
  shift: { every: [5, 10], over: 2.2, far: 0.02, list: 2.4, turn: 1.6 },
  gaze: { chest: 0.2, yaw: 40, up: 24, down: 22, hz: 0.6 },
  lean: { start: 0.24, pace: 2, most: 6 },
  waves: [{ bones: /^ear[LR]$/, deg: 4, every: 3.4, late: 0 }],
  swells: [{ bones: /^(belly|throat|cheek[LR])$/, much: 0.07, every: 5, late: 0.2 }],
  soft: [
    { bones: /^head$/, hz: 1.7, damp: 0.5, share: 0.25, most: 8 },
    { bones: /^(belly|throat|cheek[LR])$/, hz: 2.4, damp: 0.28, share: 0.3, most: 8 },
    { bones: /^ear[LR]$/, hz: 3.2, damp: 0.3, share: 0.5, most: 20 },
  ],
  hurt: { // more than half asleep: the fat of him shakes, an ear flicks as at a fly, and only some while after that does the head come round to see
    guard: 0, give: 1.4, pain: 0.9, looks: 0.85, dwells: 0.9, slow: 1.4, knock: { far: 0.026, hz: 1.3, damp: 0.6 },
    dent: { bones: /^(hips|spine|chest|belly|throat|cheek[LR])$/, push: 0.034, girth: 0.13, reach: 0.28, speed: 1.2, hz: 2.1, damp: 0.15, over: true },
    own: [
      { over: 0.55, does: [{ bones: /^ear[LR]$/, turn: [0, 0, 24], beats: 2.5 }] },
      { at: /^head$/, over: 1, does: [{ bones: /^jaw$/, turn: [9, 0, 0] }, { bones: /^ear[LR]$/, turn: [0, 0, -20], side: 'pair' }] },
    ],
  },
  habits: [ // An ear flicks; he yawns; he gulps; and now and then the whole sleepy bulk of him is settled the other way.
    { every: [2, 5], over: 0.5, does: [{ bones: /^ear[LR]$/, turn: [0, 0, 27], beats: 2.5 }] },
    { every: [7, 13], over: 3, does: [{ bones: /^jaw$/, turn: [19, 0, 0], hold: 0.4 }, { bones: /^head$/, turn: [-10, 0, 5], hold: 0.4 }, { bones: /^ear[LR]$/, turn: [0, 0, -15], side: 'pair', hold: 0.4 }, { bones: /^chest$/, turn: [-4, 0, 0], hold: 0.35 }] },
    { every: [4, 9], over: 0.9, does: [{ bones: /^throat$/, turn: [12, 0, 0], beats: 1 }, { bones: /^head$/, turn: [6, 0, 0], hold: 0.1 }] },
    { every: [5, 10], over: 2, does: [{ bones: TRUNK, turn: [0, 4, 6], beats: 1, late: 0.1 }, { bones: /^belly$/, turn: [0, 0, 9], beats: 1.5, from: 0.15 }, { bones: /^head$/, turn: [0, 0, -9], beats: 1, from: 0.08 }] },
  ],
};
