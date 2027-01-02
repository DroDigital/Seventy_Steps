/**
 * Out of the costume: "rugose, partly squamous, and curiously articulated in a fashion mainly insect-like yet not without a caricaturish
 * resemblance to the human outline". He is low and quick and his body goes level; he does a thing all at once, and then nothing of him moves
 * but the snout. Four claws, each about its own business: one has the Silver Key, one wipes an eye, two are folded till they are wanted. What
 * is under the ground he minds more than you: his duties were "in weaving spells to keep the frightful bholes in their burrows".
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MAN } from '../motionKinds';
import { arms, HEAD, legs } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const WAIST = /^(spine|waist)$/; // (he has a joint more there than a man)
const CHEST = /^chest$/;
const SNOUT = /^snout[0-4]$/;
const JAW = /^jaw$/;
const COLLARS = /^clav[LR]$/; // the upper pair's
const ARMS = /^arm(L|R|LL|LR)$/; // all four
const FORES = /^fore(L|R|LL|LR)$/;
const CLAWS = /^hand(L|R|LL|LR)$/;
const UPPER = /^arm[LR]$/;
const UPPER_FORE = /^fore[LR]$/;
const UPPER_CLAW = /^hand[LR]$/;
const LOWER = /^arm(LL|LR)$/;
const LOWER_FORE = /^fore(LL|LR)$/;

const own = (bones: RegExp, turn: MotionStroke['turn'], more: Partial<MotionStroke> = {}): MotionStroke => ({ bones, turn, side: 'own', ...more });
const pair = (bones: RegExp, turn: MotionStroke['turn'], more: Partial<MotionStroke> = {}): MotionStroke => ({ bones, turn, side: 'pair', ...more });
/** His hips carried so far (shares of his height: aside, up, ahead), his feet staying where they stand. */
const goes = (move: readonly [number, number, number], more: Partial<MotionStroke> = {}): MotionStroke => ({ bones: HIPS, turn: [0, 0, 0], move, side: 'own', ...more });

/** "Buzzing, alien throat-organs": it goes through the whole of him, the claws rattling with it. */
const buzzes = (much: number, beats: number, more: Partial<MotionStroke> = {}): readonly MotionStroke[] => [
  own(JAW, [1.6 * much, 0, 0], { beats, ...more }),
  own(CHEST, [0, 0.5 * much, 0], { beats, ...more }),
  own(CLAWS, [1.5 * much, 0, 0.8 * much], { beats, ...more }),
];

/** How he goes, once round with his steps: the face put out ahead at each of them, where it waits for the rest of him; the back laid from side to side; and the lower pair pawing the air by turns, as if they would be walked on too. */
const scuttles = (much: number): readonly MotionStroke[] => [
  own(HEAD, [5 * much, 0, 0], { beats: 2 }),
  own(CHEST, [0, 6 * much, 3.5 * much], { beats: 1 }),
  own(HEAD, [0, -2.5 * much, -2 * much], { beats: 1 }),
  own(/^armLL$/, [-15 * much, 0, 0], { beats: 1 }),
  own(/^foreLL$/, [-18 * much, 0, 0], { beats: 1, from: 0.12, to: 1.12 }),
  own(/^armLR$/, [15 * much, 0, 0], { beats: 1 }),
  own(/^foreLR$/, [18 * much, 0, 0], { beats: 1, from: 0.12, to: 1.12 }),
  own(/^armL$/, [13 * much, 0, 0], { beats: 1, from: 0.05, to: 1.05 }),
  pair(LOWER_FORE, [-9, 0, 0]), // (each goes up with the knee under it, and is carried clear of that)
];

