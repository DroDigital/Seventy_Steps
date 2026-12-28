/**
 * Out of the robe it goes on its hands and drags the rest: the back heaves over each arm it sets its weight on, and is never still.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { HEAD, legs } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...BEAST,
  rig: { hips: 'haunch', trunk: ['spine1', 'spine2', 'spine3', 'chest'], neck: ['neck'], head: 'head', legs: legs('foot*', 'arm*', 'paw*'), things: /^(flute|lamp|flame)$/ },
  sole: { // the silk it lies in and its haunch in that: they stay where they lie as its paws reach out, and are heaved after them as those pull
    of: /^(root|haunch|spine[12]|belly|flank[LR]|robe|fold\d|hem\d)$/, by: /^(robe|fold\d|hem\d)$/, within: /^(root|haunch|spine[12]|belly|flank[LR])$/, lobes: 10, high: 0.32, rim: 0.09, far: 1.4,
    pulled: { by: /^foot[LR]$/ },
    bears: [{ bones: /^robe$/, by: 0.85 }, { bones: /^haunch$/, by: 0.55 }, { bones: /^spine1$/, by: 0.34 }, { bones: /^spine2$/, by: 0.15 }, { bones: /^spine3$/, by: 0 }],
  },
  steps: { turn: { hips: 0.5, chest: 0.15, feet: 0.5 }, stride: [0.72, 1.3], lift: 0.12, clear: 0.13 },
  carriage: { hips: 5, chest: 6, list: 4, sway: 0.016, bob: 0.012, arms: 0, elbow: 0 },
  breath: { every: 3.4, chest: 1.6, shoulders: 0, belly: 1.4, winded: 1.2 },
  gaze: { chest: 0.12, yaw: 48, up: 30, down: 26, hz: 1.2 },
  waves: [{ bones: /^spine[1-3]$/, deg: 1.4, every: 4.6, late: 0.2 }],
  swells: [{ bones: /^(haunch|belly|flank[LR]|hump|throat)$/, much: 0.045, every: 3.4, late: 0.14 }],
  hurt: { // a hide with too much in it: the blow goes round it in a wave; the paw that was struck is held up off the floor, and the silk mask is knocked from its place and settles again
    guard: 0, give: 1.2, pain: 1.15, looks: 0.5, slow: 1.1,
    dent: { bones: /^(haunch|spine[1-3]|hump|belly|flank[LR]|throat)$/, push: 0.02, girth: 0.08, reach: 0.22, speed: 1.6, hz: 2.1, damp: 0.22, over: true },
    own: [
      { at: /^head$/, over: 1.6, does: [{ bones: /^mask$/, turn: [3, -9, 9], hold: 0.45 }, shaped({ blow: 0.95 }, { to: 0.4, hold: 0.2 }), shaped({ suck: 0.8 }, { from: 0.36, to: 0.8, hold: 0.3 })] }, // (the breath goes out of it into the silk, and is drawn in again)
      { at: /^trunk$/, over: 1.6, does: [shaped({ swell: 0.85 }, { from: 0.05, to: 0.6, hold: 0.15 }), shaped({ blow: 0.6 }, { from: 0.3, to: 0.8, hold: 0.2 })] },
      { over: 1.1, does: [{ bones: /^stir[123]$/, turn: [7, 9, 0], beats: 3 }] },
    ],
  },
  habits: [ // Something stirs behind the silk; the back heaves; the mask is cocked at you.
    { every: [2.5, 5.5], over: 1.4, does: [{ bones: /^stir[123]$/, turn: [9, 13, 0], beats: 3 }] },
    { every: [4, 8], over: 1.8, does: [{ bones: /^spine[1-3]$/, turn: [0, 5, 5], beats: 1, late: 0.1 }, { bones: /^hump$/, turn: [-10, 0, 0], hold: 0.3 }] },
    { every: [5, 10], over: 2, does: [{ bones: HEAD, turn: [0, 6, 13], hold: 0.5, late: 0.05 }] },
  ],
};
