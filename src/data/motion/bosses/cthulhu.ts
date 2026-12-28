/**
 * A mountain that walked: a breath from the belly to the mantle and a wave down the feelers; he lumbers, and looks a long way down.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { GIANT } from '../motionKinds';
import { arms, HEAD, legs } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  ...GIANT,
  rig: { hips: 'hips', trunk: ['spine1', 'spine2', 'chest'], neck: ['neck'], head: 'head', arms: arms('clav*', 'arm*', 'fore*', 'hand*', [0.6, 0.6]), legs: legs('ball*', 'thigh*', 'foot*'), hands: legs('hand*', 'arm*', 'hand*', 'fore*') }, // (he goes stooped, his hands on the ground: they are set down in turn like his feet)
  steps: { turn: { hips: 0.5, chest: 0.2, feet: 0.55 }, stride: [0.75, 1.25] },
  carriage: { hips: 7, chest: 7, list: 5, sway: 0.018, bob: 0.01, arms: 13, elbow: 8 },
  breath: { every: 4.4, chest: 1.7, shoulders: 1.5, belly: 1, winded: 0.6 },
  gaze: { chest: 0.16, yaw: 40, up: 8, down: 21, hz: 1.2, plumb: /^(feeler|petal)/ }, // (seen from under him: bowed further his brow hides his eyes; the feelers of his face hang by their own weight)
  swells: [{ bones: /^(belly|flank[LR]|sag|rump|mantle[12])$/, much: 0.035, every: 4.4, late: 0.12 }],
  waves: [
    { bones: /^feeler[LR]\d_\d$/, deg: 2.6, every: 2.6, late: 0.09, deeper: 1.06, still: 0.4 },
    { bones: /^wing[LR](H|\d[abc])$/, deg: 1.5, every: 4.2, late: 0.14 },
    { bones: /^weed[LR]/, deg: 3, every: 3, late: 0.2 },
  ],
  soft: [
    { bones: /^head$/, hz: 2.2, damp: 0.6, share: 0.18, most: 6 },
    { bones: /^hand[LR]$/, hz: 3, damp: 0.45, share: 0.3, most: 12 },
    { bones: /^(dig|tip)\d[LR]$/, hz: 3.6, damp: 0.4, share: 0.35, most: 13 },
    { bones: /^feeler[LR]\d_[1-9]$/, hz: 2.6, damp: 0.32, share: 0.3, most: 10 },
    { bones: /^wing[LR](H|\d[abc])$/, hz: 1.7, damp: 0.36, share: 0.3, most: 10 },
    { bones: /^weed[LR]/, hz: 2.2, damp: 0.3, share: 0.5, most: 20 },
  ],
  hurt: { // nothing a man does moves the mountain of him: the flesh creeps at the place, the toes are drawn from it, the feelers of his face writhe and the wings lift a little
    give: 1.6, looks: 0.6, dwells: 0.6, slow: 1, guard: 0, // (nor does he put a hand to it: one that came down beside who struck him would be read as a claw)
    shy: [{ bones: /^feeler[LR]\d_\d$/, deg: 5, reach: 0.2 }, { bones: /^(toe|dig|tip)\d[LR]$/, deg: 17, reach: 0.12 }],
    own: [
      { over: 1.2, does: [{ bones: /^feeler[LR]\d_\d$/, turn: [-3, 0, 2.4], side: 'pair', beats: 1, late: 0.03 }, { bones: /^wing[LR]A$/, turn: [0, 0, 5], side: 'pair', hold: 0.15 }] },
      { at: /^head$/, over: 1.1, does: [{ bones: /^petal\da$/, turn: [0, 0, 12], side: 'pair', beats: 1.5 }, shaped({ swell: 0.6 }, { from: 0.05, to: 0.75, hold: 0.15 })] }, // (what fills his skull heaves)
    ],
  },
  habits: [ // All the feelers of his face stir at once; the wings are half lifted, and let down; the head swings over what is under him.
    { every: [2.5, 5.5], over: 1.5, does: [{ bones: /^feeler[LR]\d_\d$/, turn: [-4, 0, 3.5], side: 'pair', beats: 1.5, late: 0.04 }] },
    { every: [5, 10], over: 1.7, does: [{ bones: /^wing[LR]A$/, turn: [0, 0, 11], side: 'pair', hold: 0.25 }, { bones: /^wing[LR](H|\d[abc])$/, turn: [0, 0, 4], side: 'pair', hold: 0.25, late: 0.04 }] },
    { every: [5, 10], over: 2, does: [{ bones: HEAD, turn: [3, 8, 4], beats: 1, late: 0.06 }, { bones: /^chest$/, turn: [0, 4, 0], beats: 1 }] },
  ],
};
