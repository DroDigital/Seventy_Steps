/**
 * "The man did not speak, and bore no trace of expression on his small, regular features": he stands as no living man does. What he does with
 * his body he does all at once and to no purpose but one, and then leaves it so. A blade moves the flesh of him as a hand moves a lay figure:
 * the part that was struck stays where it was put, his face comes round to look at it, and only when he has done looking is it set right.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { FINGERS, MAN } from '../motionKinds';
import { ARM, COLLAR, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;

/** "Seized and choked by the waiting black man": he looks at what he has in his hands with his head laid over (1: to his right), holds it up without leaning to it, and lets it go with the one hand and then with the other. */
const FELT = (over: 1 | -1): readonly MotionStroke[] => [
  { bones: TRUNK, turn: [-4, 5 * over, 0], side: 'own', to: 0.8, hold: 0.5 },
  { bones: HEAD, turn: [4, 0, 12 * over], side: 'own', from: 0.04, hold: 0.5 },
  { bones: over > 0 ? /^armL$/ : /^armR$/, turn: [-22, 0, 0], side: 'own', from: 0.36, hold: 0.25 },
  { bones: over > 0 ? /^foreL$/ : /^foreR$/, turn: [-16, 0, 0], side: 'own', from: 0.42, hold: 0.25 },
];