export const MOTION: Motion = {
  ...MAN,
  rig: {
    hips: 'hips', trunk: ['spine', 'waist', 'chest'], neck: ['neck'], head: 'head',
    arms: [...arms('clav*', 'arm*', 'fore*', 'hand*', [0.3, 0.2]), ...arms('clavL*', 'armL*', 'foreL*', 'handL*', [0, 0])], legs: legs('foot*', 'thigh*', 'foot*'),
  },
  steps: { turn: { hips: 0.5, chest: 0.12, feet: 0.55 }, stride: [0.7, 1.3], lift: 0.12, quick: 0.65 },
  sets: { bone: 'clock', door: [-0.1, 0.45], far: 0.15, leaf: { bone: 'door', back: 85 } }, // the coffin-shaped clock, as in the costume
  carriage: { hips: 5, chest: 4, list: 2.5, sway: 0.008, bob: 0.004, arms: 8, elbow: 4 },
  breath: { every: 1.5, chest: 1.1, shoulders: 1, belly: 2.2, winded: 1 }, // it is the belly that goes in and out, as an insect's does
  shift: { every: [2.4, 6], over: 0.26, far: 0.02, list: 3, turn: 3 }, // he does not sway from foot to foot: he stands so, and then otherwise
  gaze: { chest: 0.05, yaw: 66, up: 42, down: 42, hz: 3.4, throws: 1 },
  lean: { start: 0.22, pace: 3, most: 7 },
  waves: [{ bones: /^snout[0-2]$/, deg: 7, every: 1.9, late: 0.2, still: 0.3 }],
  soft: [
    { bones: /^head$/, hz: 4, damp: 0.6, share: 0.16, most: 6 },
    { bones: /^hand(L|R|LL|LR)$/, hz: 4.6, damp: 0.45, share: 0.35, most: 14 },
    { bones: /^(th|f1|f2)(L|R|LL|LR)2?$/, hz: 6, damp: 0.4, share: 0.4, most: 16 },
  ],
  casts: {
    much: 1,
    blows: {
      zkauba_rays: [ // he lies down along the key till his eye is on it, and is as still as a mantis is; and it kicks all of him back from the waist
        { at: 0.4, ahead: -0.012, up: -0.02, lean: 4, turn: 10, raise: 4 },
        { at: 0.84, ahead: 0.02, up: -0.05, lean: 15, turn: 20, tilt: 6, nod: 4, cock: 12, raise: 9 },
        { at: 1, ahead: -0.02, up: -0.035, lean: -12, turn: 10, nod: -12, raise: 13, shake: 1.2 },
        { at: 2, ahead: -0.034, up: -0.03, lean: -14, turn: -4, nod: -8, raise: 11, shake: 1.4 },
        { at: 2.5, ahead: 0, up: -0.01, lean: 4, nod: 4 },
      ],
      zkauba_rays_2: [ // drawn up on the key as far as he goes, and down after it with the whole of his back
        { at: 0.6, ahead: -0.02, up: 0.008, lean: -11, turn: -20, tilt: -5, nod: -6, raise: 10 },
        { at: 0.84, ahead: -0.016, up: 0, lean: -7, turn: -18, nod: -4, raise: 9 },
        { at: 1, ahead: 0.02, up: -0.04, lean: 12, turn: 14, nod: 4, shake: 0.8 },
        { at: 2, ahead: 0.034, up: -0.06, lean: 20, turn: 26, tilt: 8, nod: 2, cock: 10, shake: 1 },
        { at: 2.45, ahead: 0.01, up: -0.02, lean: 7, turn: 9, cock: 6 },
      ],
    },
  },
  aside: [ // all of it at once: he is down, every limb he has is thrown off to where he was, and it is over
    own(WAIST, [10, 0, 0], { to: 0.5, hold: 0.3 }), { bones: CHEST, turn: [0, 0, -9], to: 0.6, hold: 0.3 }, { bones: HEAD, turn: [-10, 0, 8], from: 0.05, to: 0.7, hold: 0.3 },
    { bones: ARMS, turn: [0, 0, -34], side: 'far', from: 0.04, to: 0.62, hold: 0.3 }, { bones: ARMS, turn: [14, 0, -10], from: 0.04, to: 0.6, hold: 0.3 },
    pair(FORES, [24, 0, 0], { from: 0.08, to: 0.66, hold: 0.25 }), pair(FORES, [-22, 0, 0], { from: 0.6, hold: 0.3 }),
  ],
  adds: {
    walk: [{ from: 0, to: 40, round: true, does: scuttles(1) }],
    run: [{ from: 0, to: 30, round: true, does: [...scuttles(1.3), own(WAIST, [6, 0, 0]), own(HEAD, [-5, 0, 0])] }], // (and lower, the quicker he goes)
    zkauba_rays: [
      { // he lies down along the key till his eye is on it, the lower claws feeling for what it is to be turned in; and comes up off it as it goes off
        from: 14, to: 48,
        does: [
          goes([0, -0.035, 0], { hold: 0.5 }), own(WAIST, [6, -3, 0], { hold: 0.5 }), own(CHEST, [6, -7, 0], { from: 0.04, hold: 0.48 }), own(ARMS, [-18, 13, 0], { from: 0.02, hold: 0.49 }),
          own(HEAD, [4, -4, 12], { from: 0.1, hold: 0.5 }), own(/^foreLL$/, [-36, 0, 0], { beats: 2.5, to: 0.86 }), own(/^foreLR$/, [-36, 0, 0], { beats: 2.5, from: 0.12, to: 0.98 }),
        ],
      },
    ],
    zkauba_rays_2: [
      { from: 2, to: 24, does: [pair(LOWER, [-12, 0, 18], { hold: 0.5 }), pair(LOWER_FORE, [-24, 0, 0], { from: 0.1, hold: 0.45 }), own(HEAD, [-6, 0, -6], { from: 0.08, hold: 0.5 })] },
      { from: 38, to: 69, does: [own(HEAD, [0, 6, 13], { to: 0.9, hold: 0.55 }), own(/^foreL$/, [-20, 0, 0], { from: 0.12, hold: 0.4 }), own(/^armLL$/, [-16, 0, 0], { from: 0.25, hold: 0.3 }), own(SNOUT, [-7, 0, 0], { beats: 2, from: 0.2 })] },
    ],
    zkauba_fan: [
      { from: 20, to: 43, does: [...buzzes(4, 4), own(CHEST, [0, 9, 5], { beats: 1 }), own(HEAD, [0, -6, -5], { beats: 1, from: 0.08 })] }, // shut up over what he has gathered, and it shakes him
      { // and the four of them are folded up again one by one
        from: 54, to: 85,
        does: [
          own(/^foreR$/, [-30, 0, 0], { to: 0.6, hold: 0.35 }), own(/^foreLL$/, [-34, 0, 0], { from: 0.14, to: 0.72, hold: 0.35 }), own(/^foreL$/, [-38, 0, 0], { from: 0.28, to: 0.86, hold: 0.35 }),
          own(/^foreLR$/, [-34, 0, 0], { from: 0.42, hold: 0.35 }), own(HEAD, [3, -7, -12], { from: 0.1, hold: 0.5 }), own(WAIST, [6, 0, 0], { to: 0.8, hold: 0.3 }),
        ],
      },
    ],
    zkauba_sweep: [
      { from: 10, to: 44, does: [own(CHEST, [-3, -12, 0], { hold: 0.5 }), own(HEAD, [0, 6, 8], { from: 0.08, hold: 0.5 }), pair(LOWER_FORE, [-26, 14, 0], { from: 0.2, hold: 0.45 })] }, // wound back from the way it will go
      { from: 96, to: 125, does: [own(HEAD, [0, 9, -12], { to: 0.85, hold: 0.5 }), own(CHEST, [5, -9, 0], { from: 0.08, hold: 0.35 }), pair(LOWER_FORE, [-24, 0, 0], { from: 0.2, hold: 0.35 })] },
    ],
    zkauba_suns: [
      { from: 20, to: 43, does: [own(CHEST, [-4, 8, 4], { beats: 1 }), own(UPPER_CLAW, [0, 26, 0], { beats: 2 }), own(SNOUT, [-9, 0, 0], { hold: 0.5, late: 0.03 }), pair(LOWER, [0, 0, 16], { from: 0.1, hold: 0.5 })] }, // he feels about for them over his head
      { // and has them down, hand under hand, one after another
        from: 54, to: 95,
        does: [
          own(/^foreLL$/, [30, 0, 0], { beats: 2, to: 0.9 }), own(/^foreLR$/, [-30, 0, 0], { beats: 2, to: 0.9 }), own(/^armL$/, [-20, 0, 0], { beats: 2, from: 0.06, to: 0.94 }), own(/^armR$/, [20, 0, 0], { beats: 2, from: 0.06, to: 0.94 }),
          own(CHEST, [0, 10, 0], { beats: 2, to: 0.9 }), own(HEAD, [0, -5, 9], { from: 0.2, hold: 0.55 }),
        ],
      },
    ],
    zkauba_hands: [{ from: 57, to: 80, does: [own(HEAD, [0, 7, 14], { hold: 0.5 }), own(/^foreL$/, [-22, 0, 0], { from: 0.1, hold: 0.35 }), pair(LOWER_FORE, [-26, 0, 0], { from: 0.2, hold: 0.35 })] }],
    stagger: [{ from: 10, to: 34, does: [own(HEAD, [0, 12, 0], { beats: 2, from: 0.16 }), own(SNOUT, [-9, 0, 0], { from: 0.1, hold: 0.4, late: 0.03 })] }],
    zkauba_unmask: [
      { from: 104, to: 126, does: [...buzzes(6, 4), pair(LOWER, [0, 0, 26], { from: 0.1, hold: 0.5 })] }, // what has been folded in a coat is stretched
      { from: 124, to: 152, does: [own(HEAD, [0, 5, 14], { hold: 0.6 }), own(/^armL$/, [14, 0, 26], { hold: 0.45 }), own(/^foreL$/, [38, 0, 0], { from: 0.06, hold: 0.4 }), own(WAIST, [0, 0, -5], { hold: 0.4 })] },
      { from: 154, to: 188, does: [own(HEAD, [0, -4, -13], { hold: 0.65 }), own(SNOUT, [-8, 5, 0], { beats: 2, from: 0.1, late: 0.03 }), own(/^foreLL$/, [-24, 0, 0], { from: 0.1, to: 0.7, hold: 0.3 }), own(/^foreLR$/, [-24, 0, 0], { from: 0.35, hold: 0.3 })] },
    ],
    death: [{ from: 22, to: 50, does: [own(HEAD, [-3, 9, 12], { hold: 0.55 }), own(SNOUT, [-9, 0, 0], { beats: 2, from: 0.1, late: 0.03 })] }],
  },
  falls: /^key$/, // (as he dies: the silver key)
  hurt: { // an insect's answer: one limb or another is shut up tight, like a knife, all at once; and it stays so, and nothing of him moves, before it is let out again
    give: 1.6, back: 1.4, damp: 1.2, pain: 1, guard: 0, looks: 0.6, slow: 0.8, clip: 0.3, knock: { far: 0.06, hz: 2.4, damp: 1, tilt: 5 },
    shy: [{ bones: /^snout\d$/, deg: 11, reach: 0.4 }],
    own: [
      { // he shuts up over it like a knife at that waist of his, and all four forearms are laid across it; struck in the back he is bent the other way, and they fly open
        at: /^trunk$/, over: 1.4,
        does: [
          goes([0, -0.03, -0.045], { along: true, to: 0.86, hold: 0.5 }),
          { bones: WAIST, turn: [21, 0, 0], along: true, from: 0.02, to: 0.9, hold: 0.52 },
          { bones: HEAD, turn: [-20, 0, 0], along: true, from: 0.06, to: 0.9, hold: 0.5 },
          pair(ARMS, [10, 0, -10], { along: true, from: 0.03, to: 0.92, hold: 0.52 }),
          pair(FORES, [-34, -40, 0], { along: true, from: 0.05, to: 0.96, hold: 0.52 }),
        ],
      },
      { // he wipes that eye, as a fly does: the head laid down to the claw, and the claw drawn over it, twice
        at: /^head$/, not: /^snout$/, over: 1.8,
        does: [
          { bones: HEAD, turn: [3, 6, -18], from: 0.1, to: 0.94, hold: 0.65 },
          { bones: UPPER, turn: [-24, 0, 0], from: 0.12, to: 0.96, hold: 0.6 },
          { bones: UPPER_FORE, turn: [-31, -20, 0], from: 0.14, to: 0.98, hold: 0.6 },
          { bones: UPPER_FORE, turn: [13, 0, 0], beats: 2, from: 0.44, to: 0.9 },
          { bones: HEAD, turn: [-4, 0, 3], beats: 2, from: 0.44, to: 0.9 },
          goes([0, -0.03, 0], { from: 0.04, to: 0.9, hold: 0.55 }),
          { bones: WAIST, turn: [6, 0, -8], from: 0.05, to: 0.9, hold: 0.55 },
          pair(LOWER, [-10, 0, 40], { from: 0.03, to: 0.5, hold: 0.25 }), // (the two that have no part in it go out for his balance)
        ],
      },
      { // the tenderest thing he has: it is rolled up to the root, the face flung up and away from you, and the lower claws shut before it
        at: /^snout$/, over: 1.9,
        does: [
          own(SNOUT, [34, 0, 0], { from: 0.01, to: 0.97, hold: 0.7, late: 0.012 }),
          { bones: HEAD, turn: [-13, -19, 9], from: 0.03, to: 0.9, hold: 0.6 },
          { bones: CHEST, turn: [-7, -12, 0], from: 0.05, to: 0.88, hold: 0.55 },
          pair(LOWER, [-38, 0, 0], { from: 0.1, to: 0.9, hold: 0.6 }),
          pair(LOWER_FORE, [-62, 0, 0], { from: 0.12, to: 0.94, hold: 0.6 }),
        ],
      },
      { // the arm is shut, as a mantis shuts hers, the elbow back past the ribs and the claw in the armpit; he goes over away from it, and the other three are thrown out wide on that side to hold him up
        at: /^arm[LR]$/, over: 1.4,
        does: [
          { bones: COLLARS, turn: [0, 0, 17], from: 0.03, to: 0.92, hold: 0.5 },
          { bones: UPPER, turn: [34, 0, -16], from: 0.05, to: 0.94, hold: 0.52 },
          { bones: UPPER_FORE, turn: [-88, -20, 0], from: 0.05, to: 0.97, hold: 0.52 },
          goes([-0.035, -0.02, 0], { side: 'struck', to: 0.88, hold: 0.45 }),
          { bones: WAIST, turn: [3, -6, 11], from: 0.02, to: 0.9, hold: 0.45 },
          { bones: HEAD, turn: [0, 14, -18], from: 0.08, to: 0.86, hold: 0.45 },
          { bones: UPPER, turn: [-34, 0, -64], side: 'far', from: 0.03, to: 0.7, hold: 0.3 },
          { bones: UPPER_FORE, turn: [34, 0, 0], side: 'far', from: 0.05, to: 0.74, hold: 0.3 },
          { bones: LOWER, turn: [-14, 0, -52], side: 'far', from: 0.05, to: 0.78, hold: 0.3 },
          { bones: LOWER_FORE, turn: [22, 0, 0], side: 'far', from: 0.07, to: 0.82, hold: 0.3 },
        ],
      },
      { // snatched off behind him and shaken there like a thing that has been burnt; and then it is taken in to his breast, and the two below are shut on it
        at: /^fore[LR]$/, over: 1.4,
        does: [
          { bones: UPPER, turn: [58, 0, 24], to: 0.5, hold: 0.45 },
          { bones: UPPER_FORE, turn: [22, 0, 0], to: 0.48, hold: 0.45 },
          { bones: UPPER_FORE, turn: [26, 0, 16], beats: 2.5, from: 0.1, to: 0.46 },
          { bones: CHEST, turn: [0, 24, 0], to: 0.5, hold: 0.45 },
          { bones: HEAD, turn: [0, 12, -10], from: 0.04, to: 0.5, hold: 0.45 },
          { bones: UPPER, turn: [-14, 0, -12], from: 0.4, to: 0.95, hold: 0.45 },
          { bones: UPPER_FORE, turn: [-58, -34, 0], from: 0.4, to: 0.97, hold: 0.45 },
          { bones: WAIST, turn: [9, 4, 0], from: 0.38, to: 0.94, hold: 0.45 },
          { bones: HEAD, turn: [16, 12, 0], from: 0.42, to: 0.94, hold: 0.45 },
          pair(LOWER, [-34, 0, -6], { from: 0.42, to: 0.95, hold: 0.4 }),
          pair(LOWER_FORE, [-52, -26, 0], { from: 0.44, to: 0.97, hold: 0.4 }),
        ],
      },
      { // it is brought up before his face, the elbow out, and smelt over, back and front, all of him hunched about it
        at: /^clawL$/, over: 1.7,
        does: [
          goes([0, -0.035, -0.02], { from: 0.04, to: 0.9, hold: 0.55 }),
          { bones: WAIST, turn: [9, 5, 0], from: 0.05, to: 0.9, hold: 0.55 },
          { bones: UPPER, turn: [-10, 0, 26], from: 0.06, to: 0.94, hold: 0.55 },
          { bones: UPPER_FORE, turn: [-40, -34, 0], from: 0.08, to: 0.96, hold: 0.55 },
          { bones: UPPER_CLAW, turn: [0, 50, 0], beats: 1.5, from: 0.3, to: 0.9 },
          { bones: HEAD, turn: [14, 16, 12], from: 0.1, to: 0.9, hold: 0.55 },
          own(SNOUT, [-13, 0, 0], { beats: 3, from: 0.26, to: 0.88, late: 0.02 }),
          pair(LOWER, [0, 0, 24], { from: 0.05, to: 0.88, hold: 0.5 }),
        ],
      },
      { // that one has the key in it: it is held up to his eye, and he makes sure of it
        at: /^clawR$/, over: 1.9,
        does: [
          own(/^armR$/, [-13, 0, 6], { from: 0.12, to: 0.94, hold: 0.62 }),
          own(/^foreR$/, [-20, 9, 0], { from: 0.12, to: 0.96, hold: 0.62 }),
          own(UPPER_CLAW, [0, -55, 0], { beats: 1.5, from: 0.34, to: 0.9 }),
          own(HEAD, [6, -13, -9], { from: 0.14, to: 0.9, hold: 0.62 }),
          own(CHEST, [3, -10, 0], { from: 0.06, to: 0.88, hold: 0.55 }),
          { bones: UPPER, turn: [-18, 0, -12], side: 'far', from: 0.2, to: 0.9, hold: 0.5 },
        ],
      },
      { // "his right upper claw": he may be cut anywhere but there. All of him goes round the key, his back to you, and three claws shut on it
        at: /^key$/, over: 1.8,
        does: [
          own(WAIST, [7, 11, 0], { from: 0.04, to: 0.88, hold: 0.62 }),
          own(CHEST, [9, 20, 0], { from: 0.05, to: 0.9, hold: 0.62 }),
          own(HEAD, [2, -15, 0], { from: 0.1, to: 0.86, hold: 0.55 }),
          own(/^armL$/, [-26, 0, -14], { from: 0.08, to: 0.92, hold: 0.6 }),
          own(/^foreL$/, [-40, -40, 0], { from: 0.1, to: 0.95, hold: 0.6 }),
          pair(LOWER_FORE, [-44, -16, 0], { from: 0.12, to: 0.95, hold: 0.6 }),
          goes([0, -0.02, -0.03], { from: 0.04, to: 0.88, hold: 0.55 }),
        ],
      },
      { // both of the lower pair are in under him at once, as they lay in the coat, the waist nipped in over them to that side; and the upper two are up over his head, open at you, as a scorpion's are
        at: /^armLow/, over: 1.4,
        does: [
          pair(LOWER, [30, 0, -14], { from: 0.03, to: 0.94, hold: 0.55 }),
          pair(LOWER_FORE, [-48, -46, 0], { from: 0.03, to: 0.96, hold: 0.55 }),
          goes([-0.02, -0.035, -0.03], { side: 'struck', to: 0.9, hold: 0.5 }),
          { bones: WAIST, turn: [6, 0, -13], from: 0.02, to: 0.9, hold: 0.5 },
          { bones: HEAD, turn: [-6, 0, 20], from: 0.06, to: 0.88, hold: 0.5 },
          pair(COLLARS, [0, 0, 16], { from: 0.05, to: 0.86, hold: 0.45 }),
          pair(UPPER, [-58, 0, 42], { from: 0.05, to: 0.84, hold: 0.45 }),
          pair(UPPER_FORE, [-16, 0, 0], { from: 0.08, to: 0.88, hold: 0.45 }),
          pair(UPPER_CLAW, [-30, 0, 0], { beats: 2, from: 0.2, to: 0.8 }),
        ],
      },
      { // it stands straight out from him, quite stiff, as if it were no more his; the arm over it is lifted out of its way, and he leans off and looks at it from the side of his head
        at: /^foreLow/, over: 1.4,
        does: [
          { bones: LOWER, turn: [-14, 0, 86], from: 0.02, to: 0.9, hold: 0.55 },
          { bones: LOWER_FORE, turn: [30, 40, 0], from: 0.03, to: 0.92, hold: 0.55 },
          { bones: UPPER, turn: [-16, 0, 66], from: 0.04, to: 0.88, hold: 0.5 },
          { bones: UPPER_FORE, turn: [34, 0, 0], from: 0.06, to: 0.9, hold: 0.5 },
          goes([-0.035, -0.01, 0], { side: 'struck', to: 0.88, hold: 0.5 }),
          { bones: WAIST, turn: [0, -9, 10], from: 0.03, to: 0.88, hold: 0.5 },
          { bones: HEAD, turn: [9, 24, -14], from: 0.1, to: 0.86, hold: 0.5 },
        ],
      },
      { // the other of the pair has it by the wrist, and it is shaken; he is bent double over the two of them, and his elbows stand up behind him
        at: /^clawLow/, over: 1.5,
        does: [
          pair(LOWER, [-28, 0, -8], { from: 0.05, to: 0.92, hold: 0.5 }),
          pair(LOWER_FORE, [-12, -24, 0], { from: 0.06, to: 0.94, hold: 0.5 }),
          pair(LOWER_FORE, [20, 0, 0], { beats: 4, from: 0.22, to: 0.9 }),
          goes([0, -0.05, -0.05], { from: 0.02, to: 0.88, hold: 0.5 }),
          { bones: WAIST, turn: [19, 0, 0], from: 0.03, to: 0.9, hold: 0.5 },
          { bones: CHEST, turn: [10, 5, 0], from: 0.04, to: 0.88, hold: 0.5 },
          { bones: HEAD, turn: [4, 3, 0], from: 0.08, to: 0.88, hold: 0.5 },
          { bones: HEAD, turn: [3, 4, 0], beats: 4, from: 0.24, to: 0.9 },
          pair(UPPER, [44, 0, 22], { from: 0.04, to: 0.88, hold: 0.48 }),
          pair(UPPER_FORE, [-30, 0, 0], { from: 0.06, to: 0.9, hold: 0.48 }),
        ],
      },
      { // what has six limbs can spare one: he is down on his lower claws in place of it, and the face stays up at you
        at: /^leg/, over: 1.5,
        does: [
          goes([0, -0.025, 0], { from: 0.05, to: 0.9, hold: 0.6 }),
          { bones: WAIST, turn: [11, 0, -5], from: 0.05, to: 0.9, hold: 0.62 },
          { bones: CHEST, turn: [8, 0, -4], from: 0.06, to: 0.9, hold: 0.62 },
          { bones: HEAD, turn: [-15, 0, 4], from: 0.08, to: 0.9, hold: 0.58 },
          pair(LOWER, [-6, 0, 12], { from: 0.05, to: 0.92, hold: 0.62 }),
          pair(LOWER_FORE, [44, 0, 0], { from: 0.05, to: 0.94, hold: 0.62 }),
          { bones: UPPER, turn: [-10, 0, -34], side: 'far', from: 0.08, to: 0.9, hold: 0.55 },
        ],
      },
    ],
  },
  habits: [
    { // the snout casts about, and the head goes a little after it
      every: [1.6, 3.6], over: 1.5,
      does: [own(/^snout[0-3]$/, [-5, 13, 0], { beats: 1.5, late: 0.04 }), own(HEAD, [0, 4, 0], { beats: 1.5, from: 0.1 })],
    },
    { // the head is laid over, all at once, and stays so
      every: [3, 7], over: 1.7,
      does: [{ bones: HEAD, turn: [0, 5, 18], hold: 0.8 }, { bones: CHEST, turn: [0, 4, -4], from: 0.03, hold: 0.75 }],
    },
    { // he wipes his snout, as a fly does: it is bowed to a lower claw and drawn through it
      every: [5, 11], over: 2.5,
      does: [
        own(HEAD, [12, 4, -4], { hold: 0.66 }),
        own(SNOUT, [-9, 4, 0], { from: 0.06, hold: 0.6 }),
        own(/^armLL$/, [-62, 0, 0], { from: 0.03, hold: 0.62 }),
        own(/^foreLL$/, [4, -8, 0], { from: 0.06, hold: 0.58 }),
        own(/^foreLL$/, [20, 0, 0], { beats: 2, from: 0.26, to: 0.84 }),
        own(SNOUT, [6, 0, 0], { beats: 2, from: 0.3, to: 0.88 }),
      ],
    },
    { // the key is turned over under his eye, and smelt
      every: [5, 11], over: 2.8,
      does: [
        own(/^armR$/, [-18, 0, 0], { hold: 0.68 }),
        own(/^foreR$/, [-34, 0, 0], { from: 0.04, hold: 0.64 }),
        own(/^handR$/, [0, 48, 0], { beats: 2, from: 0.22, to: 0.88 }),
        own(HEAD, [7, -11, 7], { from: 0.08, to: 0.94, hold: 0.64 }),
        own(SNOUT, [-7, -4, 0], { beats: 2, from: 0.24, to: 0.9, late: 0.03 }),
      ],
    },
    { // the bholes: he stops, and bends, and hearkens to what is under the floor, the lower claws spread over it; and is up again at once
      every: [8, 16], over: 3.2,
      does: [
        goes([0, -0.03, 0], { hold: 0.78 }),
        own(WAIST, [8, 0, 0], { hold: 0.78 }),
        own(CHEST, [8, 6, 0], { from: 0.02, hold: 0.76 }),
        own(HEAD, [7, 4, 15], { from: 0.05, hold: 0.74 }),
        own(SNOUT, [-5, 0, 0], { beats: 4, from: 0.2, to: 0.9, late: 0.02 }),
        pair(LOWER, [0, 0, 24], { from: 0.03, hold: 0.74 }),
        pair(LOWER_FORE, [36, 20, 0], { from: 0.05, hold: 0.7 }),
      ],
    },
    { // and he rattles
      every: [5, 11], over: 1,
      does: [own(HEAD, [-7, 0, 0], { hold: 0.5 }), own(SNOUT, [-10, 0, 0], { from: 0.05, hold: 0.45, late: 0.02 }), ...buzzes(6, 8)],
    },
  ],
};
