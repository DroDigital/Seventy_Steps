/**
 * "They dance reminiscently": a god of earth, four men high and very slender, going over an old dance by itself to a measure it alone
 * hears. Its hip goes out, its breast comes after it the other way and its long neck last, and its face, that is a carven one, has no part
 * in any of it. It lays no hand on a wound, as no man has ever been let see it in want of anything: a blow only puts it out of its step,
 * and it makes a figure of the dance of that, another for each part of it.
 * Then the sky has hold of it ("I am falling into the sky!"), by the left wrist. From there on it is a thing that hangs, its legs loose under
 * it, and a blow sets it swinging.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { GIANT } from '../motionKinds';
import { ARM, COLLAR, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const SPINE = /^spine$/;
const CHEST = /^chest$/;
const NECK = /^neck$/;
const SKULL = /^head$/;
const ARM_L = /^armL$/;
const ARM_R = /^armR$/;
const FORE_L = /^foreL$/;
const FORE_R = /^foreR$/;
const HAND_L = /^handL$/;
const HAND_R = /^handR$/;
const THIGH = /^thigh[LR]$/;
const SHIN = /^shin[LR]$/;

/** The hips taken so far, its feet staying where they stand (or hanging after them, once it hangs). */
const goes = (aside: number, up: number, ahead: number, more: Partial<MotionStroke> = {}): MotionStroke => ({ bones: HIPS, turn: [0, 0, 0], move: [aside, up, ahead], ...more });

/** The measure: the hip out to one side, the loins bent back from it, the breast over it again, the head the last; `beats` of it, `much` as far. */
const measure = (beats: number, much = 1): readonly MotionStroke[] => [
  { bones: HIPS, turn: [0, 0, 3 * much], move: [0.026 * much, 0, 0], side: 'own', beats },
  { bones: SPINE, turn: [0, 3 * much, 6 * much], side: 'own', beats, from: 0.02, to: 1.02 },
  { bones: CHEST, turn: [0, 4 * much, -11 * much], side: 'own', beats, from: 0.045, to: 1.045 },
  { bones: NECK, turn: [0, 0, 7 * much], side: 'own', beats, from: 0.07, to: 1.07 },
  { bones: SKULL, turn: [0, 0, 5 * much], side: 'own', beats, from: 0.08, to: 1.08 },
];

