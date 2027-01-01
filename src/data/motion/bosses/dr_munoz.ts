/**
 * "I could not even perceive that he breathed": he has been dead for eighteen years, and his chest does not move. He stands as a physician of
 * the old school does at a bedside, his hands before him and two fingers of the left on the right wrist: it is his own pulse he feels for, and it
 * is never there. Cold, he is exact, and stiff in every joint; what a blow puts out of its place he sets again with his own hand, as he would a
 * patient's. Once the pump has failed he thaws: his arms hang off him, and all that is struck sinks until his will fetches it up.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { FINGERS, MAN } from '../motionKinds';
import { ARM, COLLAR, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion, MotionAdd, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const JAW = /^jaw$/;
const [ARML, FOREL, HANDL] = [/^armL$/, /^foreL$/, /^handL$/];
const [ARMR, FORER, HANDR] = [/^armR$/, /^foreR$/, /^handR$/];

/** The right forearm across his waist, and the left over it, two fingers on its wrist. */
const WRIST: readonly MotionStroke[] = [
  { bones: ARMR, turn: [-26, 11, 28], side: 'own' },
  { bones: FORER, turn: [-15, 5, 26], side: 'own' },
  { bones: HANDR, turn: [2, 31, 7], side: 'own' },
];
const FINGERS_ON_IT: readonly MotionStroke[] = [
  { bones: ARML, turn: [-26, -13, -5], side: 'own' },
  { bones: FOREL, turn: [-59, -33, 4], side: 'own' },
  { bones: HANDL, turn: [1, -31, 21], side: 'own' },
];
const FOLDED = [...WRIST, ...FINGERS_ON_IT];

/** What an act does with his hands is its own: it is played over the loop he stands in, and what is left of that under it (`HOLD.act`) is taken off again. */
const freed = (hold: number): MotionStroke[] => FOLDED.map(({ bones, turn: [x, y, z] }) => ({ bones, turn: [-0.65 * x, -0.65 * y, -0.65 * z], side: 'own', hold }));

/** In what loop `long` frames round his hands are so, and what that loop swings each arm by taken off again. */
const folded = (long: number, right: number, left: number): MotionAdd => ({
  from: 0, to: long, round: true,
  does: [
    ...FOLDED,
    { bones: ARMR, turn: [right, 0, 0], side: 'own', beats: 1, from: -0.25, to: 0.75 },
    { bones: ARML, turn: [-left, 0, 0], side: 'own', beats: 1, from: -0.25, to: 0.75 },
  ],
});

