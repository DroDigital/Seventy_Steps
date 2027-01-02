/**
 * In the costume he walks as something told how men walk; the wax face looks where he looked a moment ago. The man is only what he wears:
 * the coat takes a blow, and what is in the coat starts a moment later, elsewhere, and the other way. He does what a hurt man does as one
 * who has seen it done: late, too stiffly, and then all at once.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MAN } from '../motionKinds';
import { ARM, COLLAR, HAND, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const SPINE = /^spine$/;
const CHEST = /^chest$/;
const MASK = /^mask$/;
const HAT = /^hat$/;
const CLAWS = /^(thL|thR|f[12][LR])$/;

/** What is in the coat goes about in it: the one side of it is pushed out, and then the other, and the face over it does not go with it. */
const stirs = (much: number, beats: number, more: Partial<MotionStroke> = {}): readonly MotionStroke[] => [
  { bones: SPINE, turn: [0, 0.3 * much, 0.6 * much], side: 'own', beats, ...more },
  { bones: CHEST, turn: [0, -0.4 * much, -0.85 * much], side: 'own', beats, ...more },
  { bones: HEAD, turn: [0, 0.1 * much, 0.3 * much], side: 'own', beats, ...more },
];

/** The shoulders of the coat change over: the one that was up goes down, and the other comes up. */
const changes = (much: number, more: Partial<MotionStroke> = {}): readonly MotionStroke[] => [
  { bones: COLLAR, turn: [0, 0, much], side: 'own', hold: 0.5, ...more },
  { bones: CHEST, turn: [0, 0, -0.7 * much], side: 'own', hold: 0.5, ...more },
  { bones: HEAD, turn: [0, 0, 0.8 * much], side: 'own', hold: 0.5, ...more },
];

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.5, 0.3]),
  coat: { columns: /^tail(F|FL|L|BL|B|BR|R|FR)$/, legs: /^(thigh|shin|meta|foot|toe)[LR]$/, stiff: 44, damp: 13.3, weight: 1, sway: [1.2, 0.22], stretch: 0.3 }, // (his maker hung the costume's skirts as a robe's, and did not say that they are cloth: a knee drawn up by a wound stood out through them)
  falls: /^(hand[LR]|mask|hat)$/, // (as he comes out of the costume: the mittens, the wax face, the hat)
  sets: { bone: 'clock', door: [-0.1, 0.45], far: 0.15, leaf: { bone: 'door', back: 85 } }, // the coffin-shaped clock: he comes round after who he fights as he comes out at its door
  carriage: { hips: 8, chest: 5, list: 6, sway: 0.02, bob: 0.014, arms: 11, elbow: 4 },
  breath: { every: 3.1, chest: 1.7, shoulders: 2.8, winded: 0.8 },
  gaze: { chest: 0.05, yaw: 52, up: 30, down: 30, hz: 0.5, keep: 1 }, // (all of the way its clip holds the head is left it: the mask that has come off in `phase` hangs from it still, and else rises from the floor)
  casts: {
    much: 1,
    blows: {
      zkauba_rays: [ // the key is levelled, he lies down to it with his cheek as one who has seen a rifle fired, and it kicks
        { at: 0.35, ahead: 0.018, up: -0.010, lean: 21, turn: 11, nod: 11 },
        { at: 0.84, ahead: 0.030, up: -0.014, lean: 28, turn: 19, tilt: 10, nod: 8, cock: 27 },
        { at: 1, ahead: -0.027, up: -0.010, lean: -17, turn: 6, tilt: 4, nod: -13, cock: 10, raise: 13, shake: 1 },
        { at: 1.5, ahead: -0.042, up: -0.013, lean: -23, turn: -10, tilt: -6, nod: -8, cock: -8, raise: 11, shake: 1.6 },
        { at: 2, ahead: -0.027, up: -0.010, lean: -4, turn: -17, tilt: -8, nod: 4, cock: -10, shake: 1 },
        { at: 2.4, ahead: 0.009, up: -0.004, lean: 8, nod: 8 },
      ],
      zkauba_rays_2: [ // turned with it from the one side to the other, the hips going first
        { at: 0.5, ahead: 0.012, up: -0.012, lean: 10, turn: 27, tilt: 10, nod: 8, cock: 11 },
        { at: 1, ahead: -0.027, up: -0.013, lean: -17, turn: 25, tilt: 10, nod: -10, cock: 13, raise: 11, shake: 1 },
        { at: 1.5, ahead: -0.036, up: -0.015, lean: -17, turn: 0, nod: -6, raise: 11, shake: 1.6 },
        { at: 2, ahead: -0.024, up: -0.012, lean: -4, turn: -27, tilt: -10, nod: 4, cock: -11, shake: 1 },
        { at: 2.4, ahead: 0.006, up: -0.003, lean: 6, turn: -10, nod: 6 },
      ],
    },
  },
  adds: {
    zkauba_spell: [{ from: 10, to: 36, does: [{ bones: HEAD, turn: [0, 0, 11], side: 'own', from: 0.1, hold: 0.5 }, ...stirs(8, 1, { from: 0.1 })] }, { from: 46, to: 75, does: changes(8, { hold: 0.3 }) }],
    zkauba_rays: [{ from: 12, to: 46, does: [...stirs(8, 1), { bones: HEAD, turn: [0, 0, 7], side: 'own', from: 0.1, hold: 0.6 }, { bones: ARM, turn: [-15, 0, 0], side: 'own', hold: 0.6 }] }],
    zkauba_rays_2: [{ from: 34, to: 66, does: stirs(9, 1.5) }],
    zkauba_prism: [{ from: 50, to: 89, does: [...changes(9, { from: 0.2, hold: 0.3 }), { bones: HEAD, turn: [7, 0, 0], side: 'own', to: 0.7, hold: 0.3 }] }],
    walk: [{ from: 0, to: 62, round: true, does: [{ bones: COLLAR, turn: [0, 0, 5], side: 'own' }, { bones: HEAD, turn: [0, 0, 5], side: 'own' }] }],
    run: [{ from: 0, to: 44, round: true, does: [{ bones: COLLAR, turn: [0, 0, 5], side: 'own' }, { bones: HEAD, turn: [0, 0, 5], side: 'own' }] }],
    arrive: [
      { from: 30, to: 86, does: changes(11, { from: 0.1 }) }, // his back, and a shoulder that changes places with the other
      { from: 92, to: 160, does: [...changes(-11, { from: 0.3 }), ...stirs(9, 2, { to: 0.6 })] },
      { from: 156, to: 236, does: [{ bones: HEAD, turn: [0, 0, 15], side: 'own', hold: 0.6 }, { bones: MASK, turn: [0, -7, 9], side: 'own', from: 0.3, to: 1, hold: 0.5 }, ...stirs(10, 3, { from: 0.35 })] },
      { from: 246, to: 300, does: [{ bones: TRUNK, turn: [3, 3, 0], side: 'own', hold: 0.4 }, { bones: HEAD, turn: [0, 0, -8], side: 'own', from: 0.1, hold: 0.4 }] },
      { // he holds the key up for you to see, and turns it about, and his head goes over with it
        from: 326, to: 436,
        does: [
          { bones: CHEST, turn: [-3, 7, 0], side: 'own', hold: 0.6 },
          { bones: HEAD, turn: [0, -4, 14], side: 'own', from: 0.16, to: 0.9, hold: 0.55 },
          { bones: /^handR$/, turn: [0, 26, 0], side: 'own', beats: 2, from: 0.2, to: 0.86 },
          { bones: COLLAR, turn: [0, 0, 7], side: 'own', from: 0.1, to: 0.95, hold: 0.5 },
          ...stirs(7, 4, { from: 0.25, to: 0.95 }),
        ],
      },
    ],
    phase: [ // the buzz in him rises, and he does not look as if he knew (it is done before the mitten drops: what has fallen from him still hangs from his arm)
      { from: 6, to: 48, does: [...stirs(9, 3), { bones: COLLAR, turn: [0, 0, 7], side: 'pair', from: 0.2, hold: 0.4 }] },
    ],
  },
  hurt: { // the wax face is knocked askew and a mitten puts it straight; and what wears the coat starts inside it, a moment after the coat was struck
    give: 1.2, pain: 0.85, guard: 1.2, looks: 0.2, clip: 0.6,
    own: [
      { // the neck is not a man's: the head is knocked over further than a head goes, is left there, and is jerked straight
        at: /^head$/, not: /^(mask|hat|muffler)$/, over: 1.7,
        does: [
          { bones: HEAD, turn: [-6, 4, 24], from: 0.03, to: 0.74, hold: 0.7 },
          { bones: HEAD, turn: [-3, 0, -7], from: 0.68, to: 0.84 },
          { bones: HAT, turn: [-6, 0, 13], from: 0.03, hold: 0.5 },
          { bones: CHEST, turn: [0, 0, -5], from: 0.12, to: 0.8, hold: 0.4 },
        ],
      },
      { // only the wax goes: it slides round on what is behind it, which holds dead still, and is pushed straight
        at: MASK, over: 1.8,
        does: [
          { bones: MASK, turn: [6, -26, 20], from: 0.01, to: 0.76, hold: 0.7 },
          { bones: MASK, turn: [0, 9, -6], from: 0.7, to: 0.9 },
          { bones: HEAD, turn: [-4, 0, -12], from: 0.2, to: 0.85, hold: 0.5 },
          { bones: TRUNK, turn: [-3, 4, 0], from: 0.2, to: 0.85, hold: 0.5 },
        ],
      },
      { // the hat is knocked over his eyes; he ducks after it, and it is set back
        at: HAT, over: 1.7,
        does: [
          { bones: HAT, turn: [20, 0, 20], from: 0.01, to: 0.8, hold: 0.65 },
          { bones: HEAD, turn: [13, 0, 6], from: 0.04, to: 0.7, hold: 0.4 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, 0], from: 0.04, to: 0.7, hold: 0.4 },
          { bones: COLLAR, turn: [0, 0, 8], side: 'pair', from: 0.05, to: 0.7, hold: 0.4 },
        ],
      },
      { // he draws in his neck over what is folded away under the muffler, the shoulders up about his ears
        at: /^muffler$/, over: 1.7,
        does: [
          { bones: COLLAR, turn: [0, 0, 19], side: 'pair', from: 0.03, to: 0.88, hold: 0.55 },
          { bones: HEAD, turn: [17, 0, 0], from: 0.05, to: 0.86, hold: 0.5 },
          { bones: CHEST, turn: [8, 0, 0], from: 0.03, to: 0.84, hold: 0.45 },
          { bones: HEAD, turn: [0, 9, 0], beats: 3, from: 0.3, to: 0.9 },
        ],
      },
      { // the coat caves in where it was struck; then what is in it starts, the other way, and goes about in it before it is a man's shape again
        at: /^coat$/, over: 1.8,
        does: [
          { bones: SPINE, turn: [16, 0, 0], along: true, from: 0.02, to: 0.62, hold: 0.4 },
          { bones: CHEST, turn: [-12, 0, 0], along: true, from: 0.14, to: 0.7, hold: 0.35 },
          { bones: HEAD, turn: [-14, 0, 0], along: true, from: 0.1, to: 0.7, hold: 0.35 },
          { bones: HAT, turn: [-9, 0, 5], from: 0.02, to: 0.5, hold: 0.2 },
          ...stirs(15, 2.5, { from: 0.24, to: 1 }),
        ],
      },
      { // a sleeve with too little in it: the shoulder drops out of the coat, and the other goes up
        at: /^sleeve/, over: 1.5,
        does: [
          { bones: COLLAR, turn: [0, 0, -17], side: 'struck', from: 0.02, to: 0.85, hold: 0.45 },
          { bones: COLLAR, turn: [0, 0, -13], side: 'far', from: 0.1, to: 0.9, hold: 0.45 },
          { bones: CHEST, turn: [4, 12, -15], from: 0.02, to: 0.85, hold: 0.45 },
          { bones: HEAD, turn: [0, -4, 18], from: 0.08, to: 0.8, hold: 0.45 },
        ],
      },
      { // it is not a hand: it goes round further than a hand does, and what is in the wool opens and shuts; he looks at it as if it were another's
        at: /^(mitten|claw)/, over: 1.5,
        does: [
          { bones: HAND, turn: [0, 85, 0], side: 'struck', from: 0.02, to: 0.9, hold: 0.55 },
          { bones: CLAWS, turn: [26, 0, 0], side: 'struck', beats: 4, from: 0.05 },
          { bones: CHEST, turn: [-14, -26, 13], from: 0.04, to: 0.85, hold: 0.45 },
          { bones: HEAD, turn: [6, 24, 8], from: 0.18, to: 0.9, hold: 0.5 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, 0, -0.026], from: 0.02, to: 0.8, hold: 0.4 },
        ],
      },
      { // the key: the one thing he minds about. He folds over it and turns it away from who struck
        at: /^key$/, over: 1.9,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.012, -0.03], side: 'own', from: 0.02, to: 0.85, hold: 0.5 },
          { bones: SPINE, turn: [13, -12, 0], side: 'own', from: 0.02, to: 0.85, hold: 0.55 },
          { bones: CHEST, turn: [12, -20, 0], side: 'own', from: 0.05, to: 0.88, hold: 0.55 },
          { bones: HEAD, turn: [-14, 26, 0], side: 'own', from: 0.1, to: 0.86, hold: 0.5 },
          { bones: COLLAR, turn: [0, 0, 11], side: 'pair', from: 0.05, to: 0.85, hold: 0.5 },
        ],
      },
      { // the leg gives at a joint a man has not; he goes over sideways upon it like a post, only the face stays upright, and he is late in putting out an arm
        at: /^leg/, over: 1.3,
        does: [
          { bones: SPINE, turn: [2, 0, -15], from: 0.03, to: 0.82, hold: 0.4 },
          { bones: CHEST, turn: [4, 8, -11], from: 0.1, to: 0.88, hold: 0.4 },
          { bones: HEAD, turn: [-4, 0, 26], from: 0.16, to: 0.9, hold: 0.4 },
          { bones: ARM, turn: [-12, 0, -26], side: 'far', from: 0.12, to: 0.9, hold: 0.4 },
        ],
      },
    ],
  },
  habits: [ // What wears the coat shifts in it, and the shoulders change over; the wax face slips and is jerked straight; a mitten turns further round than a hand does.
    { every: [2.5, 5.5], over: 1.7, does: [...stirs(13, 1.5), { bones: ARM, turn: [9, 0, 0], side: 'pair', beats: 1.5, from: 0.12 }, { bones: HAT, turn: [-4, 0, 6], from: 0.2 }] },
    { every: [4, 7.5], over: 2.8, does: changes(17, { hold: 0.7 }) },
    { every: [6, 12], over: 2.6, does: [{ bones: MASK, turn: [3, -14, 15], to: 0.8, hold: 0.7 }, { bones: HEAD, turn: [0, 0, 12], to: 0.8, hold: 0.7 }, { bones: HEAD, turn: [0, 8, -8], from: 0.74, hold: 0.05 }] },
    { every: [5, 10], over: 1.4, does: [{ bones: HAND, turn: [0, 65, 0], hold: 0.5 }] },
  ],
};
