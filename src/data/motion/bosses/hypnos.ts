/**
 * Asleep first, on his feet, as weed stands in deep water: all he does is done to him by the dream, and a blow is only one thing more in it.
 * Then he wakes. "Frantic in his fear", he looks up "at the sky as if hunted by some monstrous thing therein", and fights off sleep: what
 * strikes him he feels to the bone, and it is still not what he is afraid of.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { FINGERS, MAN, MAN_SOFT } from '../motionKinds';
import { ARM, COLLAR, FORE, HAND, HEAD, TRUNK } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const JAW = /^jaw$/;
const CLOSE = /^(in|mi|ri|pi)[12][LR]$/;

/** The hips taken so far, his feet staying where they stand. */
const goes = (aside: number, up: number, ahead: number, more: Partial<MotionStroke> = {}): MotionStroke => ({ bones: HIPS, turn: [0, 0, 0], move: [aside, up, ahead], ...more });

/** Awake, after whatever was done to him, his face goes up to the sky: that is where it will come from. */
const HUNTED: readonly MotionStroke[] = [
  { bones: HEAD, turn: [-13, 9, 0], from: 0.56, to: 1, hold: 0.35 },
  { bones: TRUNK, turn: [-3, 5, 0], from: 0.54, to: 0.98, hold: 0.3 },
  shaped({ wide: 1, fear: 1, round: 0.8 }, { to: 0.95, hold: 0.6 }),
  { bones: JAW, turn: [9, 0, 0], to: 0.9, hold: 0.55 }, // (as "for a scream too frightful to be uttered")
];

