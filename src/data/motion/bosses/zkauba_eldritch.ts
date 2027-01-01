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
const LOWER_CLAW = /^hand(LL|LR)$/;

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
  gaze: { chest: 0.05, yaw: 66, up: 42, down: 42, hz: 3.4 },
  lean: { start: 0.22, pace: 3, most: 7 },
  waves: [{ bones: /^snout[0-2]$/, deg: 7, every: 1.9, late: 0.2, still: 0.3 }],
  soft: [
    { bones: /^head$/, hz: 4, damp: 0.6, share: 0.16, most: 6 },
    { bones: /^hand(L|R|LL|LR)$/, hz: 4.6, damp: 0.45, share: 0.35, most: 14 },
    { bones: /^(th|f1|f2)(L|R|LL|LR)2?$/, hz: 6, damp: 0.4, share: 0.4, most: 16 },
  ],
  hurt: { // an insect's answer: one limb or another is shut up tight, like a knife, all at once; and it stays so, and nothing of him moves, before it is let out again
    give: 1.25, back: 1.4, damp: 1.2, pain: 1, guard: 0, looks: 0.6, slow: 0.8, clip: 0.3, knock: { far: 0.05, hz: 2.4, damp: 1, tilt: 4 },
    shy: [{ bones: /^snout\d$/, deg: 11, reach: 0.4 }],
    own: [
      { // he shuts up over it like a knife at that waist of his, and all four forearms are laid across it
        at: /^trunk$/, over: 1.5,
        does: [
          { bones: WAIST, turn: [14, 0, 0], along: true, from: 0.06, to: 0.9, hold: 0.6 },
          { bones: HEAD, turn: [-9, 0, 0], along: true, from: 0.08, to: 0.9, hold: 0.55 },
          pair(ARMS, [10, 0, -10], { from: 0.06, to: 0.92, hold: 0.6 }),
          pair(FORES, [-26, -34, 0], { from: 0.08, to: 0.96, hold: 0.6 }),
        ],
      },
      { // he wipes that eye, as a fly does: the head laid down to the claw, and the claw drawn over it, twice
        at: /^head$/, not: /^snout$/, over: 1.8,
        does: [
          { bones: HEAD, turn: [8, 6, -15], from: 0.1, to: 0.94, hold: 0.65 },
          { bones: UPPER, turn: [-34, 0, 12], from: 0.14, to: 0.96, hold: 0.6 },
          { bones: UPPER_FORE, turn: [-88, -12, 0], from: 0.16, to: 0.98, hold: 0.6 },
          { bones: UPPER_FORE, turn: [13, 0, 0], beats: 2, from: 0.36, to: 0.84 },
          { bones: HEAD, turn: [-4, 0, 3], beats: 2, from: 0.36, to: 0.84 },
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
      { // the arm is shut, as a mantis shuts hers, the elbow in the ribs and the claw at the shoulder, and he goes over away from it
        at: /^arm[LR]$/, over: 1.5,
        does: [
          { bones: UPPER, turn: [16, 0, -22], from: 0.12, to: 0.94, hold: 0.62 },
          { bones: UPPER_FORE, turn: [-105, 0, 0], from: 0.12, to: 0.97, hold: 0.62 },
          { bones: WAIST, turn: [3, -4, 8], from: 0.05, to: 0.9, hold: 0.55 },
          { bones: HEAD, turn: [0, 8, -12], from: 0.1, to: 0.86, hold: 0.55 },
        ],
      },
      { // flung off behind him and held there, out of your way, and the other three come forward in place of it
        at: /^fore[LR]$/, over: 1.4,
        does: [
          { bones: UPPER, turn: [54, 0, 16], from: 0.05, to: 0.92, hold: 0.62 },
          { bones: UPPER_FORE, turn: [20, 0, 0], from: 0.05, to: 0.92, hold: 0.6 },
          { bones: CHEST, turn: [3, 17, 0], from: 0.05, to: 0.88, hold: 0.58 },
          { bones: HEAD, turn: [0, -7, 0], from: 0.08, to: 0.86, hold: 0.5 },
          { bones: UPPER, turn: [-30, 0, 0], side: 'far', from: 0.14, to: 0.9, hold: 0.5 },
          pair(LOWER_FORE, [-26, 12, 0], { from: 0.18, to: 0.92, hold: 0.45 }),
        ],
      },
      { // it is brought up before his face and smelt over, back and front
        at: /^claw[LR]$/, over: 1.9,
        does: [
          { bones: UPPER, turn: [-26, 0, -6], from: 0.14, to: 0.94, hold: 0.6 },
          { bones: UPPER_FORE, turn: [-52, -18, 0], from: 0.14, to: 0.96, hold: 0.6 },
          { bones: UPPER_CLAW, turn: [0, 50, 0], beats: 1.5, from: 0.34, to: 0.9 },
          { bones: HEAD, turn: [9, 11, 6], from: 0.16, to: 0.9, hold: 0.6 },
          own(SNOUT, [-9, 0, 0], { beats: 3, from: 0.3, to: 0.88, late: 0.02 }),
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
      { // both of the lower pair are in under him at once, as they lay in the coat, and the waist is nipped in over them to that side
        at: /^armLow/, over: 1.4,
        does: [
          pair(LOWER, [30, 0, -14], { from: 0.06, to: 0.94, hold: 0.65 }),
          pair(LOWER_FORE, [-48, -46, 0], { from: 0.06, to: 0.96, hold: 0.65 }),
          { bones: WAIST, turn: [5, 0, -11], from: 0.05, to: 0.9, hold: 0.58 },
          { bones: HEAD, turn: [0, 0, 11], from: 0.1, to: 0.88, hold: 0.55 },
          { bones: COLLARS, turn: [0, 0, 11], from: 0.1, to: 0.88, hold: 0.5 },
        ],
      },
      { // it stands straight out from him, quite stiff, as if it were no more his; he looks at it from the side of his head
        at: /^foreLow/, over: 1.4,
        does: [
          { bones: LOWER, turn: [-22, 0, 44], from: 0.06, to: 0.9, hold: 0.64 },
          { bones: LOWER_FORE, turn: [8, 46, 0], from: 0.06, to: 0.92, hold: 0.62 },
          { bones: WAIST, turn: [0, -7, 4], from: 0.05, to: 0.88, hold: 0.55 },
          { bones: HEAD, turn: [7, 13, 8], from: 0.14, to: 0.86, hold: 0.55 },
        ],
      },
      { // the other of the pair has it by the wrist, and it is shaken
        at: /^clawLow/, over: 1.5,
        does: [
          pair(LOWER, [-28, 0, -8], { from: 0.08, to: 0.92, hold: 0.55 }),
          pair(LOWER_FORE, [-12, -24, 0], { from: 0.1, to: 0.94, hold: 0.55 }),
          pair(LOWER_FORE, [14, 0, 0], { beats: 4, from: 0.26, to: 0.9 }),
          { bones: HEAD, turn: [13, 3, 0], from: 0.12, to: 0.88, hold: 0.55 },
          { bones: CHEST, turn: [6, 4, 0], from: 0.06, to: 0.88, hold: 0.5 },
        ],
      },
      { // what has six limbs can spare one: he is down on his lower claws in place of it, and the face stays up at you
        at: /^leg/, over: 1.5,
        does: [
          goes([0, -0.035, 0], { from: 0.05, to: 0.9, hold: 0.6 }),
          { bones: WAIST, turn: [15, 0, -5], from: 0.05, to: 0.9, hold: 0.62 },
          { bones: CHEST, turn: [10, 0, -4], from: 0.06, to: 0.9, hold: 0.62 },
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
      does: [{ bones: HEAD, turn: [0, 5, 15], hold: 0.8 }, { bones: CHEST, turn: [0, 4, -4], from: 0.03, hold: 0.75 }],
    },
    { // he wipes his snout, as a fly does: it is bowed to a lower claw and drawn through it
      every: [7, 14], over: 2.5,
      does: [
        own(HEAD, [11, 4, -4], { hold: 0.66 }),
        own(SNOUT, [-9, 4, 0], { from: 0.06, hold: 0.6 }),
        own(/^armLL$/, [-44, 0, 0], { from: 0.03, hold: 0.62 }),
        own(/^foreLL$/, [-72, -22, 0], { from: 0.06, hold: 0.58 }),
        own(/^foreLL$/, [20, 0, 0], { beats: 2, from: 0.26, to: 0.84 }),
        own(SNOUT, [6, 0, 0], { beats: 2, from: 0.3, to: 0.88 }),
      ],
    },
    { // the key is turned over under his eye, and smelt
      every: [6, 13], over: 2.8,
      does: [
        own(/^armR$/, [-18, 0, 0], { hold: 0.68 }),
        own(/^foreR$/, [-34, 0, 0], { from: 0.04, hold: 0.64 }),
        own(/^handR$/, [0, 48, 0], { beats: 2, from: 0.22, to: 0.88 }),
        own(HEAD, [7, -11, 7], { from: 0.08, to: 0.94, hold: 0.64 }),
        own(SNOUT, [-7, -4, 0], { beats: 2, from: 0.24, to: 0.9, late: 0.03 }),
      ],
    },
    { // the bholes: he stops, and bends, and hearkens to what is under the floor, the lower claws spread over it; and is up again at once
      every: [11, 20], over: 3.2,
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