/** Before they come up, and as they go down, his hands hang from him: his clips had them set on his hips on the way, as a scold's are. */
const HANGS: MotionStroke = { bones: FORE, turn: [16, 0, 34], side: 'pair', hold: 0.35 };

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.5, 0.5]),
  train: { feet: [{ foot: /^(shin|foot)L$/, toe: /^toeL$/ }, { foot: /^(shin|foot)R$/, toe: /^toeR$/ }], beyond: 1.6 }, // (his robe lies on the floor about his shoes)
  carriage: { hips: 5, chest: 4, list: 2.6, sway: 0.01, bob: 0.009, arms: 12, elbow: 6 },
  breath: null,
  shift: null,
  gaze: { chest: 0.06, yaw: 62, up: 40, down: 34, hz: 0.5, keep: 0 },
  lean: { start: 0.24, pace: 2.4, most: 6 },
  slips: 0.35, // he does not leap from a blow: he is upright here, and then upright there
  still: { share: 0, why: 'he stands as no living man does: only the regard he turns on you moves' },
  casts: {
    much: 1,
    step: 0, // (he puts no foot out into any of it, nor back: a man has to)
    blows: {
      blackman_regard: [ // he grows a little taller, and comes over toward you all in one line from the heels, his face laid to one side; and he stays there, past where a man would have to put a foot out
        { at: 0.4, up: 0.008, lean: -2, nod: -2 },
        { at: 1, ahead: 0.042, up: 0.002, lean: 6, turn: 4, nod: 1, cock: 13 },
        { at: 2, ahead: 0.082, lean: 10, turn: 6, nod: 2, cock: 22 },
        { at: 2.5, ahead: 0.034, lean: 4, turn: 2, cock: 12 },
      ],
      blackman_door: [ // "a dark open doorway on the right": he turns his shoulder to it as one goes through a narrow door, and comes out of it the other shoulder first
        { at: 0.5, aside: -0.008, turn: -34, cock: -4 },
        { at: 0.95, aside: 0.014, turn: -52, cock: -6 },
        { at: 1, turn: 44, cock: 7 },
        { at: 2, turn: 36, cock: 7 },
        { at: 2.6, turn: 10, cock: 3 },
      ],
      blackman_draw: [ // "He merely pointed": it costs him nothing. He comes round slowly behind the arm, and it is you who are moved
        { at: 0.8, turn: 12, tilt: 2, cock: 4 },
        { at: 1, ahead: 0.004, turn: 14, tilt: 3, cock: 6 },
        { at: 1.5, ahead: -0.012, lean: -4, turn: 2, tilt: 0, cock: 13 },
        { at: 2, ahead: -0.022, lean: -7, turn: -14, tilt: -3, cock: 17 },
        { at: 2.5, lean: 0, turn: -4, cock: 6 },
      ],
    },
  },
  adds: {
    idle: [ // six seconds, and in them his face is laid to one side as one looks at a page; it is held there; and it is upright again
      { from: 130, to: 330, does: [{ bones: HEAD, turn: [2, -3, 14], side: 'own', hold: 0.64 }] },
    ],
    phase: [{ // the arm goes out, and then he comes round after it; his face is the last of him, and it goes on over
      from: 4, to: 94,
      does: [
        { bones: TRUNK, turn: [2, 7, 2], side: 'own', from: 0.04, hold: 0.5 },
        { bones: HIPS, turn: [0, 5, 0], move: [0.008, 0, 0.012], side: 'own', from: 0.08, hold: 0.5 },
        { bones: HEAD, turn: [2, -6, 11], side: 'own', from: 0.16, to: 1, hold: 0.55 },
        { bones: /^armL$/, turn: [10, 0, 6], side: 'own', from: 0.1, to: 0.96, hold: 0.5 },
        { bones: /^handR$/, turn: [-10, 0, 0], side: 'own', from: 0.3, to: 0.84, hold: 0.4 },
      ],
    }],
    arrive: [
      { from: 0, to: 118, does: [{ bones: TRUNK, turn: [5, 0, 0], side: 'own', hold: 0.6 }, { bones: HEAD, turn: [4, 0, 5], side: 'own', hold: 0.6 }] }, // bent to the page
      { // "He merely pointed to a book of prodigious size": he goes with the hand, down and round to it, and his face stays on you
        from: 196, to: 408,
        does: [
          { bones: TRUNK, turn: [6, -7, 0], side: 'own', hold: 0.55 },
          { bones: HIPS, turn: [0, -4, 0], move: [-0.012, -0.006, 0.012], side: 'own', from: 0.03, hold: 0.55 },
          { bones: HEAD, turn: [-3, 7, -10], side: 'own', from: 0.1, hold: 0.55 },
          { bones: /^armR$/, turn: [8, 0, -8], side: 'own', from: 0.06, hold: 0.5 },
        ],
      },
    ],
    stagger: [{ // his balance is gone, and nothing of him tries to get it back: the arms hang where he leans from
      from: 0, to: 34,
      does: [
        { bones: ARM, turn: [8, 0, -5], side: 'pair', to: 0.95, hold: 0.45 },
        { bones: FORE, turn: [22, 0, 44], side: 'pair', to: 0.95, hold: 0.45 },
        { bones: TRUNK, turn: [-6, 0, 0], side: 'own', hold: 0.45 },
        { bones: HEAD, turn: [4, 0, 12], side: 'own', from: 0.1, hold: 0.5 },
      ],
    }],
    blackman_seize: [
      { from: 2, to: 24, does: [HANGS] },
      { from: 66, to: 90, does: [HANGS] },
      { from: 2, to: 32, does: [{ bones: HIPS, turn: [0, 0, 0], move: [0, 0, -0.02], side: 'own', hold: 0.4 }, { bones: HEAD, turn: [0, 0, -9], side: 'own', from: 0.1, hold: 0.45 }] },
      { from: 46, to: 90, does: FELT(1) },
    ],
    blackman_choke: [
      { from: 2, to: 24, does: [HANGS] },
      { from: 66, to: 90, does: [HANGS] },
      { from: 2, to: 32, does: [{ bones: HEAD, turn: [2, 0, 9], side: 'own', from: 0.1, hold: 0.45 }] },
      { from: 46, to: 90, does: FELT(-1) },
    ],
    blackman_strike: [ // (the arm that has no part in it hangs, and is not set on his hip)
      { from: 2, to: 33, does: [{ bones: /^foreL$/, turn: [20, 0, 36], side: 'own', hold: 0.5 }, { bones: HEAD, turn: [0, 0, 8], side: 'own', from: 0.1, hold: 0.5 }] },
      { // and he stands as it left him, his face to you over the shoulder of it, before he is brought round
        from: 44, to: 84,
        does: [
          { bones: /^foreL$/, turn: [20, 0, 36], side: 'own', hold: 0.5 },
          { bones: TRUNK, turn: [2, 9, 0], side: 'own', to: 0.92, hold: 0.45 },
          { bones: HEAD, turn: [3, -10, 11], side: 'own', from: 0.06, hold: 0.45 },
        ],
      },
    ],
    blackman_stride: [
      { // he is over ahead of his feet before the first of them has gone out
        from: 2, to: 40,
        does: [
          { bones: HIPS, turn: [6, 0, 0], move: [0, -0.006, 0.035], side: 'own', hold: 0.45 },
          { bones: TRUNK, turn: [5, 0, 0], side: 'own', from: 0.04, hold: 0.45 },
          { bones: HEAD, turn: [-4, 0, -9], side: 'own', from: 0.12, hold: 0.45 },
          { bones: ARM, turn: [15, 0, 0], side: 'own', from: 0.06, hold: 0.4 },
          { bones: FORE, turn: [18, 0, 18], side: 'pair', from: 0.08, hold: 0.4 },
        ],
      },
      { // and is upright again long before his hands are down
        from: 80, to: 122,
        does: [
          { bones: TRUNK, turn: [-3, -5, 0], side: 'own', to: 0.9, hold: 0.4 },
          { bones: HEAD, turn: [3, 3, 12], side: 'own', from: 0.08, hold: 0.45 },
          { bones: /^armL$/, turn: [-16, 0, 0], side: 'own', from: 0.1, hold: 0.35 },
          { bones: FORE, turn: [16, 0, 30], side: 'pair', from: 0.12, hold: 0.4 },
        ],
      },
    ],
    death: [{ // "Unsigned. The book will keep your page." The hand is held out open for the name, waits for it, is turned down and shut
      from: 4, to: 170,
      does: [
        { bones: TRUNK, turn: [5, 4, 0], side: 'own', hold: 0.8 },
        { bones: HEAD, turn: [6, -4, 8], side: 'own', from: 0.05, hold: 0.8 },
        { bones: /^armR$/, turn: [-16, 0, -10], side: 'own', hold: 0.6 },
        { bones: /^foreR$/, turn: [-42, 0, 0], side: 'own', from: 0.03, hold: 0.6 },
      ],
    }],
  },
  hurt: { // (each stroke is where it goes almost at once, as the blow has it there, and stays: a hand has let go of him)
    give: 1.7, back: 0.8, damp: 1.5, pain: 0, looks: 1, dwells: 1.3, slow: 1.3, clip: 0.45, knock: { far: 0.045, hz: 0.7, damp: 1, tilt: 3.5 },
    own: [
      { // his face is knocked round further than a neck goes, and is left there; then it is brought back to you, level
        at: /^head$/, not: /^jaw$/, over: 1.9,
        does: [
          { bones: HEAD, turn: [-9, 0, 0], along: true, to: 0.9, hold: 0.72 },
          { bones: HEAD, turn: [0, -29, 8], hold: 0.7 },
          { bones: TRUNK, turn: [0, -5, 3], to: 0.94, hold: 0.66 },
        ],
      },
      { // struck under the chin it lies over on his shoulder, and he looks at you from there
        at: /^jaw$/, over: 1.9,
        does: [
          { bones: HEAD, turn: [-6, -4, 25], hold: 0.7 },
          { bones: TRUNK, turn: [-2, 0, 4], to: 0.94, hold: 0.66 },
        ],
      },
      { // he is put over from the heels, all of him in one line, and stands so, leaning on nothing
        at: /^chest$/, over: 1.8,
        does: [
          { bones: HIPS, turn: [-8, 0, 0], move: [0, 0, -0.055], along: true, hold: 0.68 },
          { bones: TRUNK, turn: [-5, 0, 0], along: true, hold: 0.68 },
          { bones: HEAD, turn: [6, 0, 0], along: true, from: 0.05, hold: 0.62 },
          { bones: ARM, turn: [9, 0, 0], side: 'own', along: true, from: 0.03, hold: 0.64 },
        ],
      },
      { // he is bent in the middle as a jointed figure is, his arms hanging down from it, and is straightened from the hips up, the head last
        at: /^hips$/, over: 1.8,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, -0.06], along: true, to: 0.88, hold: 0.68 },
          { bones: TRUNK, turn: [17, 0, 0], along: true, to: 0.94, hold: 0.66 },
          { bones: ARM, turn: [-31, 0, 0], side: 'own', along: true, to: 0.96, hold: 0.66 },
          { bones: HEAD, turn: [9, 0, 0], along: true, from: 0.03, hold: 0.7 },
        ],
      },
      { // that shoulder is driven back, and is left back, the arm behind him; his face has not left you
        at: /^arm[LR]$/, over: 1.7,
        does: [
          { bones: HIPS, turn: [0, 8, 0], hold: 0.66 },
          { bones: TRUNK, turn: [0, 24, -6], along: true, hold: 0.68 },
          { bones: COLLAR, turn: [0, 14, -10], hold: 0.68 },
          { bones: ARM, turn: [30, 0, 10], from: 0.02, hold: 0.66 },
          { bones: HEAD, turn: [0, -14, 0], from: 0.03, hold: 0.66 },
        ],
      },
      { // the arm is flung out from him, and hangs in the air where it was flung
        at: /^fore[LR]$/, over: 1.8,
        does: [
          { bones: ARM, turn: [0, 0, 48], hold: 0.68 },
          { bones: FORE, turn: [-12, 0, 0], from: 0.02, hold: 0.66 },
          { bones: HAND, turn: [0, 0, -30], from: 0.04, hold: 0.62 },
          { bones: TRUNK, turn: [0, 5, 4], hold: 0.66 },
        ],
      },
      { // the hand is brought up before him, looked at on the one side and on the other, and let fall
        at: /^hand[LR]$/, over: 2,
        does: [
          { bones: ARM, turn: [-20, 0, -3], to: 0.88, hold: 0.7 },
          { bones: FORE, turn: [-78, -20, 0], to: 0.9, hold: 0.7 },
          { bones: HAND, turn: [0, 75, 0], from: 0.32, to: 0.96, hold: 0.4 },
          { bones: FINGERS, turn: [14, 0, 0], from: 0.1, to: 0.9, hold: 0.5 },
        ],
      },
      { // the hip is put out from under him: he stands crooked on it, his shoulders level
        at: /^thigh[LR]$/, over: 1.7,
        does: [
          { bones: HIPS, turn: [0, 7, -17], move: [-0.036, -0.075, 0], hold: 0.68 },
          { bones: TRUNK, turn: [0, 0, 9], hold: 0.66 },
          { bones: HEAD, turn: [0, 0, 4], from: 0.04, hold: 0.62 },
        ],
      },
      { // the shin is swept from its place, and he hangs over ahead of it, or back from it, all in one line from the ankles
        at: /^shin[LR]$/, over: 1.7,
        does: [
          { bones: HIPS, turn: [12, 0, 0], move: [0, -0.012, 0.08], along: true, hold: 0.66 },
          { bones: TRUNK, turn: [3, 0, 0], along: true, hold: 0.66 },
          { bones: TRUNK, turn: [0, -7, 0], hold: 0.66 },
        ],
      },
      { // he goes over on that side, straight, like a thing with the wedge knocked out from under it
        at: /^foot[LR]$/, over: 1.7,
        does: [
          { bones: HIPS, turn: [0, 0, -11], move: [0.085, -0.008, 0], hold: 0.68 },
          { bones: TRUNK, turn: [0, 0, -3], hold: 0.68 },
          { bones: HEAD, turn: [0, 0, 9], from: 0.05, hold: 0.62 },
        ],
      },
    ],
  },
  habits: [ // Only as he goes: his face is laid over and stays so; it is turned from you to someone who is not there, and back; and a hand is held low, to a door on his right.
    { every: [3, 6], over: 2.8, does: [{ bones: HEAD, turn: [2, 0, 10], hold: 0.6 }] },
    { every: [6, 11], over: 2.2, does: [{ bones: HEAD, turn: [0, 24, 0], side: 'own', hold: 0.5 }] },
    { every: [7, 13], over: 2.6, does: [{ bones: /^armR$/, turn: [-6, 0, -30], side: 'own', hold: 0.5 }, { bones: /^handR$/, turn: [-14, 0, 0], side: 'own', from: 0.05, hold: 0.5 }] },
  ],
};
