/**
 * A mountain that walked: a breath from the belly to the mantle and a wave down the feelers; he lumbers, and looks a long way down.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { GIANT } from '../motionKinds';
import { arms, HEAD, legs } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion } from '../motionTypes';

/** The hoses of his face, each a chain of ten; and what hangs on him in heaps. */
const FEELERS = /^feeler[LR]\d_\d$/;
const ROOTS = /^feeler[LR]\d_[0-3]$/;
const ENDS = /^feeler[LR]\d_[4-9]$/;
const SLACK = /^(belly|flank[LR]|sag)$/;

export const MOTION: Motion = {
  ...GIANT,
  rig: { hips: 'hips', trunk: ['spine1', 'spine2', 'chest'], neck: ['neck'], head: 'head', arms: arms('clav*', 'arm*', 'fore*', 'hand*', [0.6, 0.6]), legs: legs('ball*', 'thigh*', 'foot*'), hands: legs('hand*', 'arm*', 'hand*', 'fore*') }, // (he goes stooped, his hands on the ground: they are set down in turn like his feet)
  steps: { turn: { hips: 0.5, chest: 0.2, feet: 0.55 }, stride: [0.75, 1.25] },
  carriage: { hips: 7, chest: 7, list: 5, sway: 0.018, bob: 0.01, arms: 13, elbow: 8 },
  breath: { every: 4.4, chest: 1.7, shoulders: 1.5, belly: 1, winded: 0.6 },
  gaze: { chest: 0.16, yaw: 40, up: 8, down: 21, hz: 1.2, plumb: /^(feeler|petal)/, throws: 1 }, // (seen from under him: bowed further his brow hides his eyes; the feelers of his face hang by their own weight)
  lies: /^feeler[LR]\d_\d$/, // (the hoses of his face reach the ground as he bows: they come down on it, and lie there)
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
  adds: {
    cthulhu_call: [{ from: 22, to: 112, does: [ // his head goes back for it, his wings come up, and every hose of his face stands out from the cry
      { bones: HEAD, turn: [-13, 0, 0], hold: 0.4 }, { bones: HEAD, turn: [0, 7, 4], beats: 1.5, from: 0.35 }, { bones: /^chest$/, turn: [-5, 0, 0], hold: 0.4 }, { bones: /^wing[LR]A$/, turn: [0, 0, 16], side: 'pair', hold: 0.35 },
      { bones: FEELERS, turn: [-2.4, 0, 2.6], side: 'pair', from: 0.25, late: 0.02, hold: 0.35 }, { bones: SLACK, turn: [0, 0, 0], size: [0.07, 0.02, 0.09], to: 0.5, hold: 0.2 },
    ] }],
    speak: [{ from: 0, to: 90, round: true, does: [ // (it is in his feelers that it is seen: they stir with each word, and his head goes with them)
      { bones: FEELERS, turn: [-2.2, 0, 2.2], side: 'pair', beats: 2, late: 0.03 }, { bones: HEAD, turn: [-5, 0, 0] }, { bones: HEAD, turn: [4, 5, 3], beats: 1 }, { bones: /^mantle[12]$/, turn: [0, 0, 0], size: [0.05, 0.04, 0.05], beats: 2 },
    ] }],
  },
  hurt: { // nothing a man does throws the mountain of him, and yet he feels it: the place creeps, what bears it is slowly taken from under the blade, and all that hangs from his face says so
    give: 2, looks: 0.7, dwells: 0.7, slow: 0.7, guard: 0, pain: 1.1, clip: 0.6, // (nor does he put a hand to it: one that came down beside who struck him would be read as a claw)
    dent: { bones: /^(belly|flank[LR]|sag|rump|mantle[12])$/, push: 0.016, girth: 0.07, reach: 0.24, speed: 0.8, hz: 1.6, damp: 0.18, over: true }, // ("gelatinous": it goes through all his slack flesh)
    shy: [{ bones: /^feeler[LR]\d_\d$/, deg: 6, reach: 0.2 }, { bones: /^(toe|dig|tip)\d[LR]$/, deg: 17, reach: 0.12 }],
    own: [
      // the skull: it goes back, what fills it heaves, and the feelers are flung out from it
      { at: /^(head|flaps)$/, over: 1, does: [
        { bones: HEAD, turn: [-13, 0, 0], along: true, to: 0.6, hold: 0.35 }, { bones: HEAD, turn: [0, 7, 6], from: 0.4, beats: 1 },
        { bones: /^petal\da$/, turn: [0, 0, 12], side: 'pair', beats: 1.5 }, shaped({ swell: 0.6 }, { from: 0.05, to: 0.75, hold: 0.15 }),
        { bones: FEELERS, turn: [-3.4, 0, 3.4], side: 'pair', late: 0.03, to: 0.8, hold: 0.25 },
      ] },
      // the eyes: shut, all six, and the whole face is turned away from it
      { at: /^eyes$/, over: 1, does: [
        { bones: /^lid[LR]\d$/, turn: [34, 0, 0], side: 'own', to: 0.85, hold: 0.7 }, { bones: HEAD, turn: [9, -20, 8], hold: 0.45 }, { bones: /^chest$/, turn: [0, -7, 0], hold: 0.4 },
        { bones: FEELERS, turn: [-4.5, 0, 0], side: 'own', late: 0.03, hold: 0.35 },
      ] },
      // the beard of feelers: their ends are snatched up and curled in under his chin, and are let down again one after another
      { at: /^feelers$/, over: 1.1, does: [
        { bones: ROOTS, turn: [3, 0, 2], side: 'pair', hold: 0.35 }, { bones: ENDS, turn: [-11, 0, 0], side: 'struck', late: 0.02, hold: 0.4 }, { bones: ENDS, turn: [-4, 0, 0], side: 'far', late: 0.03, from: 0.12, hold: 0.3 }, { bones: HEAD, turn: [-4, -9, 0], hold: 0.35 },
      ] },
      // his breast and his belly: the slack of him is driven in, comes back past where it hung, and he bows over it
      { at: /^(stalk|breast)$/, over: 1.1, does: [
        { bones: SLACK, turn: [0, 0, 0], size: [-0.1, -0.05, -0.16], to: 0.5, hold: 0.25 }, { bones: SLACK, turn: [0, 0, 0], size: [0.1, 0.04, 0.13], from: 0.36, to: 0.85, hold: 0.15 },
        { bones: /^chest$/, turn: [9, 0, 0], along: true, to: 0.7, hold: 0.35 }, { bones: /^hips$/, turn: [0, 0, 0], move: [0, -0.014, -0.022], along: true, hold: 0.35 }, { bones: /^wing[LR]A$/, turn: [0, 0, 8], side: 'pair', from: 0.08, hold: 0.25 },
      ] },
      // a shoulder: it is drawn up and back out of reach, and he turns his other side
      { at: /^arm[LR]$/, over: 1, does: [
        { bones: /^clav[LR]$/, turn: [0, 9, -11], hold: 0.45 }, { bones: /^chest$/, turn: [0, 13, 5], hold: 0.4 }, { bones: HEAD, turn: [4, 9, 0], from: 0.1, hold: 0.4 }, { bones: /^weed[LR]/, turn: [0, 0, 9], beats: 2 },
      ] },
      // a forearm or a claw: the claws are clenched and it is drawn back beside his hip, low (held up before him it would be read as a blow), and his head comes down over it
      { at: /^(fore|paw)[LR]$/, over: 1.1, does: [
        { bones: /^fore[LR]$/, turn: [-20, 0, 0], hold: 0.45 }, { bones: /^arm[LR]$/, turn: [20, 0, 0], hold: 0.45 }, { bones: /^(dig|tip)\d[LR]$/, turn: [24, 0, 0], hold: 0.5, from: 0.02 },
        { bones: /^chest$/, turn: [5, 9, -6], hold: 0.4 }, { bones: HEAD, turn: [6, 10, 0], from: 0.12, hold: 0.4 },
      ] },
      // a thigh: that hip gives, and all the mountain comes down over it
      { at: /^thigh[LR]$/, over: 1.1, does: [
        { bones: /^hips$/, turn: [0, 6, -7], move: [0.016, -0.045, 0], hold: 0.45 }, { bones: /^chest$/, turn: [6, 6, 6], hold: 0.4 }, { bones: SLACK, turn: [0, 0, 0], size: [0.08, -0.05, 0.08], from: 0.25, hold: 0.2 }, { bones: /^wing[LR]A$/, turn: [0, 0, 22], side: 'far', from: 0.05, hold: 0.35 },
      ] },
      // a shin: he takes his weight off it, over upon the other leg, his arm out on that side
      { at: /^shin[LR]$/, over: 1, does: [
        { bones: /^hips$/, turn: [0, 0, 9], move: [-0.05, -0.012, 0], hold: 0.45 }, { bones: /^chest$/, turn: [0, -5, 5], hold: 0.4 }, { bones: /^arm[LR]$/, turn: [-8, 0, -26], hold: 0.4, from: 0.06 }, { bones: HEAD, turn: [5, 9, -4], from: 0.12, hold: 0.4 },
      ] },
      // a foot: the toes go up from the stones, and he bows to see what is there, his head to the side of it and the feelers held out from his face (bowed further they hang back between his legs)
      { at: /^foot[LR]$/, over: 1.2, does: [
        { bones: /^toe\d[LR]$/, turn: [-26, 0, 0], hold: 0.5 }, { bones: /^hips$/, turn: [2, 0, 3], move: [-0.014, 0, -0.016], hold: 0.45 }, { bones: /^chest$/, turn: [3, 6, 0], from: 0.08, hold: 0.45 }, { bones: HEAD, turn: [-5, 10, 5], from: 0.15, hold: 0.45 }, { bones: FEELERS, turn: [-6, 0, 0], from: 0.08, late: 0.02, hold: 0.45 },
      ] },
      // a wing: it is snatched up from the blade, beaten down once, and folded
      { at: /^wing[LR]$/, over: 1, does: [
        { bones: /^wing[LR]A$/, turn: [0, 0, 24], to: 0.6, hold: 0.25 }, { bones: /^wing[LR]A$/, turn: [0, 0, -9], from: 0.5, hold: 0.2 }, { bones: /^wing[LR](H|\d[abc])$/, turn: [0, 0, 7], hold: 0.25, late: 0.04 }, { bones: /^wing[LR]A$/, turn: [0, 0, 10], side: 'far', from: 0.1, hold: 0.25 }, { bones: /^chest$/, turn: [5, -8, 6], hold: 0.35 },
      ] },
      { not: /^(head|eyes|feelers|flaps)$/, over: 1.2, does: [{ bones: FEELERS, turn: [-3, 0, 2.4], side: 'pair', beats: 1, late: 0.03 }] },
    ],
  },
  habits: [ // All the feelers of his face stir at once; the wings are half lifted, and let down; the head swings over what is under him.
    { every: [2.5, 5.5], over: 1.5, does: [{ bones: /^feeler[LR]\d_\d$/, turn: [-4, 0, 3.5], side: 'pair', beats: 1.5, late: 0.04 }] },
    { every: [5, 10], over: 1.7, does: [{ bones: /^wing[LR]A$/, turn: [0, 0, 11], side: 'pair', hold: 0.25 }, { bones: /^wing[LR](H|\d[abc])$/, turn: [0, 0, 4], side: 'pair', hold: 0.25, late: 0.04 }] },
    { every: [5, 10], over: 2, does: [{ bones: HEAD, turn: [3, 8, 4], beats: 1, late: 0.06 }, { bones: /^chest$/, turn: [0, 4, 0], beats: 1 }] },
  ],
  later: [{ from: 2, gaze: { chest: 0.16, yaw: 40, up: 6, down: 1, hz: 1.2, plumb: /^(feeler|petal)/ } }], // (sunk to the breast his face is as low as who stands before him, and his feelers lie out over the ground: bowed further he drives them into it)
};
