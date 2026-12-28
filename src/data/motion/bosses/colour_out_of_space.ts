/**
 * Only by analogy a colour, and only by analogy a body: it leans into its way as a flame does, and the whole of it wavers.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'whorl', limbs: /^arm[LR][abc]$/ },
  lean: { start: 0.8, pace: 10, most: 17 },
  hover: { far: 0.014, up: 0.014, every: 4.4 },
  soft: [{ bones: /^(s[1-4]|lick\d[bc]|arm[LR][bc]|stream\d[bc])$/, hz: 2, damp: 0.3, share: 0.35, most: 16 }],
  hurt: { // there is nothing there for steel: it comes open about the blade, leans from it as a flame does from a hand, and is whole again
    guard: 0, pain: 0, give: 1.2, draws: 1.2, back: 0.7, knock: { far: 0.06, hz: 0.75, damp: 0.5, tilt: 5, spin: 18 },
    dent: { bones: /^(whorl|s\d|lick\d[abc]|arm[LR][abc])$/, push: 0.075, girth: 0.26, reach: 0.25, speed: 3, hz: 0.75, damp: 1, parts: true },
  },
  habits: [ // It flares, as a fire does with no wind; an arm of it goes up, and is not an arm.
    { every: [2.5, 5.5], over: 1.5, does: [{ bones: /^s[0-4]$/, turn: [-4, 0, 7], beats: 1, late: 0.1 }, { bones: /^lick\d[abc]$/, turn: [-10, 0, 11], side: 'pair', beats: 1.5, late: 0.08 }] },
    { every: [3.5, 7.5], over: 1.9, does: [{ bones: /^arm[LR][abc]$/, turn: [-10, 0, 15], late: 0.06 }] },
  ],
};
