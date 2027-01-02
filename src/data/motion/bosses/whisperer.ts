/**
 * It never leaves its chair, and nothing in it breathes: a mask and a pair of gloves, worked from elsewhere.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { arms } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const FACE = /^(neck|head)$/;

/** Its head goes over by notches, as on a wheel that has lost some of its teeth, each from `at` on; and at `till` all of that is taken back at once. */
const notches = (at: readonly number[], till: number, turn: MotionStroke['turn']): readonly MotionStroke[] =>
  at.map((from) => ({ bones: FACE, turn, side: 'own', from, to: till, hold: 1 - 0.045 / (till - from) }));

/** There is little in those clothes: what is struck of them falls in, and is drawn out again when somebody thinks of it. */
const caves = (bones: RegExp, much: number, more: Partial<MotionStroke> = {}): MotionStroke => ({ bones, turn: [0, 0, 0], size: [-much, 0, -much], hold: 0.55, ...more });

export const MOTION: Motion = {
  rig: { hips: 'root', trunk: ['hips', 'belly', 'chest'], neck: ['neck'], head: 'head', arms: arms(null, 'upperArm*', 'foreArm*', 'hand*', [0, 0]), limbs: /^(thigh|shin|foot)[LR]$/, rigid: /^chair/, apart: /^table$/ }, // (what a blow rocks is the chair, and all that is in it)
  skin: [{ of: /^(thigh|shin|foot|foreArm|hand|chairArm)[LR]$/, not: /^scarf/, lone: true }], // (its maker hung five points of the gown on the ends of the scarf)
  steps: null,
  place: { stands: { bone: 'root', feet: [[0.35, 0.13], [-0.35, 0.13], [0.31, -0.29], [-0.31, -0.29]], sits: 0.3, knock: 'snd_chair' } }, // what throws it rocks the great chair on its feet
  late: { head: 1.6, fore: 1.2, hand: 2.4, digits: 3.6 },
  soft: [
    { bones: /^head$/, hz: 2.2, damp: 0.3, share: 0.55, most: 14 },
    { bones: /^hand[LR]$/, hz: 3.4, damp: 0.42, share: 0.35, most: 12 },
    { bones: /^(index|fingers|thumb)[LR]$/, hz: 4.4, damp: 0.35, share: 0.4, most: 14 },
  ],
  bends: [ // (a man's old dressing gown and a bandage of a scarf, wadded round what is not to be seen: shoved aside, chair and all, its lap flew up stiff as a board)
    { bones: /^gown\d[01]$/, most: 7 },
    { bones: /^scarf[LR][01]$/, most: 9 },
  ],
  still: { share: 0, why: 'what sits in the chair is a mask and a pair of gloves: nothing in them breathes' },
  adds: {
    // Nothing breathes. But a head that is only clamped on goes over, notch by notch, and is snatched straight; one glove is let hang from a thread, and dropped; and the tall thing with the two lenses, on the table, looks at you.
    idle: [{ from: 0, to: 480, round: true, does: [] }, { from: 30, to: 300, does: [...notches([0.02, 0.2, 0.36, 0.58], 0.92, [0.5, 0, 2.6]), ...notches([0.28, 0.62], 0.92, [1.6, 0, 0])] },
      { from: 300, to: 400, does: [
        { bones: /^foreArmR$/, turn: [-5, 0, 0], side: 'own', hold: 0.5 }, { bones: /^handR$/, turn: [24, 0, 0], side: 'own', from: 0.05, hold: 0.55 }, { bones: /^(index|fingers)R$/, turn: [-14, 0, 0], side: 'own', beats: 2, from: 0.2, to: 0.8 },
        { bones: /^belly$/, turn: [0, 0, 0], size: [0.1, 0, 0.16], from: 0.1, to: 0.6, hold: 0.1 }, { bones: /^chest$/, turn: [0, 0, 0], size: [0.07, 0, 0.1], from: 0.4, to: 0.9, hold: 0.1 }, // (and something goes up under the gown, where no breath is)
      ] },
      { from: 200, to: 470, does: [{ bones: /^lens$/, turn: [0, -46, 0], side: 'own', hold: 0.7 }] },
    ],
    // It is put at you out of its hood and laid aside, as a man leans to tell a secret, and its whole weight hangs on nothing there; it shakes with the voice, and the chair and all that is on the table with it; and it is let go of.
    whisperer_buzz: [
      { from: 0, to: 84, does: [
        { bones: /^(hips|belly|chest)$/, turn: [4.5, 0, 2], hold: 0.5, late: 0.03 },
        { bones: FACE, turn: [-2, -4, 11], from: 0.06, hold: 0.5, late: 0.03 },
        { bones: /^upperArm[LR]$/, turn: [-10, 0, 0], side: 'pair', hold: 0.5 }, // (the gloves are left lying on the lap)
      ] },
      { from: 20, to: 60, loose: true, does: [
        { bones: FACE, turn: [1.6, 0, 2.2], beats: 9, hold: 0.7, late: 0.02 },
        { bones: /^hand[LR]$/, turn: [5, 0, 0], beats: 9, hold: 0.7 },
        { bones: /^root$/, turn: [0.35, 0, 0.5], side: 'own', beats: 10, hold: 0.7 },
        { bones: /^(lens|discTop)$/, turn: [0, 5, 2], side: 'own', beats: 9, hold: 0.7 },
      ] },
      { from: 78, to: 94, does: [{ bones: /^(chest|neck|head)$/, turn: [4, 0, 5], hold: 0.05, late: 0.1 }] },
    ],
    // It is the tall thing with the two lenses that looks: the mask is drawn round after it, a notch behind, with its chin up, and has to go the whole way with it.
    whisperer_scan: [
      { from: 4, to: 128, loose: true, does: [
        { bones: FACE, turn: [-3, 0, -5], side: 'own', hold: 0.7, late: 0.02 },
        { bones: /^(chest|neck|head)$/, turn: [0, 13, 0], side: 'own', from: 0.06, to: 0.52, hold: 0.45, late: 0.03 },
        { bones: /^(chest|neck|head)$/, turn: [0, -13, 0], side: 'own', from: 0.46, to: 1, hold: 0.45, late: 0.03 },
        { bones: /^table$/, turn: [0.8, 0, 1], side: 'own', beats: 9, from: 0.05, to: 0.9, hold: 0.7 },
        { bones: /^discTop$/, turn: [0, 90, 0], side: 'own', beats: 2, hold: 0.8 },
        { bones: /^hand[LR]$/, turn: [14, 0, 0], side: 'pair', from: 0.1, to: 0.9, hold: 0.7 },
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
    // It has the machine speak: the mask is jerked round to the table and stays; at each word the table jumps and the cylinder's lid with it; and as the thing is thrown all of it starts back into its chair.
    whisperer_cylinders: [
      { from: 2, to: 88, does: [{ bones: FACE, turn: [3, -19, -5], side: 'own', hold: 0.7, late: 0.03 }, { bones: /^(belly|chest)$/, turn: [2, -7, -3], side: 'own', hold: 0.65 }] },
      { from: 12, to: 52, loose: true, does: [
        { bones: /^table$/, turn: [1.6, 0, 2.2], side: 'own', beats: 6, hold: 0.6 },
        { bones: /^lens$/, turn: [7, 24, 0], side: 'own', beats: 3, hold: 0.6 }, { bones: /^discTop$/, turn: [5, 60, 7], side: 'own', beats: 4, hold: 0.6 },
      ] },
      { from: 48, to: 76, does: [{ bones: /^(belly|chest|neck)$/, turn: [-6, 0, 2], side: 'own', hold: 0.1, late: 0.05 }, { bones: /^hand[LR]$/, turn: [22, 0, 0], side: 'pair', hold: 0.1 }] },
      { from: 48, to: 92, does: [{ bones: /^table$/, turn: [2.2, 0, 2.6], side: 'own', beats: 3, hold: 0.3 }] },
    ],
    // What is under the gown moves in it: it fills below, and that goes up it to the neck and lifts the head back, and goes out of it; and the clothes sink in on what is left.
    whisperer_odour: [
      { from: 2, to: 86, does: [
        { bones: /^belly$/, turn: [-7, 0, 4], size: [0.3, 0, 0.42], to: 0.46, hold: 0.25 },
        { bones: /^chest$/, turn: [-4, 0, 0], size: [0.2, 0, 0.3], from: 0.16, to: 0.6, hold: 0.2 },
        { bones: FACE, turn: [-10, 0, 7], from: 0.16, to: 0.6, hold: 0.35, late: 0.04 },
        { bones: /^(belly|chest)$/, turn: [5, 0, -3], size: [-0.16, 0, -0.2], from: 0.44, hold: 0.3, late: 0.03 },
        { bones: FACE, turn: [13, 3, 6], from: 0.5, hold: 0.3, late: 0.04 },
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
  falls: /^(mask|shed[LR])$/, // (as it comes out: the waxen face, and the hands that were gloves)
  hurt: { // wax, and gloves, and a dressing gown on what is not a man: it is knocked about as things are, and set to rights, some while after, by what works it from elsewhere
    give: 1.1, back: 0.8, damp: 0.55, pain: 0, guard: 0, looks: 0, clip: 0.5, draws: 0, knock: { far: 0.006, hz: 1.7, damp: 0.2, tilt: 5.4 }, // (the great chair is rocked the way the blow went, up on the two feet on the far side of it, and knocks itself still)
    own: [
      { at: /^chair$/, over: 1.35, does: [ // who sits in it is thrown about in it like a parcel: back into the one wing as it goes up, out over his own knees as it comes down
        { bones: /^root$/, turn: [-5, 0, 0], along: true, side: 'own', to: 0.22, hold: 0.1 },
        { bones: /^(belly|chest)$/, turn: [-7, 0, 0], along: true, side: 'own', to: 0.34, hold: 0.1, late: 0.02 },
        { bones: /^(belly|chest)$/, turn: [8, 0, 0], along: true, side: 'own', from: 0.28, to: 0.9, hold: 0.15, late: 0.02 },
        { bones: FACE, turn: [9, 0, -2], along: true, from: 0.04, to: 0.36, hold: 0.05, late: 0.03 },
        { bones: FACE, turn: [18, 0, 6], along: true, from: 0.34, to: 1, hold: 0.25, late: 0.03 },
        { bones: /^upperArm[LR]$/, turn: [-13, 0, 0], side: 'pair', from: 0.28, to: 0.9, hold: 0.15 },
      ] },
      { at: /^trunk$/, not: /^chair$/, over: 2.1, does: [ // the gown falls in where there should be a breast, and it goes down over that till it hangs on its own lap; then it is drawn up straight, in jerks
        caves(/^(belly|chest)$/, 0.24, { to: 0.9 }),
        { bones: /^(hips|belly|chest)$/, turn: [4, -2, 4], side: 'own', from: 0.03, hold: 0.45, late: 0.03 },
        { bones: FACE, turn: [14, -3, 10], from: 0.06, hold: 0.5, late: 0.03 },
        { bones: /^upperArm[LR]$/, turn: [-13, 0, 0], side: 'pair', hold: 0.55 }, // (the gloves lie on the lap as it goes over)
        { bones: /^(belly|chest|neck)$/, turn: [3.5, 0, 3], beats: 3, from: 0.6, to: 0.95, hold: 0.3 },
      ] },
      { at: /^head$/, over: 1.9, does: [ // it wabbles on its clamp, the face slips in the hood, and it is left lolling on that shoulder, looking at nothing
        { bones: FACE, turn: [4, 9, 11], beats: 4, to: 0.6, hold: 0.1 },
        { bones: FACE, turn: [-5, -7, 21], from: 0.16, hold: 0.6 },
        { bones: /^face$/, turn: [0, 6, 13], hold: 0.6 },
        { bones: /^chest$/, turn: [0, 0, 6], from: 0.16, to: 0.9, hold: 0.5 },
      ] },
      { at: /^arm$/, not: /^hand/, over: 1.7, does: [ // that sleeve falls in flat, the shoulder wrenched back over the chair's arm, and the glove comes off the lap after it
        caves(/^(upperArm|foreArm)[LR]$/, 0.45, { to: 0.85 }),
        { bones: /^(belly|chest)$/, turn: [-2, 11, -8], to: 0.75, hold: 0.35, late: 0.03 },
        { bones: /^upperArm[LR]$/, turn: [20, 0, 18], to: 0.7, hold: 0.35 },
        { bones: FACE, turn: [6, 9, -3], from: 0.3, hold: 0.55, late: 0.02 },
      ] },
      { at: /^hand[LR]$/, over: 1.7, does: [ // it hops on the lap, fingers up, and is dropped; and the whole of it, that was hung from there, keels over that arm of the chair after it
        { bones: /^upperArm[LR]$/, turn: [-3, 0, 4], to: 0.32, hold: 0.05 },
        { bones: /^foreArm[LR]$/, turn: [-6, 2, 0], from: 0.02, to: 0.36, hold: 0.05 },
        { bones: /^hand[LR]$/, turn: [18, 0, 0], from: 0.04, to: 0.44, hold: 0.1 },
        { bones: /^(index|fingers|thumb)[LR]$/, turn: [-16, 0, 0], beats: 2.5, from: 0.1, to: 0.7 },
        { bones: /^(belly|chest)$/, turn: [1, 2, -8], from: 0.05, to: 0.94, hold: 0.5 },
        { bones: FACE, turn: [9, 5, -12], from: 0.1, hold: 0.5, late: 0.02 },
      ] },
      { at: /^limb$/, over: 1.7, does: [ // the legs hang in the gown: a foot kicks up and swings, and all of it slides down in its seat till the chin is on its breast, and is hauled up again by the collar
        { bones: /^shin[LR]$/, turn: [-34, 0, 6], beats: 2, to: 0.75, hold: 0.05 },
        caves(/^thigh[LR]$/, 0.35, { to: 0.9 }),
        { bones: /^hips$/, turn: [-15, 0, -6], move: [0, -0.035, 0.06], side: 'own', hold: 0.55 },
        { bones: /^(belly|chest)$/, turn: [5, 0, 7], from: 0.03, hold: 0.55 },
        { bones: FACE, turn: [14, 3, 5], from: 0.12, hold: 0.5 },
      ] },
    ],
  },
};