export const MOTION: Motion = {
  ...MAN,
  skin: [{ of: /^(thigh|tail)/, not: /^f\d/ }], // (its maker hung his coat in part on his fingers)
  rig: man([0.8, 0.9]),
  carriage: { hips: 4.5, chest: 3, list: 2.5, sway: 0.01, bob: 0.008, arms: 0, elbow: 0 },
  breath: null,
  shift: { every: [5, 10], over: 2, far: 0.018, list: 2.2, turn: 1.8 },
  gaze: { chest: 0.1, yaw: 58, up: 36, down: 34, hz: 1.1 },
  lean: { start: 0.25, pace: 2, most: 6 },
  still: { share: 0.95, why: 'he has been dead for eighteen years: he does not breathe, and what else he does he does with care' },
  soft: [ // cold joints: they come after stiffly, and do not swing
    { bones: /^head$/, hz: 2.6, damp: 0.9, share: 0.12, most: 5 },
    { bones: /^hand[LR]$/, hz: 4, damp: 0.8, share: 0.2, most: 8 },
    { bones: FINGERS, hz: 5, damp: 0.6, share: 0.25, most: 9 },
  ],
  adds: {
    idle: [
      { from: 0, to: 360, round: true, does: FINGERS_ON_IT },
      { from: 214, to: 512, does: WRIST.map((s) => ({ ...s, hold: 0.9 })) }, // the right one leaves its place only to see to his glasses, and goes back to it
      { // the pince-nez is set with two fingers and the elbow at his side, and he bows his head a hair to them
        from: 154, to: 216,
        does: [
          { bones: ARMR, turn: [62, 9, 27], side: 'own', hold: 0.4 },
          { bones: FORER, turn: [24, 17, 59], side: 'own', hold: 0.45 },
          { bones: HANDR, turn: [-28, 42, -17], side: 'own', hold: 0.4 },
          { bones: HEAD, turn: [5, -2, -2], side: 'own', from: 0.16, to: 0.86, hold: 0.4 },
          { bones: HEAD, turn: [-4, 0, 0], side: 'own', from: 0.7, to: 1, hold: 0.2 },
        ],
      },
    ],
    'idle@1': [],
    walk: [folded(64, 15, 14)],
    run: [{ from: 0, to: 44, round: true, does: [ // and in haste no otherwise: it is his feet that hurry
      { bones: ARMR, turn: [-14, 12, 46], side: 'own' },
      { bones: FORER, turn: [4, 2, 13], side: 'own' },
      { bones: HANDR, turn: [4, 27, 8], side: 'own' },
      { bones: ARMR, turn: [31, 0, 0], side: 'own', beats: 1, from: -0.25, to: 0.75 },
      { bones: FORER, turn: [5, 3, 9], side: 'own', beats: 1, from: -0.25, to: 0.75 },
      { bones: ARML, turn: [-18, -16, -28], side: 'own' },
      { bones: FOREL, turn: [-50, -18, 5], side: 'own' },
      { bones: HANDL, turn: [0, -27, 19], side: 'own' },
      { bones: ARML, turn: [-14, -7, 0], side: 'own', beats: 1, from: -0.25, to: 0.75 },
      { bones: FOREL, turn: [-5, 4, 2], side: 'own', beats: 1, from: -0.25, to: 0.75 },
    ] }],
    'walk@1': [{ from: 0, to: 72, round: true, does: [ // "his muscular motions were less perfectly coordinated": he comes down on the right leg as if it were not there, and his head goes after it
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.014, 0], side: 'own', beats: 1, from: 0.42, to: 1.42 },
      { bones: TRUNK, turn: [1.5, 0, 3.5], side: 'own', beats: 1, from: 0.45, to: 1.45 },
      { bones: HEAD, turn: [3, 0, 6], side: 'own', beats: 1, from: 0.55, to: 1.55 },
    ] }],
    'run@1': [{ from: 0, to: 44, round: true, does: [
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.016, 0], side: 'own', beats: 1, from: 0.42, to: 1.42 },
      { bones: TRUNK, turn: [1.5, 0, 4], side: 'own', beats: 1, from: 0.46, to: 1.46 },
      { bones: HEAD, turn: [3, 0, 7], side: 'own', beats: 1, from: 0.56, to: 1.56 },
    ] }],
    turn: [folded(48, 5, 4)],
    'turn@1': [],
    speak: [{ from: 0, to: 48, round: true, does: [ // "the fluent sentences rolled urbanely out": the left hand is turned up and offered, and his head goes with what he says
      { bones: ARML, turn: [9, 3, 13], side: 'own' },
      { bones: FOREL, turn: [27, 61, -88], side: 'own' },
      { bones: HANDL, turn: [-7, 56, -49], side: 'own' },
      { bones: FOREL, turn: [5, 8, 0], side: 'own', beats: 1, from: 0.1, to: 1.1 },
      { bones: HEAD, turn: [2.5, 0, 3], side: 'own', beats: 1 },
      { bones: HEAD, turn: [0, 4, 0], side: 'own', beats: 1, from: 0.35, to: 1.35 },
      { bones: TRUNK, turn: [1.5, 1.5, 0], side: 'own', beats: 1, from: -0.06, to: 0.94 },
    ] }],
    arrive: [
      { // he counts: nothing; he lays his head aside and hearkens for it, and gives it up
        from: 10, to: 74,
        does: [
          { bones: HEAD, turn: [2.5, 0, 0], side: 'own', beats: 3, to: 0.5 },
          { bones: HEAD, turn: [3, 3, 10], side: 'own', from: 0.34, to: 0.84, hold: 0.5 },
          { bones: HEAD, turn: [0, 7, 0], side: 'own', beats: 1, from: 0.74, to: 1 },
          { bones: TRUNK, turn: [3, 0, 2], side: 'own', from: 0.3, to: 0.86, hold: 0.5 },
          { bones: COLLAR, turn: [0, -5, 5], side: 'pair', from: 0.5, to: 0.95, hold: 0.3 },
        ],
      },
      { // the bow is from the hips, and the left hand goes back with it
        from: 196, to: 268,
        does: [
          { bones: ARML, turn: [16, 0, 9], side: 'own', from: 0.05, to: 0.95, hold: 0.35 },
          { bones: FOREL, turn: [-14, 0, 0], side: 'own', from: 0.12, hold: 0.3 },
        ],
      },
      { // "the ice-coldness and shakiness of his bloodless-looking hands": he puts it out to you, sees how it shakes, and puts it away
        from: 288, to: 372,
        does: [
          { bones: FORER, turn: [4, 0, 0], side: 'own', beats: 8, from: 0.04, to: 0.8 },
          { bones: HANDR, turn: [7, 0, 5], side: 'own', beats: 9, to: 0.8 },
          { bones: TRUNK, turn: [3, 2, 0], side: 'own', to: 0.6, hold: 0.4 },
          { bones: HEAD, turn: [13, -7, 0], side: 'own', from: 0.34, to: 0.96, hold: 0.45 },
          { bones: TRUNK, turn: [-2.5, 0, -2], side: 'own', from: 0.55, hold: 0.3 },
        ],
      },
    ],
    phase: [
      { from: 0, to: 124, does: freed(0.8) },
      { // the pump has stopped: he hears that before he feels it
        from: 1, to: 24,
        does: [
          { bones: HEAD, turn: [-3, 12, -6], side: 'own', to: 0.8, hold: 0.5 },
          { bones: TRUNK, turn: [-3, 3, 0], side: 'own', hold: 0.4 },
          { bones: COLLAR, turn: [0, 0, 9], side: 'pair', hold: 0.4 },
        ],
      },
      { // "a spasm caused him to clap his hands to his eyes": it takes him by the back of the neck
        from: 26, to: 70,
        does: [
          { bones: TRUNK, turn: [3, 0, 4], side: 'own', beats: 4, hold: 0.5 },
          { bones: HEAD, turn: [4, 6, 0], side: 'own', beats: 5, from: 0.06, hold: 0.5 },
          { bones: COLLAR, turn: [0, -6, 9], side: 'pair', hold: 0.5 },
        ],
      },
      { // what held him up goes out of him, and the right side of him goes first
        from: 62, to: 112,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [-0.02, -0.03, 0], side: 'own', hold: 0.4 },
          { bones: TRUNK, turn: [3, 0, 6], side: 'own', from: 0.03, hold: 0.4 },
          { bones: HEAD, turn: [6, 0, 11], side: 'own', from: 0.1, hold: 0.45 },
        ],
      },
      { // and he has it up again a piece at a time: the trunk, the one shoulder and the other, last of all the head
        from: 104, to: 150,
        does: [
          { bones: TRUNK, turn: [-4, 0, -3], side: 'own', to: 0.7, hold: 0.3 },
          { bones: /^clavL$/, turn: [0, 0, 13], side: 'own', from: 0.16, to: 0.7, hold: 0.25 },
          { bones: /^clavR$/, turn: [0, 0, -13], side: 'own', from: 0.4, to: 0.95, hold: 0.25 },
          { bones: HEAD, turn: [0, 0, -9], side: 'own', from: 0.5, hold: 0.25 },
        ],
      },
    ],
    stagger: [{ // put back on his heels all in one piece
      from: 1, to: 34,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.01, -0.03], side: 'own', to: 0.95, hold: 0.3 },
        { bones: TRUNK, turn: [-4, 0, 3], side: 'own', to: 0.85, hold: 0.3 },
        { bones: HEAD, turn: [-3, 0, 6], side: 'own', from: 0.06, to: 0.85, hold: 0.35 },
      ],
    }],
    munoz_touch: [{ // he measures the place with his eyes as the hand goes back for it
      from: 3, to: 30,
      does: [
        { bones: HEAD, turn: [2, 4, 8], side: 'own', hold: 0.45 },
        { bones: TRUNK, turn: [-2, -4, 0], side: 'own', hold: 0.4 },
        { bones: ARML, turn: [-10, 0, 8], side: 'own', from: 0.1, hold: 0.4 },
        { bones: FOREL, turn: [-26, 0, 0], side: 'own', from: 0.16, hold: 0.35 },
      ],
    }],
    munoz_chest: [
      { // the hand lies where it struck, and he lays his ear to it: he "sounded my chest"
        from: 38, to: 66,
        does: [
          { bones: HEAD, turn: [4, 8, 13], side: 'own', hold: 0.5 },
          { bones: TRUNK, turn: [2, 0, 3], side: 'own', hold: 0.45 },
          { bones: ARMR, turn: [10, 0, -8], side: 'own', from: 0.1, hold: 0.35 },
        ],
      },
      { from: 58, to: 82, does: [{ bones: HEAD, turn: [0, 6, 0], side: 'own', beats: 1 }, { bones: TRUNK, turn: [-3, 0, 0], side: 'own', hold: 0.3 }] }, // and shakes his head over it
    ],
    munoz_clasp: [
      { // the hand is offered, and the rest of him leans after it with all courtesy
        from: 4, to: 31,
        does: [
          { bones: HEAD, turn: [4, 0, -8], side: 'own', hold: 0.45 },
          { bones: TRUNK, turn: [3, 0, -3], side: 'own', from: 0.04, hold: 0.4 },
          { bones: HANDL, turn: [6, 0, 5], side: 'own', beats: 4, from: 0.3 },
        ],
      },
      { // it has closed, and will not come open: he looks down at it
        from: 50, to: 90,
        does: [
          { bones: HEAD, turn: [11, 10, 0], side: 'own', to: 0.85, hold: 0.5 },
          { bones: FOREL, turn: [-20, 0, 0], side: 'own', from: 0.05, to: 0.85, hold: 0.4 },
          { bones: HANDL, turn: [9, 0, 6], side: 'own', beats: 5, from: 0.1, to: 0.8 },
          { bones: TRUNK, turn: [3, 3, 0], side: 'own', to: 0.8, hold: 0.4 },
        ],
      },
    ],
    munoz_ammonia: [
      { // he has heard the pipe go: his head comes round to it, and his hands are put out low to either side, to keep you back from it
        from: 2, to: 35,
        does: [
          { bones: HEAD, turn: [-4, -34, 0], side: 'own', hold: 0.5 },
          { bones: TRUNK, turn: [-4, -7, 0], side: 'own', from: 0.05, hold: 0.45 },
          { bones: COLLAR, turn: [0, 0, 7], side: 'pair', hold: 0.45 },
          { bones: ARML, turn: [-6, 0, 24], side: 'own', from: 0.04, hold: 0.45 },
          { bones: FOREL, turn: [-24, 0, 14], side: 'own', from: 0.1, hold: 0.4 },
          { bones: HANDL, turn: [-34, 0, 0], side: 'own', from: 0.16, hold: 0.4 },
          { bones: ARMR, turn: [-4, 0, -20], side: 'own', from: 0.1, hold: 0.4 },
          { bones: FORER, turn: [-20, 0, -12], side: 'own', from: 0.17, hold: 0.35 },
          { bones: HANDR, turn: [-34, 0, 0], side: 'own', from: 0.22, hold: 0.35 },
        ],
      },
      { // and waves it from his face
        from: 50, to: 84,
        does: [
          { bones: HANDL, turn: [0, 20, 22], side: 'own', beats: 3, to: 0.8 },
          { bones: FOREL, turn: [0, 9, 8], side: 'own', beats: 3, from: 0.03, to: 0.84 },
          { bones: HEAD, turn: [3, 15, 7], side: 'own', hold: 0.5 },
          { bones: TRUNK, turn: [0, 4, 3], side: 'own', from: 0.05, hold: 0.45 },
        ],
      },
    ],
    munoz_thaw: [
      { // the coat is pulled to, the one side and then the other, and his head goes down into it
        from: 6, to: 36,
        does: [
          { bones: FORER, turn: [0, 12, 8], side: 'own', beats: 1.5, hold: 0.3 },
          { bones: FOREL, turn: [0, 12, 8], side: 'own', beats: 1.5, from: 0.12, hold: 0.3 },
          { bones: COLLAR, turn: [0, -9, 11], side: 'pair', hold: 0.4 },
          { bones: HEAD, turn: [5, 0, 7], side: 'own', hold: 0.4 },
        ],
      },
      { // and the cold goes through him: it is what he lives by
        from: 48, to: 84,
        does: [
          { bones: TRUNK, turn: [0, 2, 3], side: 'own', beats: 5, to: 0.8 },
          { bones: HEAD, turn: [0, 5, 3], side: 'own', beats: 5, from: 0.05, to: 0.85 },
          { bones: COLLAR, turn: [0, -6, 9], side: 'pair', to: 0.85, hold: 0.5 },
          { bones: HEAD, turn: [-12, 0, 0], side: 'own', hold: 0.5 },
        ],
      },
    ],
    death: [
      { // rigid: it has him by the spine, and shakes him
        from: 0, to: 22,
        does: [
          { bones: TRUNK, turn: [-5, 0, 0], side: 'own', hold: 0.5 },
          { bones: HEAD, turn: [-9, 0, 5], side: 'own', hold: 0.5 },
          { bones: FORE, turn: [5, 0, 5], side: 'pair', beats: 3 },
        ],
      },
      { // on his knees he looks at you once more, and would have said something
        from: 20, to: 46,
        does: [
          { bones: HEAD, turn: [-17, 0, 7], side: 'own', hold: 0.4 },
          { bones: TRUNK, turn: [-4, 0, 4], side: 'own', hold: 0.35 },
          { bones: JAW, turn: [14, 0, 0], hold: 0.5 },
        ],
      },
      { // and what lies there goes on sinking
        from: 54, to: 420,
        does: [
          { bones: HEAD, turn: [0, 10, 6], side: 'own', hold: 0.92 },
          { bones: /^chest$/, turn: [0, 0, 4], side: 'own', hold: 0.9 },
          { bones: FORER, turn: [0, -14, 0], side: 'own', from: 0.02, hold: 0.88 },
        ],
      },
    ],
  },
  hurt: { // dead flesh, kept cold. He does not cry out. What was struck stays as the blow left it, as a dead man's does, and is set again by the hand of a master
    give: 1, back: 0.6, damp: 1.4, pain: 0.75, guard: 1.3, looks: 0.7, dwells: 0.7, slow: 1.15, clip: 0.25, knock: { far: 0.045, hz: 1.2, damp: 0.9, tilt: 4 },
    own: [
      { // the head stays over where the blow put it; then it is taken in the hand and put upright, and it is heard to go home
        at: /^head$/, not: JAW, over: 1.5,
        does: [
          { bones: HEAD, turn: [-3, 0, 14], from: 0.06, to: 0.72, hold: 0.62 },
          { bones: HEAD, turn: [0, 0, -8], from: 0.6, to: 0.84, hold: 0.1 },
          { bones: TRUNK, turn: [-2, 0, 4], to: 0.74, hold: 0.55 },
          { bones: ARM, turn: [0, 0, -16], side: 'far', from: 0.05, to: 0.7, hold: 0.5 },
        ],
      },
      { // the jaw hangs on one hinge, and is pushed to
        at: JAW, over: 1.4,
        does: [
          { bones: JAW, turn: [16, 13, 0], from: 0.02, to: 0.68, hold: 0.7 },
          { bones: HEAD, turn: [7, -12, 0], to: 0.66, hold: 0.55 },
          { bones: HEAD, turn: [-10, 5, 0], from: 0.56, to: 0.9, hold: 0.15 },
          { bones: TRUNK, turn: [2, -6, 0], to: 0.75, hold: 0.5 },
        ],
      },
      { // he lays his hand to it and his ear to the hand: is there anything to be heard?
        at: /^chest$/, over: 1.9,
        does: [
          { bones: TRUNK, turn: [-6, 0, 0], along: true, to: 0.5, hold: 0.45 },
          { bones: HEAD, turn: [15, 4, 12], from: 0.2, to: 0.94, hold: 0.55 },
          { bones: TRUNK, turn: [6, 0, 5], from: 0.3, to: 0.94, hold: 0.45 },
          { bones: COLLAR, turn: [0, -7, 8], side: 'pair', from: 0.16, to: 0.86, hold: 0.5 },
        ],
      },
      { // it folds him at the hips like a rule, his back straight; and he is got upright by two notches
        at: /^hips$/, over: 1.8,
        does: [
          { bones: TRUNK, turn: [11, 0, 0], along: true, from: 0.03, to: 0.58, hold: 0.6 },
          { bones: TRUNK, turn: [7, 0, 0], along: true, from: 0.1, to: 0.86, hold: 0.7 },
          { bones: HIPS, turn: [6, 0, 0], move: [0, -0.022, -0.05], along: true, to: 0.8, hold: 0.55 },
          { bones: HEAD, turn: [-9, 0, 0], from: 0.08, to: 0.8, hold: 0.5 },
          { bones: ARM, turn: [-16, 0, 0], side: 'far', from: 0.08, to: 0.7, hold: 0.5 },
        ],
      },
      { // the shoulder is out, and is put in again: it goes up, and home
        at: /^arm[LR]$/, over: 1.7,
        does: [
          { bones: COLLAR, turn: [0, 10, -20], from: 0.02, to: 0.6, hold: 0.65 },
          { bones: COLLAR, turn: [0, 0, 20], from: 0.52, to: 0.84, hold: 0.15 },
          { bones: TRUNK, turn: [0, 5, -10], to: 0.62, hold: 0.6 },
          { bones: TRUNK, turn: [0, 0, 5], from: 0.54, to: 0.9, hold: 0.15 },
          { bones: HEAD, turn: [9, 16, 0], from: 0.1, to: 0.72, hold: 0.55 },
        ],
      },
      { // held up before him, turned over and looked at on both sides
        at: /^fore[LR]$/, over: 1.9,
        does: [
          { bones: ARM, turn: [-22, 0, 8], from: 0.08, to: 0.9, hold: 0.55 },
          { bones: FORE, turn: [-38, 0, 0], from: 0.1, to: 0.9, hold: 0.55 },
          { bones: HAND, turn: [0, 30, 0], beats: 1, from: 0.3, to: 0.86 },
          { bones: HEAD, turn: [14, 12, 0], from: 0.12, to: 0.92, hold: 0.55 },
          { bones: TRUNK, turn: [4, 6, 0], from: 0.04, to: 0.9, hold: 0.5 },
        ],
      },
      { // it shakes, and will not stop until the other has hold of it
        at: /^hand[LR]$/, over: 1.7,
        does: [
          { bones: ARM, turn: [-12, 0, 14], to: 0.8, hold: 0.5 },
          { bones: FORE, turn: [-22, 0, 0], from: 0.04, to: 0.84, hold: 0.5 },
          { bones: HAND, turn: [16, 0, 12], beats: 7, from: 0.04, to: 0.72 },
          { bones: HEAD, turn: [11, 16, -6], from: 0.1, to: 0.9, hold: 0.5 },
          { bones: TRUNK, turn: [0, 7, -5], from: 0.04, to: 0.8, hold: 0.45 },
        ],
      },
      { // the leg is a post: it does not give, and he goes over on that side with it, all in one piece
        at: /^thigh[LR]$/, over: 1.5,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.045, -0.01, 0], from: 0.02, to: 0.84, hold: 0.5 },
          { bones: TRUNK, turn: [0, 0, -12], from: 0.02, to: 0.82, hold: 0.55 },
          { bones: HEAD, turn: [0, 0, -6], from: 0.04, to: 0.84, hold: 0.5 },
          { bones: ARM, turn: [0, 0, -34], side: 'far', from: 0.04, to: 0.86, hold: 0.45 },
          { bones: FORE, turn: [0, 0, -14], side: 'far', from: 0.08, to: 0.9, hold: 0.4 },
        ],
      },
      { // the knee goes, and is locked again with a jerk that lifts him
        at: /^shin[LR]$/, over: 1.4,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [-0.016, -0.065, 0.01], to: 0.64, hold: 0.5 },
          { bones: TRUNK, turn: [10, 0, 5], to: 0.62, hold: 0.45 },
          { bones: HEAD, turn: [-12, 0, 0], from: 0.08, to: 0.66, hold: 0.4 },
          { bones: TRUNK, turn: [-5, 0, -2], from: 0.58, to: 0.92, hold: 0.2 },
          { bones: ARM, turn: [-26, 0, 10], side: 'pair', from: 0.05, to: 0.66, hold: 0.35 },
        ],
      },
      { // he looks over his glasses at the foot, and sets it down again as it should be
        at: /^foot[LR]$/, over: 1.5,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [-0.035, -0.008, 0], to: 0.8, hold: 0.5 },
          { bones: HEAD, turn: [20, 13, 0], from: 0.1, to: 0.9, hold: 0.55 },
          { bones: TRUNK, turn: [8, 5, 5], from: 0.04, to: 0.86, hold: 0.5 },
        ],
      },
    ],
  },
  habits: [
    { // "ice-coldness and shakiness": he looks down at his hands as they begin to shake, and they are made to stop
      every: [7, 13], over: 3, until: 1,
      does: [
        { bones: HAND, turn: [5, 0, 5], side: 'pair', beats: 11, from: 0.06, to: 0.62 },
        { bones: FORE, turn: [1.6, 0, 1.6], side: 'pair', beats: 11, from: 0.06, to: 0.62 },
        { bones: HEAD, turn: [20, 0, 4], from: 0.14, to: 0.9, hold: 0.5 },
        { bones: TRUNK, turn: [2.5, 0, 0], from: 0.16, to: 0.88, hold: 0.5 },
        { bones: COLLAR, turn: [0, -5, 5], side: 'pair', from: 0.5, to: 0.84, hold: 0.3 },
      ],
    },
    { // he hearkens: does the pump still go in the next room?
      every: [8, 15], over: 2.8, until: 1,
      does: [
        { bones: HEAD, turn: [-3, 30, -9], hold: 0.55 },
        { bones: TRUNK, turn: [0, 5, 2], from: 0.06, to: 0.94, hold: 0.5 },
      ],
    },
    { // and he inclines himself to you, for he is a man of birth
      every: [9, 16], over: 2.4, until: 1,
      does: [
        { bones: TRUNK, turn: [7, 0, 0], hold: 0.35 },
        { bones: HIPS, turn: [5, 0, 0], move: [0, 0, -0.018], hold: 0.35 },
        { bones: HEAD, turn: [9, 0, 0], from: 0.06, to: 0.92, hold: 0.35 },
      ],
    },
    { // an arm drops as if it were no one's, and is fetched up again by the shoulder
      every: [5, 10], over: 2.2, from: 1,
      does: [
        { bones: COLLAR, turn: [0, -4, -15], to: 0.78, hold: 0.55 },
        { bones: COLLAR, turn: [0, 0, 11], from: 0.64, to: 1, hold: 0.2 },
        { bones: ARM, turn: [7, 0, 5], beats: 2, from: 0.04, to: 0.8 },
        { bones: FORE, turn: [9, 0, 5], beats: 2, from: 0.1, to: 0.86 },
        { bones: TRUNK, turn: [2, 0, -7], to: 0.8, hold: 0.5 },
        { bones: HEAD, turn: [4, 0, -8], from: 0.08, to: 0.9, hold: 0.45 },
      ],
    },
    { // the head sinks to one side by little and little, and is put straight with a jerk
      every: [6, 12], over: 3, from: 1,
      does: [
        { bones: HEAD, turn: [7, 0, 15], to: 0.8, hold: 0.15 },
        { bones: HEAD, turn: [-5, 0, -6], from: 0.66, to: 0.92, hold: 0.1 },
        { bones: TRUNK, turn: [1.5, 0, 3], from: 0.1, to: 0.84, hold: 0.2 },
      ],
    },
    { // a spasm goes through him, and he masters it
      every: [7, 14], over: 0.9, from: 1,
      does: [
        { bones: FORE, turn: [-10, 0, 8], side: 'pair', beats: 4 },
        { bones: TRUNK, turn: [3, 0, 3], beats: 4, from: 0.05 },
        { bones: HEAD, turn: [4, 5, 0], beats: 4, from: 0.1 },
        { bones: COLLAR, turn: [0, -4, 9], side: 'pair', hold: 0.5 },
      ],
    },
  ],
  later: [{ // the cold is gone that kept him, and he is held together by will alone
    from: 1,
    still: null,
    carriage: { hips: 6, chest: 5, list: 6, sway: 0.02, bob: 0.014, arms: 13, elbow: 4 },
    shift: { every: [2.6, 5.5], over: 1.7, far: 0.034, list: 5, turn: 3.5 },
    gaze: { chest: 0.16, yaw: 54, up: 32, down: 34, hz: 0.7 },
    lean: { start: 0.45, pace: 4.5, most: 11 },
    soft: [
      { bones: /^head$/, hz: 1.6, damp: 0.5, share: 0.34, most: 13 },
      { bones: /^arm[LR]$/, hz: 1.2, damp: 0.4, share: 0.3, most: 15 },
      { bones: /^fore[LR]$/, hz: 1.7, damp: 0.4, share: 0.36, most: 17 },
      { bones: /^hand[LR]$/, hz: 2.8, damp: 0.38, share: 0.5, most: 22 },
      { bones: FINGERS, hz: 4, damp: 0.34, share: 0.5, most: 20 },
    ],
  }],
};