export const MOTION: Motion = {
  ...MAN,
  carriage: { hips: 6, chest: 4, list: 4, sway: 0.016, bob: 0.008, arms: 3, elbow: 3 }, // (asleep his arms do not swing: they trail in the air behind him, as his clips have them)
  breath: { every: 6.4, chest: 3, shoulders: 2.4, belly: 0.8, winded: 0.4 },
  shift: { every: [7, 13], over: 3.2, far: 0.026, list: 3, turn: 2.6 },
  gaze: null, // (he looks at nothing)
  slips: 0.7, // (nor does he leap aside from a blow: he is carried)
  waves: [
    { bones: /^(hips|spine|chest|neck)$/, deg: 2.2, every: 8.5, late: 0.14 },
    { bones: /^(arm|fore|hand)[LR]$/, deg: 2.6, every: 7.3, late: 0.16, deeper: 1.3 },
  ],
  soft: [ // all of him under water: slow to follow, and slow to be still
    { bones: /^head$/, hz: 1.2, damp: 0.6, share: 0.3, most: 12 },
    { bones: /^arm[LR]$/, hz: 0.8, damp: 0.6, share: 0.26, most: 14 },
    { bones: /^fore[LR]$/, hz: 1, damp: 0.55, share: 0.32, most: 18 },
    { bones: /^hand[LR]$/, hz: 1.6, damp: 0.5, share: 0.45, most: 22 },
    { bones: FINGERS, hz: 2.4, damp: 0.45, share: 0.45, most: 18 },
  ],
  casts: {
    much: 1,
    blows: {
      // It is not he who looks: the head hangs, and what is behind the lids comes up in it and leans out to you.
      hypnos_eyes: [
        { at: 0.5, ahead: -0.01, up: -0.022, lean: 7, nod: 16, raise: -4 },
        { at: 1, ahead: 0.03, up: -0.012, lean: 10, nod: -2, cock: 7, raise: 5, off: 5 },
        { at: 2, ahead: 0.06, up: -0.034, lean: 17, nod: -3, cock: 14, raise: 7, off: 9 },
        { at: 2.4, ahead: -0.004, up: -0.01, lean: -3, nod: 9, cock: 4, raise: -2 },
      ],
      // The dream lets go of him: he sways back on his heels, and all of him goes slack at once.
      hypnos_drift: [
        { at: 0.55, ahead: -0.022, up: 0.008, lean: -8, nod: -12, raise: 6, off: 8 },
        { at: 1, ahead: 0.026, up: -0.07, lean: 14, nod: 16, raise: -7, off: 16, reach: 12 },
        { at: 2, ahead: 0.014, up: -0.05, lean: 9, nod: 6, raise: -6, off: 6 },
      ],
      // "Viscous, uncouth clouds or vapours": all of him is filled with it from the hips up, and he breathes it out over the ground to the one side and slowly to the other, till there is nothing in him.
      hypnos_slumber: [
        { at: 0.3, up: -0.02, lean: 5, nod: 6, raise: -4 },
        { at: 0.84, ahead: -0.012, up: 0.014, lean: -8, nod: -8, raise: 12 },
        { at: 1, ahead: 0.02, up: -0.02, lean: 4, turn: 8, raise: 4 },
        { at: 2.3, ahead: 0.03, up: -0.045, lean: 12, turn: 15, tilt: 5, nod: 4, raise: -6 },
        { at: 2.62, ahead: 0.02, up: -0.05, lean: 12, turn: -14, tilt: -6, nod: 7, raise: -7 },
        { at: 2.84, up: -0.02, lean: 5, turn: -5, nod: 9, raise: -2 },
      ],
      // Corona Borealis: he goes over after the one hand and then the other as each draws its half of the ring, and hangs from it a moment by both.
      hypnos_crown: [
        { at: 0.27, up: 0.004, aside: -0.024, tilt: -9, nod: -4, cock: 5, raise: 3 },
        { at: 0.56, up: 0.01, aside: 0.024, tilt: 9, nod: -7, cock: -5, raise: 6 },
        { at: 0.86, ahead: -0.014, up: 0.016, lean: -7, nod: -8, raise: 10 },
        { at: 1, ahead: 0.02, up: -0.02, lean: 5, raise: 2 },
        { at: 2.24, ahead: 0.024, up: -0.05, lean: 12, tilt: 4, nod: 8, raise: -6 },
        { at: 2.6, up: -0.022, lean: 6, tilt: -4, nod: 12, cock: 6, raise: -3 },
      ],
      // "Clocks, time, space, infinity": drawn up to his full height for twelve, and from there he goes as a pendulum does, slower each time.
      hypnos_hours: [
        { at: 0.6, up: 0.014, lean: -5, nod: -7, raise: 8 },
        { at: 0.86, up: 0.014, aside: -0.012, lean: -5, tilt: -6, nod: -7, raise: 8 },
        { at: 1, up: -0.024, aside: 0.026, lean: 2, turn: 12, tilt: 11, nod: 2, cock: -8, raise: 0 },
        { at: 2.26, up: -0.012, aside: -0.022, turn: -10, tilt: -10, cock: 8 },
        { at: 2.52, up: -0.018, aside: 0.014, turn: 7, tilt: 7, cock: -6, nod: 5 },
        { at: 2.78, aside: -0.006, turn: -3, tilt: -3, cock: 3, nod: 6 },
      ],
    },
  },
  adds: {
    speak: [{ from: 0, to: 96, round: true, does: [ // "Come, and I will show you the border": a hand is held out to you, and he nods over the words as over sleep
      { bones: /^armR$/, turn: [-10, 0, -4], side: 'own' },
      { bones: /^foreR$/, turn: [-32, 0, 24], side: 'own' },
      { bones: /^foreR$/, turn: [-9, 0, 0], side: 'own', beats: 1, from: 0.1, to: 1.1 },
      { bones: /^handR$/, turn: [-16, 0, 0], side: 'own', beats: 1, from: 0.2, to: 1.2 },
      { bones: HEAD, turn: [4, 0, 3], side: 'own', beats: 1 },
      { bones: TRUNK, turn: [3, 0, 0], side: 'own' },
    ] }],
    arrive: [
      { // he goes to and fro on his feet with the dream, and all but falls out of it
        from: 0, to: 116,
        does: [
          { bones: TRUNK, turn: [0, 0, 5], side: 'own', beats: 1, hold: 0.5 },
          goes(0.022, 0, 0, { side: 'own', beats: 1, hold: 0.5 }),
          { bones: HEAD, turn: [0, 0, -8], side: 'own', beats: 1, from: 0.08, hold: 0.5 },
          { bones: TRUNK, turn: [5, 0, 0], side: 'own', from: 0.3, hold: 0.45 },
          { bones: HEAD, turn: [6, 0, 0], side: 'own', from: 0.34, hold: 0.5 },
          goes(0, -0.012, 0.026, { side: 'own', from: 0.3, hold: 0.45 }),
          { bones: ARM, turn: [-10, 0, 7], side: 'pair', from: 0.4, hold: 0.4 },
        ],
      },
      { // what has opened its eyes in him draws itself up and comes round to you, the hand after it
        from: 112, to: 222,
        does: [
          { bones: TRUNK, turn: [-4, 0, 0], side: 'own', hold: 0.4 },
          { bones: COLLAR, turn: [0, 0, 6], side: 'pair', to: 0.8, hold: 0.4 },
          goes(0, 0.004, 0.02, { side: 'own', from: 0.2, hold: 0.4 }),
          { bones: /^armR$/, turn: [-4, 0, -6], side: 'own', from: 0.1, hold: 0.45 },
          { bones: /^foreR$/, turn: [-24, 0, 22], side: 'own', from: 0.18, hold: 0.45 },
          { bones: /^handR$/, turn: [-26, 0, 0], side: 'own', from: 0.26, hold: 0.45 },
        ],
      },
      { from: 214, to: 312, does: [ // and is laid over again by sleep, his eyes on you
        { bones: TRUNK, turn: [4, 0, -4], side: 'own', hold: 0.45 },
        { bones: HEAD, turn: [2, 0, 9], side: 'own', from: 0.08, hold: 0.45 },
        goes(-0.022, -0.01, 0.012, { side: 'own', to: 0.95, hold: 0.4 }),
      ] },
    ],
    stagger: [{ from: 3, to: 34, does: [ // it does not wake him: his head rolls round after the blow, and a hand goes up as if to turn over
      { bones: HEAD, turn: [0, 0, 13], side: 'own', beats: 1, from: 0.05, to: 0.98 },
      { bones: TRUNK, turn: [0, 0, 6], side: 'own', beats: 1, to: 0.95 },
      { bones: /^armL$/, turn: [-14, 0, 14], side: 'own', from: 0.2, to: 0.98, hold: 0.3 },
    ] }],
    'stagger@1': [{ from: 4, to: 34, does: [
      { bones: FORE, turn: [9, 0, 0], side: 'pair', beats: 3, from: 0.15 },
      { bones: TRUNK, turn: [0, 9, 4], side: 'own', from: 0.1, to: 0.95, hold: 0.35 },
      { bones: HEAD, turn: [0, 9, 0], side: 'own', beats: 2, from: 0.2 },
    ] }],
    death: [{ // he goes down as one goes under water: this side and that, his arms the last of him to sink. (From 44 on he is marble, and still.)
      from: 1, to: 43,
      does: [
        { bones: TRUNK, turn: [0, 0, 7], side: 'own', beats: 1 },
        { bones: HEAD, turn: [0, 0, 11], side: 'own', beats: 1, from: 0.08 },
        { bones: HEAD, turn: [7, 0, 0], side: 'own', from: 0.2, to: 0.86, hold: 0.35 },
        { bones: ARM, turn: [-10, 0, 24], side: 'pair', from: 0.08, to: 0.94, hold: 0.3 },
        { bones: HAND, turn: [12, 0, -18], side: 'pair', from: 0.06, to: 0.6, hold: 0.3 },
      ],
    }],
    'death@1': [{ // his arms are up against the sky till his knees are gone; then it lets him go
      from: 2, to: 43,
      does: [
        { bones: TRUNK, turn: [-4, 6, -4], side: 'own', to: 0.6, hold: 0.4 },
        { bones: HEAD, turn: [0, 9, 0], side: 'own', beats: 2, from: 0.04, to: 0.62 },
        { bones: /^armR$/, turn: [-26, 0, 0], side: 'own', from: 0.12, to: 0.7, hold: 0.4 },
        { bones: /^foreR$/, turn: [-22, 0, 0], side: 'own', from: 0.16, to: 0.74, hold: 0.4 },
        { bones: FORE, turn: [8, 0, 0], side: 'pair', beats: 4, from: 0.05, to: 0.7 },
        { bones: HEAD, turn: [11, 0, 5], side: 'own', from: 0.5, to: 1, hold: 0.25 },
        { bones: TRUNK, turn: [6, 0, 0], side: 'own', from: 0.48, to: 0.98, hold: 0.25 },
      ],
    }],
    phase: [
      { // something has him by the hands, and it is not a dream
        from: 16, to: 62,
        does: [
          { bones: FORE, turn: [7, 0, 0], beats: 5, side: 'pair', from: 0.1, to: 0.98 },
          { bones: TRUNK, turn: [0, 5, 4], side: 'own', beats: 1.5, hold: 0.4 },
          { bones: HEAD, turn: [0, 9, 6], side: 'own', beats: 2, from: 0.12, hold: 0.4 },
          goes(0.018, -0.012, 0, { side: 'own', beats: 1, hold: 0.4 }),
        ],
      },
      { // "it is hideous to see wrinkles form": the hands turned over before him, and his head shaken at them
        from: 86, to: 134,
        does: [
          { bones: HAND, turn: [0, 24, 0], beats: 2, side: 'pair', to: 0.9 },
          { bones: HEAD, turn: [0, 8, 0], side: 'own', beats: 3, from: 0.1, to: 0.95 },
          { bones: COLLAR, turn: [0, 0, 8], side: 'pair', hold: 0.5 },
          goes(0, -0.025, -0.012, { side: 'own', from: 0.2, hold: 0.3 }),
        ],
      },
    ],
  },
  hurt: { // asleep, he goes with a blow as weed goes with the water, and does not wake: the dream finds a place for it
    give: 2.1, back: 0.45, damp: 1, pain: 0.55, guard: 0, looks: 0, slow: 1.15, clip: 0.7, knock: { far: 0.06, hz: 0.55, damp: 0.75, tilt: 5 },
    own: [
      { // his head is rolled over onto the far shoulder, and comes round again by his breast, as a sleeper's does
        at: /^head$/, not: /^crown$/, over: 2.5,
        does: [
          { bones: HEAD, turn: [-4, -8, 16], to: 0.7, hold: 0.45, late: 0.03 },
          { bones: HEAD, turn: [17, 3, -6], from: 0.46, to: 1, hold: 0.25 },
          { bones: TRUNK, turn: [0, 0, 6], from: 0.02, to: 0.8, hold: 0.45 },
          goes(-0.03, -0.008, 0, { to: 0.8, hold: 0.45 }),
          { bones: ARM, turn: [-8, 0, 24], from: 0.05, to: 0.9, hold: 0.3 },
          shaped({ lids: 1, furl: 0.7 }, { to: 0.9, hold: 0.5 }),
        ],
      },
      { // the poppies shake and close, and he sinks the deeper
        at: /^crown$/, over: 2.4,
        does: [
          { bones: /^poppy\d$/, turn: [18, 0, 24], beats: 4, to: 0.5 },
          shaped({ furl: 1, lids: 1 }, { hold: 0.7 }),
          { bones: HEAD, turn: [18, 0, 5], from: 0.06, hold: 0.55, late: 0.03 },
          { bones: TRUNK, turn: [6, 0, 0], from: 0.1, hold: 0.5 },
          { bones: ARM, turn: [-12, 0, 0], side: 'pair', from: 0.12, hold: 0.45 },
          goes(0, -0.035, 0, { from: 0.08, hold: 0.5 }),
        ],
      },
      { // he is borne off, and his hands float up after whoever pushed him; struck from behind, they are left behind him
        at: /^(body|coat|trunk)$/, over: 2.4,
        does: [
          { bones: ARM, turn: [-52, 0, 0], along: true, side: 'own', to: 0.92, hold: 0.45 },
          { bones: ARM, turn: [0, 0, 11], side: 'pair', to: 0.92, hold: 0.45 },
          { bones: FORE, turn: [-16, 0, 0], side: 'pair', from: 0.06, to: 0.96, hold: 0.4 },
          { bones: HAND, turn: [38, 0, 0], side: 'pair', from: 0.02, to: 0.5, hold: 0.3 },
          { bones: HAND, turn: [-18, 0, 0], side: 'pair', from: 0.46, to: 1, hold: 0.3 },
          { bones: TRUNK, turn: [6, 0, 0], along: true, to: 0.85, hold: 0.45 },
          { bones: HEAD, turn: [10, 0, 3], along: true, from: 0.04, to: 0.95, hold: 0.45 },
          shaped({ round: 0.8 }, { to: 0.6, hold: 0.5 }), // (a breath goes out of him)
        ],
      },
      { // the arm goes up from the shoulder as weed is lifted, the hand hanging from it, and comes down again in its own time
        at: /^arm[LR]$/, over: 2.5,
        does: [
          { bones: ARM, turn: [-10, 0, 62], hold: 0.4, to: 0.96 },
          { bones: FORE, turn: [-10, 0, -22], from: 0.04, hold: 0.4 },
          { bones: HAND, turn: [0, 0, -50], from: 0.03, to: 0.7, hold: 0.4 },
          { bones: TRUNK, turn: [0, 6, 6], to: 0.9, hold: 0.45 },
          { bones: HEAD, turn: [4, 0, 10], from: 0.06, hold: 0.45 },
          goes(-0.034, 0, 0, { to: 0.9, hold: 0.45 }),
        ],
      },
      { // drawn up by the wrist, before his face, "as if something in the dream had it", and let go
        at: /^fore[LR]$/, over: 2.3,
        does: [
          { bones: ARM, turn: [-42, 0, 4], hold: 0.5, to: 0.84 },
          { bones: FORE, turn: [-70, 0, 0], from: 0.02, hold: 0.5, to: 0.8 },
          { bones: HAND, turn: [58, 0, 0], from: 0.02, hold: 0.5, to: 0.84 },
          { bones: TRUNK, turn: [-3, -8, 0], to: 0.9, hold: 0.45 },
          { bones: HEAD, turn: [9, 6, -4], from: 0.1, hold: 0.45 },
        ],
      },
      { // the fingers shut on something that is not there, and he is turned round after the hand
        at: /^hand[LR]$/, over: 2.2,
        does: [
          { bones: CLOSE, turn: [0, 0, -46], late: 0.03, hold: 0.5, to: 0.9 },
          { bones: ARM, turn: [44, 0, 8], to: 0.9, hold: 0.4 },
          { bones: FORE, turn: [-12, 0, 0], from: 0.08, hold: 0.35 },
          { bones: HIPS, turn: [0, 11, 0], to: 0.92, hold: 0.4 },
          { bones: TRUNK, turn: [0, 11, 0], from: 0.02, to: 0.94, hold: 0.4 },
          { bones: HEAD, turn: [4, -14, -3], from: 0.03, to: 0.9, hold: 0.4 },
        ],
      },
      { // the knees go, as they go under one asleep on his feet: he sinks, his arms float up as he does, and he is drawn up again
        at: /^thigh[LR]$/, over: 2.5,
        does: [
          goes(0.024, -0.105, 0.01, { to: 0.92, hold: 0.35 }),
          { bones: TRUNK, turn: [6, 0, -5], from: 0.03, to: 0.92, hold: 0.4 },
          { bones: HEAD, turn: [12, 0, -4], from: 0.06, hold: 0.45 },
          { bones: ARM, turn: [-10, 0, 40], side: 'pair', from: 0.03, to: 0.94, hold: 0.35 },
          { bones: HAND, turn: [0, 0, -30], side: 'pair', from: 0.03, to: 0.75, hold: 0.35 },
        ],
      },
      { // he is spun half about on the other foot, slowly, his arms carried round him and his head the last of him to come
        at: /^shin[LR]$/, over: 2.3,
        does: [
          { bones: HIPS, turn: [0, -20, 0], move: [-0.026, -0.04, 0], to: 0.9, hold: 0.4 },
          { bones: TRUNK, turn: [4, -13, 5], from: 0.02, to: 0.93, hold: 0.4 },
          { bones: HEAD, turn: [5, 14, 4], to: 0.75, hold: 0.35 },
          { bones: ARM, turn: [-40, 0, 16], from: 0.03, to: 0.96, hold: 0.35 },
          { bones: ARM, turn: [38, 0, -10], side: 'far', from: 0.03, to: 0.96, hold: 0.35 },
        ],
      },
      { // the whole length of him leans over the other foot, as a stalk does that is cut at the root, his arms hanging straight down from him; he goes round with it, and does not fall
        at: /^foot[LR]$/, over: 2.5,
        does: [
          goes(-0.085, -0.014, 0, { to: 0.84, hold: 0.35 }),
          goes(0.012, -0.01, 0.045, { from: 0.4, to: 1, hold: 0.25 }),
          { bones: TRUNK, turn: [0, 0, 11], to: 0.84, hold: 0.35 },
          { bones: TRUNK, turn: [6, 0, -2], from: 0.42, to: 1, hold: 0.25 },
          { bones: HEAD, turn: [0, 0, 8], from: 0.05, to: 0.9, hold: 0.4 },
          { bones: ARM, turn: [0, 0, -16], from: 0.03, to: 0.88, hold: 0.35 },
          { bones: ARM, turn: [0, 0, -24], side: 'far', from: 0.03, to: 0.88, hold: 0.35 },
        ],
      },
    ],
  },
  later: [{
    from: 1,
    carriage: { hips: 7, chest: 6, list: 4, sway: 0.013, bob: 0.014, arms: 9, elbow: 9 },
    breath: { every: 2.5, chest: 3.4, shoulders: 4.4, belly: 0.6, winded: 0.8 },
    shift: { every: [2, 4.5], over: 0.8, far: 0.026, list: 3.4, turn: 3.4 },
    gaze: { chest: 0.18, yaw: 58, up: 38, down: 34, hz: 2.2, keep: 1 }, // (his clips throw his face up at the sky and over his shoulder: his fear has the better of his look)
    slips: 1,
    waves: [],
    soft: MAN_SOFT,
    casts: {
      much: 1,
      blows: {
        // He turns on you from what hunts him, and hangs on you with both hands as he implored his friend; and it is behind him again.
        'hypnos_eyes@1': [
          { at: 0.42, ahead: -0.026, up: -0.012, lean: -6, turn: -10, nod: -6, raise: 8 },
          { at: 1, ahead: 0.036, up: -0.03, lean: 9, turn: 7, nod: -6, off: 6, shake: 0.6 },
          { at: 1.5, ahead: 0.046, up: -0.045, lean: 13, tilt: 5, nod: -8, cock: 7, shake: 1.2 },
          { at: 2, ahead: 0.05, up: -0.055, lean: 15, tilt: -5, nod: -8, cock: -7, shake: 1.6 },
          { at: 2.36, ahead: -0.02, up: -0.02, lean: 0, turn: -14, nod: 0, raise: 9 },
          { at: 2.66, up: -0.012, lean: 3, turn: 4, nod: 6, raise: 3 },
        ],
        // Sleep has him by the head, and he wrings himself from side to side to be out of it before it takes him.
        'hypnos_drift@1': [
          { at: 0.4, up: -0.02, lean: 7, turn: 10, tilt: 7, nod: 5, raise: 6, shake: 0.8 },
          { at: 0.72, up: -0.03, aside: -0.02, lean: 6, turn: -12, tilt: -8, nod: 4, raise: 9, shake: 1.6 },
          { at: 1, up: -0.06, lean: 13, nod: 14, raise: -4 },
          { at: 2, up: -0.045, lean: 9, tilt: 3, nod: 6 },
        ],
        // All there is comes in to him, and it is sleep: he sways as he did before he woke, wider and slower, and his head goes down.
        hypnos_abyss: [
          { at: 0.6, ahead: 0.03, up: -0.024, lean: 7, nod: -4, raise: -3 },
          { at: 1, ahead: -0.012, up: -0.004, lean: -3, nod: -5, raise: 8 },
          { at: 1.3, ahead: -0.012, aside: 0.022, lean: -4, tilt: 6, nod: -3, cock: 5, raise: 4 },
          { at: 1.65, aside: -0.024, up: -0.008, lean: -1, tilt: -7, nod: 6, cock: -7, raise: -2 },
          { at: 2, up: -0.02, lean: 4, tilt: 2, nod: 13, cock: 3, raise: -5 },
        ],
        // "A shaft of horrible red-gold light" comes down on his head: he is beaten down under it, stood up on it by the face, and it goes out of him.
        hypnos_ray: [
          { at: 0.14, ahead: -0.012, up: -0.05, lean: 5, nod: 9, raise: 10, off: 6 },
          { at: 0.5, ahead: -0.024, up: -0.012, lean: -9, nod: -9, raise: 9, off: 14, shake: 1.2 },
          { at: 0.9, ahead: -0.028, up: -0.004, lean: -12, nod: -12, raise: 11, off: 18, shake: 2.2 },
          { at: 1, ahead: 0.02, up: -0.03, lean: 8, nod: 0, off: 14 },
          { at: 2.3, ahead: 0.034, up: -0.05, lean: 13, nod: 8, raise: -5, off: 4 },
        ],
      },
    },
    hurt: { // awake he feels all of it, and looks for where the rest will come from
      give: 1.1, pain: 1, looks: 0.55, slow: 1, knock: { far: 0.045, hz: 1.4, damp: 0.7, tilt: 3 },
      own: [
        { over: 1.9, does: HUNTED },
        { // both arms are up over it, and he goes down under them
          at: /^head$/, not: /^crown$/, over: 1.5,
          does: [
            goes(-0.012, -0.08, -0.03, { to: 0.85, hold: 0.4 }),
            { bones: TRUNK, turn: [1, 0, 4], to: 0.82, hold: 0.4 },
            { bones: HEAD, turn: [2, 0, 0], from: 0.04, to: 0.7, hold: 0.4 },
            { bones: ARM, turn: [-46, 0, 12], side: 'far', from: 0.04, to: 0.8, hold: 0.45 }, // (no higher: over a bowed head it stood up by itself)
            { bones: FORE, turn: [-10, 0, 0], side: 'far', from: 0.06, to: 0.8, hold: 0.45 },
          ],
        },
        { // he clutches at the flowers with both hands, and wrings his head from side to side in them
          at: /^crown$/, over: 1.6,
          does: [
            { bones: ARM, turn: [-66, 0, -8], side: 'pair', from: 0.02, to: 0.84, hold: 0.5 },
            { bones: FORE, turn: [-60, 0, 0], side: 'pair', from: 0.05, to: 0.84, hold: 0.5 },
            { bones: HEAD, turn: [0, 13, 5], beats: 3, from: 0.12, to: 0.88 },
            { bones: TRUNK, turn: [5, 0, 0], to: 0.8, hold: 0.45 },
            { bones: /^poppy\d$/, turn: [16, 0, 20], beats: 5, to: 0.7 },
          ],
        },
        { // he breaks over it like an old man, for he is one; struck from behind he is flung open, and claws at the air before him
          at: /^(body|coat|trunk)$/, over: 1.7,
          does: [
            { bones: TRUNK, turn: [13, 0, 0], along: true, to: 0.7, hold: 0.4 },
            { bones: TRUNK, turn: [-4, 0, 0], to: 0.7, hold: 0.4 }, // (he stands bowed as it is: thrown back, it takes more to be seen)
            { bones: HEAD, turn: [13, 0, 0], along: true, from: 0.05, to: 0.66, hold: 0.4 },
            { bones: HEAD, turn: [-4, 0, 0], from: 0.05, to: 0.66, hold: 0.4 },
            { bones: ARM, turn: [18, 0, 0], along: true, side: 'own', from: 0.03, to: 0.8, hold: 0.4 },
            { bones: COLLAR, turn: [0, -8, 9], side: 'pair', to: 0.7, hold: 0.45 },
            goes(0, -0.045, 0, { to: 0.7, hold: 0.4 }),
          ],
        },
        { // the shoulder is wrenched away, and he is half turned to run
          at: /^arm[LR]$/, over: 1.6,
          does: [
            { bones: HIPS, turn: [0, 12, 0], move: [-0.03, -0.03, -0.03], to: 0.85, hold: 0.4 },
            { bones: TRUNK, turn: [0, 14, -7], from: 0.02, to: 0.86, hold: 0.4 },
            { bones: HEAD, turn: [-4, -15, 0], from: 0.05, to: 0.7, hold: 0.45 }, // (and looks back at you over it)
            { bones: COLLAR, turn: [0, 10, 14], to: 0.8, hold: 0.45 },
            { bones: ARM, turn: [18, 0, -8], from: 0.03, to: 0.8, hold: 0.4 },
          ],
        },
        { // he sinks, and brings it up before his eyes, and sees how old the hand is
          at: /^fore[LR]$/, over: 1.9,
          does: [
            { bones: ARM, turn: [-50, 0, 6], from: 0.03, to: 0.6, hold: 0.5 },
            { bones: FORE, turn: [-6, 0, 0], from: 0.05, to: 0.62, hold: 0.5 },
            { bones: HAND, turn: [0, 26, 0], beats: 2.5, from: 0.1, to: 0.64 },
            { bones: HEAD, turn: [9, 4, -5], from: 0.05, to: 0.62, hold: 0.5 },
            { bones: TRUNK, turn: [1, 3, 0], to: 0.62, hold: 0.45 },
            { bones: COLLAR, turn: [0, 0, 8], side: 'pair', from: 0.02, to: 0.62, hold: 0.45 },
            goes(0, -0.04, -0.012, { to: 0.62, hold: 0.45 }),
          ],
        },
        { // snatched in and wrung
          at: /^hand[LR]$/, over: 1.6,
          does: [
            { bones: ARM, turn: [16, 0, 4], from: 0.02, to: 0.8, hold: 0.45 },
            { bones: FORE, turn: [-36, -12, 0], from: 0.02, to: 0.8, hold: 0.45 },
            { bones: HAND, turn: [22, 0, 0], beats: 4, from: 0.05, to: 0.85 },
            { bones: TRUNK, turn: [10, 5, 0], from: 0.03, to: 0.74, hold: 0.45 },
            goes(0, -0.03, 0, { to: 0.75, hold: 0.4 }),
          ],
        },
        { // it drops him all but onto his knee, his hands out before him for the ground
          at: /^thigh[LR]$/, over: 1.7,
          does: [
            goes(0.024, -0.12, 0.02, { to: 0.86, hold: 0.32 }),
            { bones: TRUNK, turn: [10, 0, -5], from: 0.02, to: 0.84, hold: 0.35 },
            { bones: ARM, turn: [-22, 0, 10], from: 0.05, to: 0.86, hold: 0.35 },
            { bones: FORE, turn: [34, 0, 0], side: 'pair', from: 0.06, to: 0.84, hold: 0.3 },
          ],
        },
        { // he reels back off it, his arms going round for his balance
          at: /^shin[LR]$/, over: 1.6,
          does: [
            goes(-0.02, -0.03, -0.045, { to: 0.86, hold: 0.35 }),
            { bones: TRUNK, turn: [-9, 6, 5], from: 0.02, to: 0.86, hold: 0.3 },
            { bones: ARM, turn: [-34, 0, 30], from: 0.02, to: 0.7, hold: 0.2 },
            { bones: ARM, turn: [-34, 0, -30], side: 'far', from: 0.22, to: 0.92, hold: 0.2 },
          ],
        },
        { // he hops off it, bent sideways over the other
          at: /^foot[LR]$/, over: 1.4,
          does: [
            goes(-0.05, 0.004, 0, { to: 0.88, hold: 0.4 }),
            { bones: TRUNK, turn: [0, 6, -10], from: 0.02, to: 0.88, hold: 0.4 },
            { bones: HEAD, turn: [8, 5, 4], from: 0.06, to: 0.62, hold: 0.4 },
            { bones: ARM, turn: [4, 0, -34], side: 'far', from: 0.04, to: 0.86, hold: 0.35 },
          ],
        },
      ],
    },
  }],
  habits: [
    // Asleep: his head sinks and comes up again; he all but falls, and the start that wakes any other sleeper only sets him upright; his arms float up from his sides; the fingers close and open on a dream.
    { every: [3, 7], over: 4.2, until: 1, does: [{ bones: HEAD, turn: [9, 0, 7], hold: 0.35, late: 0.06 }, { bones: TRUNK, turn: [3, 0, 3], hold: 0.3 }] },
    {
      every: [7, 13], over: 4.6, until: 1,
      does: [
        goes(0.012, -0.024, 0.036, { to: 0.72, hold: 0.12 }),
        { bones: TRUNK, turn: [6, 0, 3], to: 0.72, hold: 0.1 },
        { bones: HEAD, turn: [12, 0, 4], from: 0.04, to: 0.74, hold: 0.12 },
        { bones: TRUNK, turn: [-4, 0, 0], from: 0.62, to: 0.86, hold: 0.1 },
        { bones: HEAD, turn: [-8, 0, 0], from: 0.64, to: 0.9, hold: 0.1 },
        { bones: ARM, turn: [-10, 0, 15], side: 'pair', from: 0.62, to: 0.96, hold: 0.1 },
        shaped({ lids: -0.5 }, { from: 0.62, to: 0.84 }),
      ],
    },
    { every: [6, 12], over: 5.4, until: 1, does: [{ bones: ARM, turn: [-15, 0, 19], side: 'pair', hold: 0.2 }, { bones: FORE, turn: [-14, 0, 0], side: 'pair', from: 0.06, hold: 0.2 }, { bones: HAND, turn: [16, 0, -12], side: 'pair', from: 0.03, to: 0.6 }, { bones: TRUNK, turn: [-2.5, 0, 0], from: 0.05, hold: 0.3 }] },
    { every: [6, 12], over: 1.6, until: 1, does: [{ bones: ARM, turn: [-7, 0, 5], hold: 0.1 }, { bones: CLOSE, turn: [0, 0, -38], late: 0.05, hold: 0.3 }, { bones: HAND, turn: [-14, 0, 0], beats: 1 }] },
    // Awake: he turns on what may be behind him; shrinks from the sky under one arm; sleep has him, and he tears himself out of it; he holds his hands before him and cannot keep them still.
    {
      every: [5, 10], over: 1.7, from: 1,
      does: [{ bones: HEAD, turn: [-3, 24, 0], hold: 0.45 }, { bones: TRUNK, turn: [0, 9, 0], from: 0.04, hold: 0.4 }, { bones: COLLAR, turn: [0, 0, 8], side: 'pair', to: 0.9, hold: 0.45 }],
    },
    {
      every: [8, 15], over: 2.2, from: 1,
      does: [
        goes(0, -0.05, -0.02, { hold: 0.45 }),
        { bones: TRUNK, turn: [7, 0, -4], hold: 0.45 },
        { bones: ARM, turn: [-62, 0, -6], hold: 0.5 },
        { bones: FORE, turn: [-46, 0, 0], from: 0.03, hold: 0.5 },
        { bones: HEAD, turn: [-9, 0, -5], from: 0.14, hold: 0.45 },
        shaped({ wide: 1, fear: 1 }, { hold: 0.6 }),
      ],
    },
    {
      every: [6, 12], over: 2.6, from: 1,
      does: [
        shaped({ lids: 0.95 }, { to: 0.62, hold: 0.4 }),
        { bones: HEAD, turn: [13, 0, 5], to: 0.66, hold: 0.25, late: 0.03 },
        { bones: TRUNK, turn: [5, 0, 0], to: 0.66, hold: 0.25 },
        goes(0, -0.026, 0, { to: 0.66, hold: 0.2 }),
        { bones: HEAD, turn: [-10, 8, 0], beats: 1.5, from: 0.56, to: 1 },
        { bones: TRUNK, turn: [-6, 0, 0], from: 0.56, to: 0.94, hold: 0.25 },
        shaped({ wide: 1 }, { from: 0.6, to: 1, hold: 0.5 }),
      ],
    },
    { every: [7, 14], over: 2.4, from: 1, does: [{ bones: FORE, turn: [-24, 0, 0], side: 'pair', hold: 0.5 }, { bones: HAND, turn: [0, 20, 0], beats: 4, side: 'pair', from: 0.1, to: 0.92 }, { bones: HEAD, turn: [9, 0, 0], from: 0.05, hold: 0.5 }] },
  ],
};
