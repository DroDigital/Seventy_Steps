/**
 * It never leaves its chair, and nothing in it breathes: a mask and a pair of gloves, worked from elsewhere.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { arms } from '../motionRigs';
import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  rig: { hips: 'root', trunk: ['hips', 'belly', 'chest'], neck: ['neck'], head: 'head', arms: arms(null, 'upperArm*', 'foreArm*', 'hand*', [0, 0]), limbs: /^(thigh|shin|foot)[LR]$/, rigid: /^chair/ }, // (what a blow rocks is the chair, and all that is in it)
  steps: null,
  late: { head: 1.6, fore: 1.2, hand: 2.4, digits: 3.6 },
  soft: [
    { bones: /^head$/, hz: 2.2, damp: 0.3, share: 0.55, most: 14 },
    { bones: /^hand[LR]$/, hz: 3.4, damp: 0.42, share: 0.35, most: 12 },
    { bones: /^(index|fingers|thumb)[LR]$/, hz: 4.4, damp: 0.35, share: 0.4, most: 14 },
  ],
  still: { share: 0, why: 'what sits in the chair is a mask and a pair of gloves: nothing in them breathes' },
  adds: {
    // It is put at you out of its hood and laid aside, as a man leans to tell a secret; it shivers with the voice, and is let go of.
    whisperer_buzz: [
      { from: 0, to: 84, does: [
        { bones: /^(hips|belly|chest)$/, turn: [3, 0, 1], hold: 0.5, late: 0.03 },
        { bones: /^(neck|head)$/, turn: [3, -3, 8], from: 0.08, hold: 0.5, late: 0.03 },
      ] },
      { from: 22, to: 60, does: [
        { bones: /^(neck|head)$/, turn: [1.2, 0, 1.5], beats: 6, hold: 0.7, late: 0.02 },
        { bones: /^hand[LR]$/, turn: [2, 0, 0], beats: 6, hold: 0.7 },
      ] },
    ],
    // The arm goes up as if by a string at its wrist; that shoulder comes after it, the mask is laid along it, and it is let fall.
    whisperer_needle: [
      { from: 4, to: 45, does: [{ bones: /^handR$/, turn: [28, 0, 0], side: 'own', hold: 0.2 }] },
      { from: 6, to: 84, does: [
        { bones: /^(hips|belly|chest)$/, turn: [1, 0.8, -1], hold: 0.45, late: 0.03 },
        { bones: /^(neck|head)$/, turn: [2, -4, 6], from: 0.1, hold: 0.45, late: 0.03 },
      ] },
      { from: 46, to: 62, does: [
        { bones: /^(upperArm|foreArm)R$/, turn: [-5, 0, 0], side: 'own', hold: 0.05 },
        { bones: /^(chest|neck|head)$/, turn: [-2, 0, 0], from: 0.05, hold: 0.05, late: 0.1 },
      ] },
    ],
    // It has the machine speak: the mask comes round to the table, stiffly, and stays; at each word the table shudders; and it comes back to you.
    whisperer_cylinders: [
      { from: 2, to: 88, does: [{ bones: /^(neck|head)$/, turn: [1, -13, -2], hold: 0.55, late: 0.04 }, { bones: /^chest$/, turn: [0, -4, 0], hold: 0.55 }] },
      { from: 20, to: 52, does: [{ bones: /^table$/, turn: [0.5, 0, 0.6], side: 'own', beats: 6, hold: 0.5 }] },
      { from: 48, to: 92, does: [{ bones: /^table$/, turn: [1.2, 0, 1.6], side: 'own', beats: 3, hold: 0.4 }] },
    ],
    // What is under the gown moves in it, and the gown settles.
    whisperer_odour: [
      { from: 2, to: 80, does: [
        { bones: /^belly$/, turn: [-8, 0, 5], hold: 0.2 },
        { bones: /^chest$/, turn: [15, 0, -10], from: 0.06, hold: 0.2 },
        { bones: /^(neck|head)$/, turn: [5, 3, 5], from: 0.14, hold: 0.3, late: 0.04 },
        { bones: /^gown\d0$/, turn: [-9, 0, 0], beats: 2, from: 0.2, hold: 0.4, late: 0.05 },
      ] },
    ],
    // Its chin is drawn up, and both hands with it, off the lap; and it is dropped.
    summon: [
      { from: 0, to: 74, does: [
        { bones: /^(hips|belly|chest)$/, turn: [-1.5, 0, 0], hold: 0.35, late: 0.03 },
        { bones: /^(neck|head)$/, turn: [-9, 0, 0], from: 0.1, hold: 0.35, late: 0.03 },
        { bones: /^foreArm[LR]$/, turn: [-11, 3, 0], side: 'pair', from: 0.12, hold: 0.3 },
        { bones: /^hand[LR]$/, turn: [18, 0, 0], side: 'pair', from: 0.12, hold: 0.3 },
      ] },
      { from: 34, to: 60, does: [{ bones: /^(neck|head)$/, turn: [1.4, 0, 1.6], beats: 5, hold: 0.6 }] },
    ],
    // Its guard broken: the chair goes back on its hind legs and comes down, both gloves hop on the lap, and the head wabbles as a head does not.
    stagger: [
      { from: 0, to: 34, does: [
        { bones: /^root$/, turn: [-6.5, 1, 0], to: 0.5, hold: 0.05 },
        { bones: /^root$/, turn: [3, -0.5, 0], from: 0.42, to: 0.86, hold: 0.05 },
        { bones: /^table$/, turn: [6.5, -1, 0], side: 'own', to: 0.5, hold: 0.05 }, // (the table has no part in it)
        { bones: /^table$/, turn: [-3, 0.5, 0], side: 'own', from: 0.42, to: 0.86, hold: 0.05 },
        { bones: /^(belly|chest)$/, turn: [-5, 0, 0], to: 0.5, hold: 0.1, late: 0.02 },
        { bones: /^(belly|chest)$/, turn: [7, 0, 2], from: 0.36, to: 0.96, hold: 0.15, late: 0.02 },
        { bones: /^(neck|head)$/, turn: [4, 8, 9], beats: 2.5, to: 0.96, hold: 0.3, late: 0.02 },
        { bones: /^(neck|head)$/, turn: [7, 0, 4], from: 0.36, to: 0.96, hold: 0.15, late: 0.02 },
        { bones: /^foreArm[LR]$/, turn: [-6, 3, 0], side: 'pair', from: 0.03, to: 0.6, hold: 0.1 },
        { bones: /^upperArm[LR]$/, turn: [-11, 0, 0], side: 'pair', from: 0.36, to: 0.96, hold: 0.15 }, // (they lie on the lap as it bows over them)
        { bones: /^hand[LR]$/, turn: [16, 0, 0], side: 'pair', from: 0.06, to: 0.7, hold: 0.1 },
      ] },
    ],
    // It stiffens, and shakes in every joint, before there is nothing in it.
    death: [
      { from: 0, to: 32, does: [
        { bones: /^(belly|chest)$/, turn: [-4, 0, 0], hold: 0.4 },
        { bones: /^(neck|head)$/, turn: [3, 6, 8], beats: 4, hold: 0.5, late: 0.03 },
        { bones: /^hand[LR]$/, turn: [-8, 0, 5], beats: 3, hold: 0.4 },
      ] },
    ],
  },
  hurt: { // wax, and gloves, and a dressing gown on what is not a man: it is knocked about as things are, and set to rights, some while after, by what works it from elsewhere
    give: 1.1, back: 0.8, damp: 0.55, pain: 0, guard: 0, looks: 0, clip: 0.5, draws: 0, knock: { far: 0.006, hz: 1.7, damp: 0.2, tilt: 1.4 },
    own: [
      { at: /^chair$/, over: 1.35, does: [ // it goes over on the legs that are furthest from the blow, comes down past them, and knocks itself still; who sits in it nods to it
        { bones: /^root$/, turn: [-6.5, 0.8, 0], along: true, to: 0.28, hold: 0.05 },
        { bones: /^root$/, turn: [3.6, -0.5, 0], along: true, from: 0.24, to: 0.52, hold: 0.05 },
        { bones: /^root$/, turn: [-1.8, 0.3, 0], along: true, from: 0.48, to: 0.74, hold: 0.05 },
        { bones: /^table$/, turn: [6.5, 0, 0], along: true, side: 'own', to: 0.28, hold: 0.05 }, // (the table beside it stands as it did)
        { bones: /^table$/, turn: [-3.6, 0, 0], along: true, side: 'own', from: 0.24, to: 0.52, hold: 0.05 },
        { bones: /^table$/, turn: [1.8, 0, 0], along: true, side: 'own', from: 0.48, to: 0.74, hold: 0.05 },
        { bones: /^(neck|head)$/, turn: [8, 0, -2], along: true, from: 0.04, to: 0.36, hold: 0.05, late: 0.03 },
        { bones: /^(neck|head)$/, turn: [-5, 0, 3], along: true, from: 0.3, to: 0.66, hold: 0.05, late: 0.03 },
      ] },
      { at: /^trunk$/, not: /^chair$/, over: 2.1, does: [ // it sinks over the way it was driven, and lies so; then it is drawn up straight, in jerks
        { bones: /^(belly|chest)$/, turn: [5, -3, 6], from: 0.05, hold: 0.5, late: 0.03 },
        { bones: /^(neck|head)$/, turn: [5, -3, 8], from: 0.08, hold: 0.5, late: 0.03 },
        { bones: /^upperArm[LR]$/, turn: [-8, 0, 0], hold: 0.65 }, // (the gloves lie on the lap as it goes over)
        { bones: /^upperArm[LR]$/, turn: [-16, 0, 0], side: 'far', hold: 0.65 },
        { bones: /^(belly|chest|neck)$/, turn: [2.5, 0, 2], beats: 3, from: 0.62, to: 0.95, hold: 0.3 },
      ] },
      { at: /^head$/, over: 1.9, does: [ // it wabbles on its clamp, the face slips in the hood, and it is left lolling
        { bones: /^(neck|head)$/, turn: [3, 6, 8], beats: 4, to: 0.6, hold: 0.1 },
        { bones: /^(neck|head)$/, turn: [3, -3, 9], from: 0.2, hold: 0.5 },
        { bones: /^face$/, turn: [0, 4, 9], hold: 0.6 },
      ] },
      { at: /^arm$/, not: /^hand/, over: 1.7, does: [ // that shoulder is wrenched back, and the glove dragged with it; it is looked at a moment late
        { bones: /^(belly|chest)$/, turn: [-1, 5, -3], to: 0.55, hold: 0.15, late: 0.03 },
        { bones: /^upperArm[LR]$/, turn: [6, -3, 1], to: 0.5, hold: 0.15 },
        { bones: /^foreArm[LR]$/, turn: [-7, -4, 0], to: 0.5, hold: 0.15 },
        { bones: /^(neck|head)$/, turn: [5, 6, -2], from: 0.3, hold: 0.55, late: 0.02 },
      ] },
      { at: /^hand[LR]$/, over: 1.5, does: [ // it hops on the lap, and is dropped there; it is looked at a moment late
        { bones: /^upperArm[LR]$/, turn: [-3, 0, 4], to: 0.32, hold: 0.05 },
        { bones: /^foreArm[LR]$/, turn: [-6, 2, 0], from: 0.02, to: 0.36, hold: 0.05 },
        { bones: /^hand[LR]$/, turn: [16, 0, 0], from: 0.04, to: 0.44, hold: 0.1 },
        { bones: /^(neck|head)$/, turn: [7, 4, 0], from: 0.3, hold: 0.55, late: 0.02 },
      ] },
      { at: /^limb$/, over: 1.7, does: [ // the legs hang in the gown: a knee is knocked aside, a foot kicks up and swings, and it slips down in its seat on that side
        { bones: /^shin[LR]$/, turn: [-20, 0, 5], beats: 2, to: 0.75, hold: 0.05 },
        { bones: /^(hips|belly)$/, turn: [-3, 0, -5], hold: 0.55 },
        { bones: /^(chest|neck)$/, turn: [4, 0, 8], from: 0.03, hold: 0.55 },
        { bones: /^head$/, turn: [7, 3, 4], from: 0.3, hold: 0.5 },
      ] },
    ],
  },
};
