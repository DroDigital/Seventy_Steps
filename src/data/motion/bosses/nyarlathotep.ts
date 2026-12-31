/**
 * "A tall, slim figure with the young face of an antique Pharaoh", "around whose eyes there lurked the languid sparkle of capricious humour". He
 * stands, and nothing of him stirs but the hand with his instrument in it and his regard; he walks as at the head of a procession; and what he does
 * he shows you, with a lecturer's hands. He never braces himself, never strains and is never in a hurry. A blade is a remark of yours: he looks
 * where it went in, and then at you, and answers it with a courtesy.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { FINGERS, MAN } from '../motionKinds';
import { ARM, COLLAR, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const [ARM_L, FORE_L, HAND_L] = [/^armL$/, /^foreL$/, /^handL$/];
const [ARM_R, FORE_R, HAND_R] = [/^armR$/, /^foreR$/, /^handR$/];
const FINGERS_L = /^(in|mi|ri|pi)[12]L$/;
const WORKS = /^works$/; // the rings and bulbs of what he holds

/** The empty hand is opened to you, palm up: pray go on. `from`, `to`: of the whole gesture. */
const PRAY = (from: number, to: number, hold = 0.4): readonly MotionStroke[] => [
  { bones: ARM_L, turn: [-16, 0, 6], side: 'own', from, to: to - 0.08, hold },
  { bones: FORE_L, turn: [-22, 14, -30], side: 'own', from: from + 0.03, to: to - 0.04, hold },
  { bones: HAND_L, turn: [-8, 10, -55], side: 'own', from: from + 0.07, to, hold },
];