export const MOTION: Motion = {
  ...GIANT,
  rig: man([0.4, 0.8]),
  carriage: { hips: 9, chest: 7, list: 6, sway: 0.017, bob: 0.01, arms: 14, elbow: 12 },
  breath: { every: 5.4, chest: 2.4, shoulders: 1.6, belly: 1, winded: 0.5 }, // (they are gods, and not put out of breath)
  shift: { every: [7, 13], over: 2.6, far: 0.012, list: 2, turn: 3 }, // (the measure takes its weight from foot to foot)
  gaze: { chest: 0.18, yaw: 50, up: 20, down: 46, hz: 0.95, throws: 1 },
  waves: [{ bones: /^(spine|chest|neck)$/, deg: 1.5, every: 5.6, late: 0.16 }],
  casts: {
    much: 0.8,
    blows: {
      // "Stern and terrible shone that face that the sunset lit with fire": all of it is wound to its right behind the shut lids, and unwinds after its own look from one end of the world to the other.
      greatones_glance: [
        { at: 0.45, ahead: -0.012, up: -0.03, aside: 0.012, lean: 9, turn: 20, tilt: 8, nod: 4, raise: 5, off: 10 },
        { at: 1, ahead: 0.016, up: 0.018, aside: 0.045, lean: -5, turn: 34, tilt: 13, nod: -3, raise: 8, off: 24, reach: 10 },
        { at: 1.5, ahead: 0.026, up: -0.012, aside: 0, lean: 3, turn: 0, tilt: 0, nod: 0, off: 32 },
        { at: 2, ahead: 0.016, up: 0.014, aside: -0.05, lean: 4, turn: -36, tilt: -14, off: 24, reach: -14 },
        { at: 2.45, up: -0.022, aside: -0.018, lean: 8, turn: -15, tilt: -6, nod: 4, raise: -3, off: 6 },
      ],
      // It is hauled down out of the sky by main force, a star to each hand.
      greatones_stars: [
        { at: 0.5, ahead: 0.012, up: -0.045, lean: 14, turn: 9, tilt: 5, nod: 12, raise: 5 },
        { at: 0.94, ahead: -0.022, up: 0.014, lean: -15, nod: -14, raise: 12 },
        { at: 1.1, ahead: -0.02, up: 0.014, lean: -14, nod: -13, raise: 11, shake: 0.8 },
        { at: 1.9, ahead: 0.02, up: -0.05, lean: 12, turn: 14, tilt: 8, nod: 4, raise: -4 },
        { at: 2.3, ahead: 0.012, up: -0.035, lean: 9, turn: -12, tilt: -7, nod: 6 },
        { at: 2.7, up: -0.01, lean: 3, turn: -3, nod: 3 },
      ],
    },
  },
  bends: [{ bones: /^mantle[A-D]\d?$/, most: 12, falls: 2.6 }], // (it hangs from the shoulders behind it, and is no scarf to be blown through the breast)
  adds: {
    idle: [{ from: 0, to: 640, round: true, does: measure(4, 1.35) }],
    'idle@1': [{ from: 0, to: 560, round: true, does: [ // it hangs by the left wrist: its body goes to and fro under that, its legs the last of it
      { bones: HIPS, turn: [0, 4, -7], move: [0.034, 0, 0], side: 'own', beats: 2 },
      { bones: TRUNK, turn: [0, 2, 6], side: 'own', beats: 2, from: 0.02, to: 1.02 },
      { bones: HEAD, turn: [0, 0, -7], side: 'own', beats: 2, from: 0.05, to: 1.05 },
      { bones: THIGH, turn: [0, 0, -9], side: 'own', beats: 2, from: 0.08, to: 1.08 },
      { bones: /^thighL$/, turn: [7, 0, 0], side: 'own', beats: 3, from: 0.04, to: 1.04 },
      { bones: /^thighR$/, turn: [-7, 0, 0], side: 'own', beats: 3, from: 0.09, to: 1.09 },
      { bones: SHIN, turn: [6, 0, 0], side: 'own', beats: 3, from: 0.14, to: 1.14 },
    ] }],
    walk: [{ from: 0, to: 84, round: true, does: [ // the arms go round with the step, the one up as the other sinks, and the breast after them
      { bones: ARM_L, turn: [-12, 0, 13], side: 'own', beats: 1 },
      { bones: FORE_L, turn: [-14, 0, 0], side: 'own', beats: 1, from: 0.07, to: 1.07 },
      { bones: HAND_L, turn: [-12, 0, 0], side: 'own', beats: 1, from: 0.16, to: 1.16 },
      { bones: ARM_R, turn: [-8, 0, 15], side: 'own', beats: 1, from: 0.05, to: 1.05 },
      { bones: FORE_R, turn: [14, 0, 0], side: 'own', beats: 1, from: 0.12, to: 1.12 },
      { bones: HAND_R, turn: [12, 0, 0], side: 'own', beats: 1, from: 0.2, to: 1.2 },
      ...measure(1, 0.6),
    ] }],
    'walk@1': [{ from: 0, to: 120, round: true, does: [ // and is drawn along by the wrist, all of it a little behind that and its legs the most, rolling as it comes
      { bones: HIPS, turn: [0, 5, -5], move: [0.018, 0.008, 0], side: 'own', beats: 1 },
      { bones: TRUNK, turn: [0, 3, 6], side: 'own', beats: 1, from: 0.06, to: 1.06 },
      { bones: HEAD, turn: [0, 0, -6], side: 'own', beats: 1, from: 0.14, to: 1.14 },
      { bones: THIGH, turn: [7, 0, -7], side: 'own', beats: 1, from: 0.12, to: 1.12 },
      { bones: SHIN, turn: [9, 0, 0], side: 'own', beats: 1, from: 0.2, to: 1.2 },
      { bones: ARM_R, turn: [-10, 0, -12], side: 'own', beats: 1, from: 0.1, to: 1.1 },
      { bones: FORE_R, turn: [-12, 0, 0], side: 'own', beats: 1, from: 0.2, to: 1.2 },
    ] }],
    'run@1': [{ from: 0, to: 96, round: true, does: [
      { bones: HIPS, turn: [0, 6, -4], move: [0.016, 0.01, 0], side: 'own', beats: 1 },
      { bones: TRUNK, turn: [0, 0, 7], side: 'own', beats: 1, from: 0.07, to: 1.07 },
      { bones: HEAD, turn: [0, 0, -6], side: 'own', beats: 1, from: 0.15, to: 1.15 },
      { bones: /^thighL$/, turn: [11, 0, 0], side: 'own', beats: 1, from: 0.08, to: 1.08 },
      { bones: /^thighR$/, turn: [-11, 0, 0], side: 'own', beats: 1, from: 0.14, to: 1.14 },
      { bones: SHIN, turn: [9, 0, 0], side: 'own', beats: 1, from: 0.24, to: 1.24 },
    ] }],
    speak: [{ from: 0, to: 96, round: true, does: [ // "high and wild" are their voices: each word is given with the breast and the right arm, and not one of them is said to you
      { bones: ARM_R, turn: [-9, 0, -14], side: 'own', beats: 1 },
      { bones: FORE_R, turn: [-16, 0, -8], side: 'own', beats: 1, from: 0.06, to: 1.06 },
      { bones: HAND_R, turn: [-18, 0, 0], side: 'own', beats: 1, from: 0.14, to: 1.14 },
      { bones: TRUNK, turn: [-2, 0, 4], side: 'own', beats: 1 },
      { bones: HEAD, turn: [-2, 4, 4], side: 'own', beats: 1, from: 0.05, to: 1.05 },
    ] }],
    arrive: [
      { from: 20, to: 150, does: [ // bent over backward and aside under its own arms, as the old dancers are on the vases
        { bones: TRUNK, turn: [-5, 0, 9], side: 'own', hold: 0.35 },
        { bones: HEAD, turn: [-6, 0, 7], side: 'own', from: 0.08, hold: 0.35 },
        goes(0.02, 0, 0, { side: 'own', hold: 0.35 }),
      ] },
      { from: 130, to: 270, does: [
        { bones: TRUNK, turn: [2, 0, -5], side: 'own', hold: 0.35 },
        { bones: HEAD, turn: [0, 0, 4], side: 'own', from: 0.08, hold: 0.35 },
        goes(-0.022, 0, 0, { side: 'own', hold: 0.35 }),
      ] },
      { from: 255, to: 372, does: [
        { bones: TRUNK, turn: [-2, 5, 9], side: 'own', hold: 0.3 },
        { bones: HEAD, turn: [0, 0, 9], side: 'own', from: 0.1, hold: 0.3 },
        goes(0.02, 0, 0, { side: 'own', hold: 0.3 }),
      ] },
    ],
    phase: [
      { // "the gods of earth are grown stern": it has heard something else than its measure, and holds on to the earth by all it has
        from: 12, to: 62,
        does: [
          { bones: TRUNK, turn: [-6, 0, 5], side: 'own', hold: 0.4 },
          { bones: HEAD, turn: [-9, 7, 0], side: 'own', from: 0.05, to: 0.7, hold: 0.4 },
          { bones: FORE, turn: [5, 0, 0], side: 'pair', beats: 5, from: 0.35 },
          { bones: TRUNK, turn: [0, 4, 0], side: 'own', beats: 4, from: 0.45 },
          goes(0.016, -0.02, 0, { side: 'own', from: 0.3, hold: 0.4 }),
        ],
      },
      { // and is torn off it: the legs are left behind, and kick after the ground, and there is none
        from: 64, to: 164,
        does: [
          { bones: /^thighL$/, turn: [24, 0, 0], side: 'own', beats: 2, to: 0.9 },
          { bones: /^thighR$/, turn: [-24, 0, 0], side: 'own', beats: 2, from: 0.05, to: 0.95 },
          { bones: SHIN, turn: [20, 0, 0], side: 'own', from: 0.06, to: 0.9, hold: 0.3 },
          { bones: TRUNK, turn: [-4, 5, 9], side: 'own', beats: 1.5, hold: 0.3 },
          { bones: HIPS, turn: [0, 0, -6], side: 'own', beats: 1.5, from: 0.04, hold: 0.3 },
          { bones: HEAD, turn: [0, 0, -8], side: 'own', beats: 1.5, from: 0.06, hold: 0.3 },
        ],
      },
    ],
    stagger: [{ from: 2, to: 34, does: [ // its step is broken: both arms go out for the balance, one after the other
      { bones: TRUNK, turn: [-5, -10, 8], side: 'own', to: 0.9, hold: 0.45 },
      goes(-0.026, -0.016, -0.012, { side: 'own', to: 0.92, hold: 0.4 }),
      { bones: ARM_R, turn: [-10, 0, -46], side: 'own', to: 0.9, hold: 0.4 },
      { bones: ARM_L, turn: [-16, 0, 40], side: 'own', from: 0.1, hold: 0.35 },
      { bones: HEAD, turn: [0, 9, -7], side: 'own', from: 0.06, to: 0.96, hold: 0.4 },
    ] }],
    'stagger@1': [{ from: 2, to: 34, does: [ // what it hangs by gives a little, and it comes round on it
      { bones: HIPS, turn: [0, 16, -7], side: 'own', to: 0.95, hold: 0.35 },
      { bones: TRUNK, turn: [6, 0, 8], side: 'own', to: 0.9, hold: 0.4 },
      { bones: THIGH, turn: [-20, 0, 0], side: 'own', from: 0.05, hold: 0.35 },
      { bones: ARM_R, turn: [-34, 0, -14], side: 'own', from: 0.04, hold: 0.4 },
      { bones: HEAD, turn: [0, -14, 0], side: 'own', from: 0.05, to: 0.95, hold: 0.4 },
    ] }],
    death: [
      { from: 1, to: 26, does: [ // it goes together about the blow, and for once its two hands are at the one place
        { bones: TRUNK, turn: [7, -6, 0], side: 'own', hold: 0.3 },
        { bones: ARM, turn: [-8, -10, 0], side: 'pair', hold: 0.3 },
      ] },
      { from: 20, to: 150, does: [ // it is taken up by the breast, and all the rest of it hangs down from that: the head rolls over, the arms sink, the one foot after the other (the stone finds it so)
        { bones: TRUNK, turn: [-5, 0, 7], side: 'own', to: 0.95, hold: 0.6 },
        { bones: HEAD, turn: [-5, 0, 13], side: 'own', from: 0.05, hold: 0.5 },
        { bones: ARM_R, turn: [12, 0, -10], side: 'own', from: 0.04, hold: 0.5 },
        { bones: ARM_L, turn: [10, 0, 16], side: 'own', from: 0.1, hold: 0.45 },
        { bones: FORE, turn: [14, 0, 0], side: 'own', from: 0.1, hold: 0.45 },
        { bones: /^thighL$/, turn: [12, 0, 0], side: 'own', from: 0.02, hold: 0.55 },
        { bones: /^thighR$/, turn: [5, 0, 4], side: 'own', from: 0.1, hold: 0.45 },
        { bones: SHIN, turn: [11, 0, 0], side: 'own', from: 0.08, hold: 0.5 },
      ] },
    ],
    // Every figure of it has its close, as in the old dances: it comes up out of the last step over the hip, an arm opens, and its head comes round to you the last.
    greatones_stamp: [{ from: 76, to: 116, does: [
      { bones: SPINE, turn: [0, 0, 6], side: 'own', hold: 0.3 },
      { bones: CHEST, turn: [-4, 6, -12], side: 'own', from: 0.05, hold: 0.3 },
      goes(0.024, 0, 0, { side: 'own', hold: 0.3 }),
      { bones: ARM_R, turn: [-14, 0, -30], side: 'own', from: 0.06, hold: 0.3 },
      { bones: HAND_R, turn: [-22, 0, 0], side: 'own', from: 0.16, hold: 0.25 },
      { bones: HEAD, turn: [0, 0, 11], side: 'own', from: 0.12, hold: 0.3 },
    ] }],
    greatones_reap: [{ from: 58, to: 110, does: [
      { bones: TRUNK, turn: [0, 0, -4], side: 'own', to: 0.55, hold: 0.35 },
      { bones: TRUNK, turn: [-4, -5, 8], side: 'own', from: 0.48, hold: 0.3 },
      goes(-0.022, 0, 0, { side: 'own', from: 0.48, hold: 0.3 }),
      { bones: ARM_L, turn: [-16, 0, 30], side: 'own', from: 0.5, hold: 0.3 },
      { bones: HAND_L, turn: [-22, 0, 0], side: 'own', from: 0.6, hold: 0.25 },
      { bones: HEAD, turn: [0, 0, -12], side: 'own', from: 0.56, hold: 0.3 },
    ] }],
    greatones_cloud: [{ from: 2, to: 38, does: [ // the vapours are gathered up from the one side and the other, with all of its back
      { bones: TRUNK, turn: [7, 0, 9], side: 'own', beats: 1 },
      { bones: TRUNK, turn: [5, 0, 0], side: 'own', hold: 0.35 },
      goes(0.02, -0.02, 0, { side: 'own', beats: 1 }),
      { bones: HEAD, turn: [0, 0, 9], side: 'own', beats: 1, from: 0.07 },
    ] }],
    greatones_dance: [
      { from: 4, to: 74, does: [ // it lies over into each round of it
        { bones: TRUNK, turn: [0, 0, 10], side: 'own', beats: 1.5 },
        { bones: HEAD, turn: [-4, 0, -9], side: 'own', beats: 1.5, from: 0.05 },
      ] },
      { from: 93, to: 138, does: [
        { bones: SPINE, turn: [0, 0, -6], side: 'own', hold: 0.3 },
        { bones: CHEST, turn: [-4, -6, 12], side: 'own', from: 0.05, hold: 0.3 },
        goes(-0.024, 0, 0, { side: 'own', hold: 0.3 }),
        { bones: ARM_L, turn: [-14, 0, 36], side: 'own', from: 0.05, hold: 0.3 },
        { bones: HEAD, turn: [0, 0, -12], side: 'own', from: 0.1, hold: 0.3 },
      ] },
    ],
    greatones_stars: [{ from: 50, to: 99, does: [ // it hauls at them, over the one side and over the other, its feet swung up behind it by that
      { bones: TRUNK, turn: [0, 6, 9], side: 'own', beats: 1, to: 0.9 },
      { bones: HIPS, turn: [0, 0, -5], side: 'own', beats: 1, from: 0.05, to: 0.95 },
      { bones: ARM_L, turn: [14, 0, 0], side: 'own', beats: 1.5, to: 0.85 },
      { bones: ARM_R, turn: [14, 0, 0], side: 'own', beats: 1.5, from: 0.14, to: 1 },
      { bones: THIGH, turn: [22, 0, 0], side: 'own', from: 0.04, hold: 0.25 },
      { bones: SHIN, turn: [24, 0, 0], side: 'own', from: 0.1, hold: 0.25 },
    ] }],
    greatones_glance: [
      { from: 2, to: 40, does: [
        { bones: THIGH, turn: [-12, 0, 0], side: 'own', hold: 0.3 },
        { bones: SHIN, turn: [22, 0, 0], side: 'own', from: 0.08, hold: 0.3 },
      ] },
      { from: 100, to: 132, does: [
        { bones: THIGH, turn: [9, 0, 7], side: 'own', hold: 0.3 },
        { bones: HEAD, turn: [0, 0, -7], side: 'own', hold: 0.3 },
      ] },
    ],
    greatones_descent: [{ from: 86, to: 130, does: [
      { bones: TRUNK, turn: [0, 10, 9], side: 'own', to: 0.55, hold: 0.3 },
      { bones: TRUNK, turn: [-6, 0, -6], side: 'own', from: 0.45, hold: 0.3 },
      { bones: ARM_L, turn: [-20, 0, 24], side: 'own', from: 0.2, hold: 0.35 },
      { bones: HAND_L, turn: [-22, 0, 0], side: 'own', from: 0.34, hold: 0.3 },
      { bones: HEAD, turn: [-4, 0, 11], side: 'own', from: 0.4, hold: 0.3 },
    ] }],
  },
  hurt: {
    give: 1.3, pain: 0.6, guard: 0, looks: 0.35, slow: 0.95, clip: 0.35, knock: { far: 0.03, hz: 0.9, damp: 0.5, tilt: 3 },
    own: [
      { not: /^(leg|thigh[LR]|shin[LR]|foot[LR])$/, over: 0.34, does: [{ bones: TRUNK, turn: [-7, 0, 0], along: true, hold: 0.25 }, { bones: HEAD, turn: [8, 0, 0], along: true, hold: 0.25 }] }, // (and first it is jolted, as anyone is)
      { // the neck goes over like a reed and its head is brought round by its breast, and set up again upon it: the face has not changed
        at: /^head$/, not: /^(crown|halo|hair)$/, over: 1.19,
        does: [
          { bones: HEAD, turn: [-5, -6, 12], to: 0.62, hold: 0.5, late: 0.02 },
          { bones: HEAD, turn: [13, 4, -4], from: 0.5, to: 1, hold: 0.25 },
          { bones: TRUNK, turn: [-4, 0, 8], from: 0.02, to: 0.75, hold: 0.5 },
          goes(0.024, 0, 0, { to: 0.75, hold: 0.5 }),
          { bones: ARM, turn: [-6, 0, 26], from: 0.04, to: 0.85, hold: 0.45 },
          { bones: ARM, turn: [-4, 0, 12], side: 'far', from: 0.08, to: 0.9, hold: 0.4 },
          shaped({ lids: 1, mirth: -1 }, { to: 0.85, hold: 0.6 }),
        ],
      },
      { // the crown sits awry on it. That is not to be borne: it stands at its full height, and a hand goes up and out as if to forbid it
        at: /^crown$/, over: 1.19,
        does: [
          { bones: /^crown$/, turn: [-6, 0, 20], to: 0.8, hold: 0.6 },
          { bones: /^halo$/, turn: [0, 0, 14], beats: 2, to: 0.7 },
          { bones: HEAD, turn: [-7, 8, -3], from: 0.03, to: 0.95, hold: 0.55 },
          { bones: TRUNK, turn: [-4, 6, 0], from: 0.02, to: 0.95, hold: 0.55 },
          goes(0, 0.012, -0.012, { hold: 0.5 }),
          { bones: ARM, turn: [-62, 0, 16], from: 0.06, hold: 0.5 },
          { bones: FORE, turn: [-22, 0, 0], from: 0.1, hold: 0.45 },
          { bones: HAND, turn: [-38, 0, 0], from: 0.1, hold: 0.5 },
          shaped({ stern: 1, mirth: -1 }, { hold: 0.6 }),
        ],
      },
      { // its breast is hollowed out about the blow from whichever side that came, its arms flung out after it, and unrolls again joint by joint, its head last of all
        at: /^(body|trunk)$/, over: 1.19,
        does: [
          { bones: SPINE, turn: [13, 0, 0], along: true, to: 0.72, hold: 0.6 },
          { bones: CHEST, turn: [13, 0, 0], along: true, to: 0.8, hold: 0.55 },
          { bones: NECK, turn: [4, 0, 0], along: true, from: 0.03, to: 0.9, hold: 0.55 },
          { bones: SKULL, turn: [-5, 0, 0], along: true, from: 0.05, to: 1, hold: 0.55 },
          { bones: ARM, turn: [-46, 0, 0], along: true, side: 'own', to: 0.85, hold: 0.45 },
          { bones: ARM, turn: [0, 0, 36], side: 'pair', to: 0.9, hold: 0.45 },
          { bones: HAND, turn: [30, 0, 0], side: 'pair', from: 0.03, to: 0.7, hold: 0.4 },
          goes(0, -0.03, -0.03, { along: true, to: 0.8, hold: 0.5 }),
          shaped({ round: 0.7, lids: 0.6, mirth: -1 }, { to: 0.7, hold: 0.5 }),
        ],
      },
      { // it is swung half round by that shoulder, and lets it: the arm goes wide behind it and the other comes round before its breast
        at: /^arm[LR]$/, over: 1.19,
        does: [
          { bones: TRUNK, turn: [0, 12, 3], to: 0.86, hold: 0.5 },
          { bones: HIPS, turn: [0, 9, 0], to: 0.84, hold: 0.45 },
          { bones: HEAD, turn: [0, -13, 5], from: 0.03, to: 0.9, hold: 0.5 },
          { bones: ARM, turn: [38, 0, 34], from: 0.02, to: 0.92, hold: 0.45 },
          { bones: FORE, turn: [14, 0, 0], from: 0.05, to: 0.94, hold: 0.45 },
          { bones: ARM, turn: [-30, 0, 0], side: 'far', from: 0.04, to: 0.96, hold: 0.45 },
          { bones: FORE, turn: [-16, -30, 0], side: 'far', from: 0.08, to: 0.98, hold: 0.4 },
        ],
      },
      { // it is gathered in to its breast, as a wing is, and all that side of it bends over it; the other arm is left behind it, for its balance
        at: /^fore[LR]$/, over: 1.12,
        does: [
          { bones: ARM, turn: [-20, -34, -10], to: 0.92, hold: 0.55 },
          { bones: FORE, turn: [-20, -66, 0], from: 0.02, to: 0.9, hold: 0.55 },
          { bones: HAND, turn: [34, 0, 0], from: 0.05, to: 0.9, hold: 0.5 },
          { bones: TRUNK, turn: [4, 5, -7], from: 0.02, to: 0.94, hold: 0.5 },
          { bones: HEAD, turn: [-4, 8, 2], from: 0.06, hold: 0.5 },
          goes(-0.022, -0.012, 0, { to: 0.94, hold: 0.45 }),
          { bones: ARM, turn: [22, 0, -24], side: 'far', from: 0.05, to: 0.96, hold: 0.45 },
          { bones: FORE, turn: [42, 0, 0], side: 'far', from: 0.08, to: 0.97, hold: 0.45 },
        ],
      },
      { // the hand flies up over its head and hangs there from the wrist: and its look goes up after it, as it does when it dances
        at: /^hand[LR]$/, over: 1.19,
        does: [
          { bones: ARM, turn: [-16, 0, 72], to: 0.92, hold: 0.45 },
          { bones: FORE, turn: [0, 0, -30], from: 0.03, to: 0.94, hold: 0.45 },
          { bones: HAND, turn: [0, 0, -42], from: 0.02, to: 0.85, hold: 0.45 },
          { bones: HEAD, turn: [-12, 11, -4], from: 0.06, to: 0.95, hold: 0.5 },
          { bones: TRUNK, turn: [-3, 0, 7], to: 0.9, hold: 0.45 },
          goes(0.024, 0.006, 0, { to: 0.9, hold: 0.45 }),
        ],
      },
      { // the knee goes from under it, and what comes of that is a curtsey, down and up again, to no one here
        at: /^thigh[LR]$/, over: 1.33,
        does: [
          goes(0.012, -0.058, -0.016, { to: 0.94, hold: 0.45 }),
          { bones: TRUNK, turn: [3, 0, -5], from: 0.02, to: 0.94, hold: 0.45 },
          { bones: HEAD, turn: [5, 0, -7], from: 0.06, hold: 0.45 },
          { bones: ARM, turn: [12, 0, 30], side: 'pair', from: 0.03, to: 0.95, hold: 0.45 },
          { bones: HAND, turn: [-26, 0, 0], side: 'pair', from: 0.08, hold: 0.4 },
          shaped({ lids: 0.9, mirth: -1 }, { hold: 0.5 }),
        ],
      },
      { // the leg it stands on is struck away, and it all but topples: over it goes, both arms out, the one up and the other down, back as far again, and the measure takes it up
        at: /^shin[LR]$/, over: 1.4,
        does: [
          goes(-0.05, -0.02, 0, { to: 0.6, hold: 0.45 }),
          goes(0.028, -0.008, 0, { from: 0.5, to: 1, hold: 0.25 }),
          { bones: TRUNK, turn: [3, 0, 13], to: 0.58, hold: 0.45 },
          { bones: TRUNK, turn: [0, 0, -7], from: 0.48, to: 0.98, hold: 0.25 },
          { bones: HEAD, turn: [0, 0, -12], from: 0.03, to: 0.7, hold: 0.45 },
          { bones: ARM, turn: [0, 0, 44], from: 0.02, to: 0.74, hold: 0.45 },
          { bones: FORE, turn: [0, 0, -30], from: 0.04, to: 0.78, hold: 0.45 },
          { bones: ARM, turn: [-8, 0, -24], side: 'far', from: 0.02, to: 0.6, hold: 0.4 },
          { bones: ARM, turn: [-8, 0, -58], side: 'far', from: 0.48, to: 1, hold: 0.25 },
        ],
      },
      { // it is up on the toes of the other foot at once, drawn tall and narrow, the one arm laid across its middle and the other folded up at its head, as from a cold sea: and is a while in coming down
        at: /^foot[LR]$/, over: 1.19,
        does: [
          goes(-0.016, 0.02, 0, { to: 0.94, hold: 0.55 }),
          { bones: TRUNK, turn: [-4, -9, 4], to: 0.94, hold: 0.5 },
          { bones: COLLAR, turn: [0, 0, 12], side: 'pair', to: 0.8, hold: 0.5 },
          { bones: ARM, turn: [-30, 0, -6], side: 'pair', from: 0.03, to: 0.95, hold: 0.5 },
          { bones: FORE, turn: [12, -58, 0], side: 'pair', from: 0.06, to: 0.97, hold: 0.45 },
          { bones: HEAD, turn: [7, 13, 0], from: 0.05, to: 0.92, hold: 0.5 },
          shaped({ round: 0.5, mirth: -1 }, { to: 0.7, hold: 0.5 }),
        ],
      },
    ],
  },
  habits: [
    { // an arm floats up and out with what it hears, and its head goes over after the hand
      every: [3, 6], over: 3, until: 1,
      does: [
        { bones: ARM, turn: [-16, 0, 34] },
        { bones: FORE, turn: [-24, 0, 0], from: 0.05 },
        { bones: HAND, turn: [-18, 0, 0], from: 0.12 },
        { bones: TRUNK, turn: [0, 5, -6] },
        { bones: HEAD, turn: [-4, 9, 6], from: 0.06 },
        goes(-0.014, 0, 0),
      ],
    },
    { // its long neck is laid over, this side and then that, slowly, as one listens to what is played a long way off, and its eyes close to hear it
      every: [6, 12], over: 3.4, until: 1,
      does: [
        { bones: HEAD, turn: [2, 0, 11], beats: 1, late: 0.04, to: 0.95 },
        { bones: TRUNK, turn: [0, 0, -4], beats: 1 },
        shaped({ lids: 1 }, { from: 0.12, to: 0.9, hold: 0.5 }),
      ],
    },
    { // it goes up on its toes as if it would begin, and remembers, and comes down
      every: [8, 15], over: 2.8, until: 1,
      does: [
        goes(0, -0.02, 0, { to: 0.34, hold: 0.2 }),
        goes(0, 0.02, 0.01, { from: 0.28, to: 0.95, hold: 0.45 }),
        { bones: TRUNK, turn: [-6, 0, 0], from: 0.26, hold: 0.45 },
        { bones: HEAD, turn: [-8, 0, 0], from: 0.3, hold: 0.45 },
        { bones: ARM, turn: [-10, 0, 26], side: 'pair', from: 0.3, hold: 0.4 },
        { bones: HEAD, turn: [9, 0, 3], from: 0.72, to: 1, hold: 0.2 },
      ],
    },
    { // it is plucked at from above, by the wrist, and looks up who it is that has it; and its face comes down on you again
      every: [5, 10], over: 2.2, from: 1,
      does: [
        goes(0.012, 0.035, 0, { side: 'own', to: 0.8, hold: 0.25 }),
        { bones: ARM_L, turn: [0, 0, 24], side: 'own', to: 0.8, hold: 0.25 },
        { bones: TRUNK, turn: [-4, 0, 7], side: 'own', from: 0.03, to: 0.85, hold: 0.3 },
        { bones: HEAD, turn: [-16, 12, 0], side: 'own', from: 0.08, to: 0.74, hold: 0.4 },
        { bones: HEAD, turn: [7, 0, -5], side: 'own', from: 0.68, to: 1, hold: 0.3 },
        { bones: THIGH, turn: [13, 0, 0], side: 'own', from: 0.06, to: 0.9, hold: 0.2 },
      ],
    },
    { // the hand that is free goes after something to hold by, and there is nothing
      every: [6, 12], over: 2.4, from: 1,
      does: [
        { bones: ARM_R, turn: [-34, 0, -6], side: 'own', hold: 0.35 },
        { bones: FORE_R, turn: [-12, 0, 0], side: 'own', beats: 1.5, from: 0.15 },
        { bones: HAND_R, turn: [22, 0, 0], side: 'own', beats: 1.5, from: 0.22 },
        { bones: TRUNK, turn: [6, 9, 0], side: 'own', from: 0.04, hold: 0.35 },
        { bones: /^(in|mi|ri|pi)[12]R$/, turn: [0, 0, 20], side: 'own', from: 0.4, hold: 0.3 },
      ],
    },
  ],
  later: [{
    from: 1, floats: true, // from then on its feet hang clear of the ground
    shift: null,
    breath: { every: 3.4, chest: 3.4, shoulders: 3, belly: 1, winded: 0.5 },
    hurt: { // it has nothing to stand by: a blow swings all of it under the wrist it hangs by, and it is long in hanging still
      pain: 0.5, guard: 0, looks: 0.3, slow: 1, clip: 0.3, knock: { far: 0.055, hz: 0.8, damp: 0.3, tilt: 7, drop: 0.01 },
      own: [
        { over: 0.34, does: [{ bones: HIPS, turn: [-9, 0, 0], along: true, hold: 0.25 }, { bones: HEAD, turn: [9, 0, 0], along: true, hold: 0.25 }] },
        { // its head is thrown back to what has hold of it, and comes down sterner than it was
          at: /^(head|crown)$/, over: 1.26,
          does: [
            { bones: HEAD, turn: [-14, 0, 9], to: 0.55, hold: 0.5 },
            { bones: HEAD, turn: [9, 0, -3], from: 0.48, to: 1, hold: 0.35 },
            { bones: TRUNK, turn: [-6, 0, 5], to: 0.6, hold: 0.45 },
            { bones: THIGH, turn: [-16, 0, 0], side: 'own', from: 0.03, to: 0.7, hold: 0.35 },
            { bones: /^crown$/, turn: [-4, 0, 14], beats: 2, to: 0.9 },
            { bones: ARM, turn: [-8, 0, 26], from: 0.04, to: 0.8, hold: 0.4 },
            shaped({ stern: 1, lids: 0.7 }, { hold: 0.5 }),
          ],
        },
        { // it is doubled over the blade as a cloth is over a line, hands and feet together beyond it, and falls straight again
          at: /^(body|trunk)$/, over: 1.33,
          does: [
            { bones: TRUNK, turn: [13, 0, 0], along: true, to: 0.8, hold: 0.45 },
            { bones: HEAD, turn: [12, 0, 0], along: true, from: 0.04, to: 0.9, hold: 0.45 },
            { bones: THIGH, turn: [-34, 0, 0], along: true, side: 'own', from: 0.02, to: 0.86, hold: 0.4 },
            { bones: SHIN, turn: [12, 0, 0], along: true, side: 'own', from: 0.06, to: 0.9, hold: 0.4 },
            { bones: ARM, turn: [-44, 0, 0], along: true, side: 'own', from: 0.02, to: 0.88, hold: 0.4 },
            shaped({ round: 0.9 }, { to: 0.6, hold: 0.5 }),
          ],
        },
        { // it is set turning about the wrist it hangs by, and is wound back again
          at: /^arm[LR]$/, over: 1.54,
          does: [
            { bones: HIPS, turn: [0, 28, 5], to: 0.9, hold: 0.35 },
            { bones: TRUNK, turn: [0, 8, 3], to: 0.85, hold: 0.4 },
            { bones: HEAD, turn: [0, -18, 0], from: 0.03, to: 0.85, hold: 0.45 },
            { bones: ARM, turn: [30, 0, 22], from: 0.02, to: 0.9, hold: 0.4 },
            { bones: THIGH, turn: [9, 0, 7], side: 'own', from: 0.1, hold: 0.3 },
          ],
        },
        { // for a moment the sky has lost its hold: it drops, and is caught up again by that arm
          at: /^fore[LR]$/, over: 1.26,
          does: [
            goes(-0.02, -0.05, 0, { to: 0.5, hold: 0.45 }),
            goes(0.01, 0.03, 0, { from: 0.42, to: 1, hold: 0.25 }),
            { bones: ARM, turn: [22, 0, -24], to: 0.5, hold: 0.45 },
            { bones: ARM, turn: [-14, 0, 40], from: 0.42, to: 1, hold: 0.3 },
            { bones: FORE, turn: [34, 0, 0], to: 0.5, hold: 0.45 },
            { bones: TRUNK, turn: [6, 0, -10], to: 0.6, hold: 0.45 },
            { bones: HEAD, turn: [-10, 9, 0], from: 0.3, to: 0.95, hold: 0.4 },
            { bones: THIGH, turn: [-16, 0, 0], side: 'own', from: 0.02, to: 0.56, hold: 0.4 },
          ],
        },
        { // its legs are swept from under it, the struck one first, and all of it hangs aslant, and swings down through the middle
          at: /^shin[LR]$/, over: 1.54,
          does: [
            { bones: HIPS, turn: [0, 0, -13], move: [-0.03, 0.01, 0], to: 0.62, hold: 0.45 },
            { bones: HIPS, turn: [0, 0, 6], move: [0.02, 0, 0], from: 0.5, to: 1, hold: 0.2 },
            { bones: THIGH, turn: [22, 0, -12], to: 0.66, hold: 0.45 },
            { bones: THIGH, turn: [8, 0, -12], side: 'far', from: 0.05, to: 0.72, hold: 0.4 },
            { bones: TRUNK, turn: [0, 0, 11], from: 0.02, to: 0.65, hold: 0.45 },
            { bones: HEAD, turn: [6, 5, 4], from: 0.04, to: 0.7, hold: 0.45 },
            { bones: ARM, turn: [-10, 0, -34], side: 'far', from: 0.03, to: 0.75, hold: 0.45 },
          ],
        },
        { // it is drawn out long by that hand, to the toes, as if it were to be had up there and then; and slides down again into its own length
          at: /^hand[LR]$/, over: 1.3,
          does: [
            goes(0.02, 0.075, 0, { to: 0.86, hold: 0.5 }),
            { bones: ARM, turn: [-6, 0, 30], to: 0.9, hold: 0.5 },
            { bones: FORE, turn: [16, 0, 0], from: 0.02, to: 0.9, hold: 0.5 },
            { bones: TRUNK, turn: [-5, 0, -11], to: 0.9, hold: 0.45 },
            { bones: HEAD, turn: [-13, 12, 0], from: 0.03, to: 0.8, hold: 0.5 },
            { bones: THIGH, turn: [13, 0, 0], side: 'own', from: 0.05, hold: 0.4 },
            { bones: ARM, turn: [8, 0, 14], side: 'far', from: 0.04, hold: 0.45 },
          ],
        },
        { // its knees come up under it, the struck one higher, and it hangs there in a heap till they will go down
          at: /^thigh[LR]$/, over: 1.35,
          does: [
            { bones: THIGH, turn: [-52, 0, 6], to: 0.94, hold: 0.55 },
            { bones: SHIN, turn: [66, 0, 0], from: 0.02, to: 0.94, hold: 0.55 },
            { bones: THIGH, turn: [-20, 0, 0], side: 'far', from: 0.06, hold: 0.45 },
            { bones: SHIN, turn: [34, 0, 0], side: 'far', from: 0.08, hold: 0.45 },
            { bones: HIPS, turn: [-10, 0, -8], move: [0, 0.03, -0.02], to: 0.9, hold: 0.55 },
            { bones: TRUNK, turn: [17, 0, -6], from: 0.02, to: 0.94, hold: 0.45 },
            { bones: ARM, turn: [-24, 0, 0], from: 0.04, hold: 0.45 },
          ],
        },
        { // it is whirled by it, as by the end of a rope, its skirts after it and its arms out, and unwinds
          at: /^foot[LR]$/, over: 1.5,
          does: [
            { bones: HIPS, turn: [0, -34, -6], to: 0.9, hold: 0.35 },
            { bones: TRUNK, turn: [-3, -7, 4], to: 0.85, hold: 0.4 },
            { bones: HEAD, turn: [5, 24, 0], from: 0.02, to: 0.85, hold: 0.45 },
            { bones: THIGH, turn: [26, 0, 0], to: 0.86, hold: 0.45 },
            { bones: SHIN, turn: [30, 0, 0], from: 0.04, to: 0.9, hold: 0.45 },
            { bones: ARM, turn: [0, 0, 36], side: 'pair', from: 0.04, to: 0.95, hold: 0.4 },
          ],
        },
      ],
    },
  }],
};