/** His instrument is raised to his eyes, and he looks into it. */
const LOOKS_IN = (from: number, to: number, hold = 0.4): readonly MotionStroke[] => [
  { bones: ARM_R, turn: [-10, 0, 4], side: 'own', from, to: to - 0.06, hold },
  { bones: FORE_R, turn: [-20, 0, 0], side: 'own', from: from + 0.03, to: to - 0.02, hold },
  { bones: HEAD, turn: [5, -13, -3], side: 'own', from: from + 0.06, to: to - 0.04, hold },
  { bones: WORKS, turn: [0, 150, 0], side: 'own', from: from + 0.1, to, hold: 0.1 },
];

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.4, 0.2]),
  carriage: { hips: 6, chest: 4.5, list: 3.4, sway: 0.012, bob: 0.008, arms: 12, elbow: 8 },
  breath: null,
  shift: null,
  gaze: { chest: 0.08, yaw: 60, up: 36, down: 38, hz: 0.6, keep: 0.1 },
  lean: { start: 0.24, pace: 2.6, most: 6 },
  slips: 0.45, // (he stands aside for a blow, as for someone in a doorway)
  still: { share: 0, why: 'his stillness is quite complete, and no breath moves the robe: a hand and his regard are all of him that stirs' },
  casts: { // upright in all of it, his weight let onto one hip; where another strains after what he has let go, he leans back to see how it does
    much: 1,
    step: 0.4,
    poses: {
      throw: [
        { at: 0.5, ahead: -0.008, aside: -0.014, lean: 3, turn: -14, tilt: -3, cock: 5 },
        { at: 1, ahead: 0.02, aside: 0.01, lean: 4, turn: 14, tilt: 2, cock: 0 },
        { at: 2, ahead: -0.012, aside: 0.018, lean: -6, turn: 6, tilt: 5, nod: -2, cock: -11, off: 10 },
        { at: 2.6, ahead: -0.004, aside: 0.006, lean: -2, cock: -5 },
      ],
      call: [
        { at: 0.5, aside: -0.012, up: 0.004, lean: -3, turn: -6, tilt: -3, cock: 5 },
        { at: 1, aside: 0.02, up: 0.004, lean: -5, turn: 10, tilt: 5, cock: -9 },
        { at: 2, aside: 0.022, lean: -4, turn: 12, tilt: 5, nod: 3, cock: -10 },
        { at: 2.6, aside: 0.006, turn: 3, cock: -4 },
      ],
      ray: [ // the light goes round the hall out of him, and he goes round with it, as one who shows a view
        { at: 0.6, aside: -0.012, lean: 3, turn: -12, cock: 4 },
        { at: 1, aside: 0.014, lean: -4, turn: 24, tilt: 4, cock: -8 },
        { at: 2, aside: -0.014, lean: -5, turn: -22, tilt: -4, cock: 8 },
        { at: 2.5, aside: -0.004, lean: 2, turn: -6, cock: 3 },
      ],
      stare: [ // he bends down to you, a little to the one side of you and then to the other, to see you better
        { at: 0.5, lean: -3, nod: -2, cock: -4 },
        { at: 1, ahead: 0.012, aside: 0.016, lean: 8, tilt: 5, nod: 2, cock: 10 },
        { at: 1.5, ahead: 0.03, aside: -0.012, up: -0.008, lean: 14, tilt: -4, turn: 6, nod: 1, cock: -12 },
        { at: 2, ahead: 0.034, aside: -0.014, up: -0.01, lean: 16, tilt: -4, turn: 7, nod: 1, cock: -15 },
        { at: 2.5, ahead: 0, lean: -3, cock: -5 },
      ],
      pass: [ // he turns on his heel
        { at: 0.6, turn: 18, cock: 5 },
        { at: 1, turn: -30, cock: -4 },
        { at: 2, turn: -14, lean: -3, cock: -8 },
        { at: 2.6, turn: -3, cock: -3 },
      ],
    },
    blows: {
      nyar_pharaoh: [ // drawn up as a dead king stands in his case; and his brow is bent on you
        { at: 0.6, ahead: -0.01, up: 0.008, lean: -6, nod: -5 },
        { at: 0.9, ahead: -0.012, up: 0.01, lean: -8, nod: -6 },
        { at: 1, ahead: -0.004, lean: 6, nod: 5 },
        { at: 1.6, ahead: -0.022, up: -0.014, lean: 17, nod: 10 },
        { at: 2, ahead: -0.022, up: -0.014, lean: 17, nod: 10 },
        { at: 2.6, lean: 3, nod: -3, cock: 6 },
      ],
      nyar_dream: [ // he hands them down with a bow, as one hands somebody down from a carriage
        { at: 0.6, up: 0.005, lean: -5, turn: -12, tilt: -3 },
        { at: 1, ahead: -0.014, lean: 9, turn: 10, tilt: 5 },
        { at: 2, ahead: -0.026, up: -0.02, lean: 18, turn: 16, tilt: 7, nod: 3, cock: -7 },
        { at: 2.6, lean: 3, turn: 3, cock: -7 },
      ],
    },
  },
  adds: {
    idle: [
      { from: 40, to: 215, does: LOOKS_IN(0, 1) },
      { from: 250, to: 405, does: [...PRAY(0, 1), { bones: HEAD, turn: [6, 0, 9], side: 'own', from: 0.1, to: 0.96, hold: 0.4 }] },
    ],
    speak: [
      { from: 6, to: 84, does: [...PRAY(0, 1), { bones: HEAD, turn: [5, 0, 7], side: 'own', from: 0.1, hold: 0.35 }, { bones: TRUNK, turn: [1, 5, 0], side: 'own', hold: 0.4 }] },
      { from: 80, to: 164, does: [...LOOKS_IN(0, 1), { bones: TRUNK, turn: [0, -4, 0], side: 'own', hold: 0.4 }] },
    ],
  },
  hurt: {
    give: 1.3, back: 0.7, damp: 1.3, pain: 0.12, guard: 0, looks: 0.9, dwells: 0.6, slow: 1.35, clip: 0.3, knock: { far: 0.036, hz: 0.8, damp: 1, tilt: 2.5 },
    own: [
      { // his face is turned from you as on a coin, and he leaves you the look of it; and it comes back with the chin up
        at: /^head$/, not: /^crown$/, over: 1.7,
        does: [
          { bones: HEAD, turn: [-3, -24, 4], to: 0.74, hold: 0.55 },
          { bones: HEAD, turn: [-9, 4, 0], from: 0.55, to: 1, hold: 0.3 },
          { bones: TRUNK, turn: [-2, -7, 3], to: 0.8, hold: 0.5 },
        ],
      },
      { // the pshent is knocked askew, and he puts up a hand and sets it straight
        at: /^crown$/, over: 2,
        does: [
          { bones: /^pshent$/, turn: [-5, 0, 17], to: 0.72, hold: 0.7 },
          { bones: HEAD, turn: [2, 0, 6], to: 0.7, hold: 0.5 },
          { bones: ARM_L, turn: [-70, 0, 20], side: 'own', from: 0.2, to: 0.96, hold: 0.36 },
          { bones: FORE_L, turn: [-85, -20, 0], side: 'own', from: 0.22, to: 0.98, hold: 0.36 },
        ],
      },
      { // he goes back before it, and makes a bow of it, his hand to his breast
        at: /^robe$/, over: 1.9,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.012, -0.045], along: true, hold: 0.5 },
          { bones: TRUNK, turn: [11, 0, 0], along: true, from: 0.04, hold: 0.45 },
          { bones: HEAD, turn: [8, 0, 0], along: true, from: 0.1, to: 0.8, hold: 0.4 },
          { bones: ARM_L, turn: [-22, 0, -8], side: 'own', from: 0.06, to: 0.96, hold: 0.45 },
          { bones: FORE_L, turn: [-40, -60, 0], side: 'own', from: 0.08, to: 0.98, hold: 0.45 },
        ],
      },
      { // the linen is struck: he puts it aside from you with two fingers, and turns his hip out of the way
        at: /^skirt$/, over: 1.8,
        does: [
          { bones: HIPS, turn: [0, -16, 0], side: 'own', move: [-0.03, 0, -0.02], hold: 0.5 },
          { bones: TRUNK, turn: [7, 8, -4], side: 'own', from: 0.04, hold: 0.45 },
          { bones: ARM_L, turn: [0, 0, 22], side: 'own', from: 0.05, hold: 0.5 },
          { bones: FORE_L, turn: [34, 0, 10], side: 'own', from: 0.08, hold: 0.5 },
        ],
      },
      { // the light behind it: he draws the curtain to
        at: /^screen$/, over: 1.8,
        does: [
          { bones: HIPS, turn: [0, 20, 0], side: 'own', move: [0, 0, -0.04], hold: 0.5 },
          { bones: TRUNK, turn: [8, 12, 0], side: 'own', from: 0.03, hold: 0.45 },
          { bones: ARM_L, turn: [-10, 0, -14], side: 'own', from: 0.06, hold: 0.5 },
          { bones: FORE_L, turn: [24, -50, 0], side: 'own', from: 0.08, hold: 0.5 },
        ],
      },
      { // it takes that shoulder with it, and he lets it take him, half about, as a partner in a dance would
        at: /^sleeves$/, over: 1.7,
        does: [
          { bones: HIPS, turn: [0, 14, 0], hold: 0.35, to: 0.94 },
          { bones: TRUNK, turn: [0, 20, -4], along: true, from: 0.02, to: 0.96, hold: 0.35 },
          { bones: COLLAR, turn: [0, 10, -8], to: 0.9, hold: 0.4 },
          { bones: ARM, turn: [24, 0, 16], from: 0.03, to: 0.95, hold: 0.35 },
          { bones: HEAD, turn: [0, -14, 5], from: 0.05, hold: 0.4 },
        ],
      },
      { // the arm is turned over and held out for you to see where
        at: /^armL$/, over: 1.9,
        does: [
          { bones: ARM_L, turn: [-34, 0, 20], side: 'own', from: 0.08, hold: 0.45 },
          { bones: FORE_L, turn: [-10, 10, -40], side: 'own', from: 0.1, hold: 0.45 },
          { bones: HAND_L, turn: [0, 0, -50], side: 'own', from: 0.14, hold: 0.4 },
          { bones: TRUNK, turn: [2, 9, 3], side: 'own', from: 0.04, hold: 0.45 },
        ],
      },
      { // what he holds is lifted out of your reach, as from a child
        at: /^armR$/, over: 1.8,
        does: [
          { bones: ARM_R, turn: [-40, 0, -46], side: 'own', from: 0.06, hold: 0.5 },
          { bones: FORE_R, turn: [-30, 0, -10], side: 'own', from: 0.08, hold: 0.5 },
          { bones: TRUNK, turn: [-4, -10, -5], side: 'own', from: 0.02, hold: 0.45 },
          { bones: HEAD, turn: [0, 8, 9], side: 'own', from: 0.1, hold: 0.45 },
        ],
      },
      { // the hand is given you, as if you had asked to kiss it
        at: /^handL$/, over: 1.9,
        does: [
          { bones: ARM_L, turn: [-46, 0, -4], side: 'own', from: 0.06, hold: 0.45 },
          { bones: FORE_L, turn: [6, -10, 0], side: 'own', from: 0.1, hold: 0.45 },
          { bones: HAND_L, turn: [34, 0, 0], side: 'own', from: 0.16, hold: 0.45 },
          { bones: TRUNK, turn: [4, -7, 0], side: 'own', from: 0.04, hold: 0.45 },
          { bones: HEAD, turn: [-4, 0, -9], side: 'own', from: 0.12, hold: 0.45 },
        ],
      },
      { // he has it up to the light at once, and gives it a turn, to hear whether anything is broken
        at: /^(handR|instrument)$/, over: 2,
        does: [
          { bones: ARM_R, turn: [-24, 0, 10], side: 'own', from: 0.06, hold: 0.5 },
          { bones: FORE_R, turn: [-34, 0, 0], side: 'own', from: 0.08, hold: 0.5 },
          { bones: HAND_R, turn: [0, 0, 8], side: 'own', beats: 3, from: 0.3, to: 0.7 },
          { bones: WORKS, turn: [0, 320, 0], side: 'own', from: 0, to: 1, hold: 0 },
          { bones: HEAD, turn: [2, -12, -10], side: 'own', from: 0.08, hold: 0.5 },
          { bones: TRUNK, turn: [0, 8, 0], side: 'own', from: 0.03, hold: 0.45 },
        ],
      },
      { // the knee gives, and he makes a reverence of it, his back quite straight
        at: /^legs$/, over: 1.7,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.016, -0.07, -0.02], hold: 0.45 },
          { bones: TRUNK, turn: [5, 6, 0], from: 0.03, hold: 0.4 },
          { bones: HEAD, turn: [6, 0, 6], from: 0.08, hold: 0.35 },
          { bones: ARM_L, turn: [0, 0, 26], side: 'own', from: 0.05, hold: 0.45 },
          { bones: ARM_R, turn: [0, 0, -20], side: 'own', from: 0.07, hold: 0.45 },
        ],
      },
    ],
  },
  habits: [ // He stands as he stands. But as he walks he lectures: the empty hand turns out to show you; he looks into what he carries; and he inclines his crown to the one side, to people who are not there.
    { every: [3, 6], over: 2.4, does: [...PRAY(0, 1)] },
    { every: [5, 9], over: 2.6, does: LOOKS_IN(0, 1) },
    { every: [6, 11], over: 2.4, does: [{ bones: HEAD, turn: [7, 26, 0], hold: 0.4 }, { bones: TRUNK, turn: [2, 6, 0], from: 0.03, hold: 0.4 }] },
  ],
};
