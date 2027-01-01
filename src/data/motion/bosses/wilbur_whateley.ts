/**
 * "The bent, goatish giant before him seemed like the spawn of another planet or dimension": bent and heavy, a slow deep breath heaving in
 * his chest; he rolls over each foot with the shoulders after it. He was "never subsequently seen alive and conscious without complete and
 * tightly buttoned attire, the disarrangement or threatened disarrangement of which always seemed to fill him with anger and alarm": as long
 * as the coat holds, that is what he guards, sooner than his flesh. Once it has burst he has nothing to hide, and is a beast. And "Whateley had
 * had no skull or bony skeleton; at least, in any true or stable sense": what is struck gives where a man has no joint, and is round again.
 * The book is in his left hand, and then under that arm.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { ARM, COLLAR, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion, MotionHurt, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const SPINE = /^spine$/;
const CHEST = /^chest$/;
const JAW = /^jaw$/;
const [ARM_R, FORE_R, HAND_R] = [/^armR$/, /^foreR$/, /^handR$/];
const [ARM_L, FORE_L] = [/^armL$/, /^foreL$/];
const FEELERS = /^(feeler|lesser)\d/;
const ROOTS = /^(feeler|lesser)\d[1-3]$/;
const THROAT = /^trunk\d$/; // the trunk in lieu of a tail, "with many evidences of being an undeveloped mouth or throat"

type When = Pick<MotionStroke, 'from' | 'to' | 'hold'>;

/** His right hand at the buttons of his coat, plucking it to across his breast. */
const buttons = (when: When = {}): readonly MotionStroke[] => {
  const [from, to] = [when.from ?? 0, when.to ?? 1];
  return [
    { bones: ARM_R, turn: [8, 12, 0], side: 'own', hold: 0.5, ...when },
    { bones: FORE_R, turn: [-84, 64, 0], side: 'own', hold: 0.5, ...when },
    { bones: HAND_R, turn: [14, 26, 0], side: 'own', hold: 0.5, ...when },
    { bones: FORE_R, turn: [15, 0, 0], side: 'own', beats: 2, from: from + 0.25 * (to - from), to: to - 0.2 * (to - from) },
  ];
};

/** He shakes his head as a bull does, low and from side to side, and his shoulders go the other way. */
const shakes = (much: number, beats: number, when: When = {}): readonly MotionStroke[] => [
  { bones: HEAD, turn: [0, 13 * much, 5 * much], beats, late: 0.05, ...when },
  { bones: CHEST, turn: [0, -5 * much, -2 * much], beats, ...when },
];

/** All that hangs from his belly is drawn up to it at once, and let down again, the ends last. */
const drawnUp = (deg: number, when: When = {}): MotionStroke => ({ bones: FEELERS, turn: [-deg, 0, 0], late: 0.02, hold: 0.35, ...when });

const HURT: MotionHurt = { // heavy, and with no bone in him to break: he gives slowly and far, and comes back; he bellows, and shakes his head as a bull does
  give: 1.05, back: 0.85, damp: 0.8, pain: 1.1, slow: 1.15, looks: 0.55, dwells: 0.3, draws: 0.8, knock: { far: 0.04, hz: 1.2, damp: 0.75, tilt: 2.5 },
  shy: [{ bones: /^(feeler|lesser|trunk)\d/, deg: 9, reach: 0.22 }],
};

/** What he does about his limbs, his head and his back, the coat on him or off. */
const LIMBS: NonNullable<MotionHurt['own']> = [
  { // knocked over further than a skull would go; and then he shakes it, bellowing, till it sits again
    at: /^head$/, not: JAW, over: 1.9,
    does: [
      { bones: HEAD, turn: [4, 0, 15], from: 0.02, to: 0.5, hold: 0.35 },
      { bones: HIPS, turn: [0, 0, 0], move: [-0.012, -0.035, -0.02], from: 0.02, to: 0.92, hold: 0.45 },
      { bones: SPINE, turn: [9, 0, 0], from: 0.12, to: 0.95, hold: 0.45 },
      ...shakes(1.5, 3, { from: 0.36, to: 1 }),
    ],
  },
  { // there is no chin to hold to: the jaw goes round under the lips, and is worked back
    at: JAW, over: 1.5,
    does: [
      { bones: JAW, turn: [22, 15, 0], from: 0.02, to: 0.72, hold: 0.5 },
      { bones: JAW, turn: [12, -6, 0], beats: 3, from: 0.5 },
      { bones: HEAD, turn: [-13, -12, 6], from: 0.02, to: 0.66, hold: 0.4 },
      { bones: HEAD, turn: [15, 0, 0], from: 0.55, hold: 0.3 },
      { bones: TRUNK, turn: [-5, -4, 3], from: 0.02, to: 0.66, hold: 0.4 },
    ],
  },
  { // the shoulder goes in as wool does, and the long arm swings from it with nothing to stop it
    at: /^arm[LR]$/, over: 1.6,
    does: [
      { bones: COLLAR, turn: [0, 10, -20], from: 0.02, to: 0.7, hold: 0.4 },
      { bones: ARM, turn: [22, 0, 10], beats: 2, from: 0.04 },
      { bones: CHEST, turn: [4, 10, -12], from: 0.02, to: 0.85, hold: 0.4 },
      { bones: HEAD, turn: [4, 6, 10], from: 0.12, to: 0.95, hold: 0.4 },
    ],
  },
  { // it is bent between the elbow and the wrist, where no man's arm bends; he looks to see it come straight, and works the fingers
    at: /^fore[LR]$/, over: 1.7,
    does: [
      { bones: ARM, turn: [-34, 0, 12], from: 0.03, to: 0.86, hold: 0.5 },
      { bones: FORE, turn: [-40, 0, -18], from: 0.06, to: 0.88, hold: 0.5 },
      { bones: HAND, turn: [30, 0, 34], from: 0.02, to: 0.62, hold: 0.5 },
      { bones: HAND, turn: [-18, 0, 0], beats: 2, from: 0.5 },
      { bones: TRUNK, turn: [6, 8, -5], from: 0.02, to: 0.88, hold: 0.45 },
      { bones: HIPS, turn: [0, 4, 0], move: [-0.02, -0.022, -0.02], from: 0.02, to: 0.9, hold: 0.45 },
      { bones: HEAD, turn: [9, 4, -9], from: 0.12, to: 0.92, hold: 0.5 },
    ],
  },
  { // "very man-like hands": it is snatched up out of reach, as high as his face, and he swings round from who struck it
    at: /^hand[LR]$/, over: 1.3,
    does: [
      { bones: ARM, turn: [-14, 0, 32], from: 0.02, to: 0.8, hold: 0.35 },
      { bones: FORE, turn: [-54, 0, 0], from: 0.05, to: 0.85, hold: 0.35 },
      { bones: HAND, turn: [24, 0, 0], beats: 3, from: 0.12 },
      { bones: TRUNK, turn: [-4, 11, 4], from: 0.02, to: 0.84, hold: 0.35 },
      { bones: HEAD, turn: [2, -14, 0], from: 0.06, to: 0.84, hold: 0.35 },
      { bones: HIPS, turn: [0, 7, 0], move: [-0.024, 0, -0.034], from: 0.02, to: 0.85, hold: 0.35 },
    ],
  },
  { // that side of him goes down, and he bears on the fist of the other as an ape does till it carries him again
    at: /^thigh[LR]$/, over: 1.8,
    does: [
      { bones: HIPS, turn: [6, 0, -7], move: [0.024, -0.08, -0.015], from: 0.02, to: 0.9, hold: 0.4 },
      { bones: SPINE, turn: [8, 0, 5], from: 0.03, to: 0.9, hold: 0.4 },
      { bones: CHEST, turn: [3, 0, 7], from: 0.05, to: 0.92, hold: 0.4 },
      { bones: HEAD, turn: [-28, 0, -6], from: 0.12, hold: 0.45 },
      { bones: ARM, turn: [-6, 0, -9], side: 'far', from: 0.04, to: 0.9, hold: 0.45 },
      { bones: FORE, turn: [22, 0, 0], side: 'far', from: 0.04, to: 0.88, hold: 0.45 },
      { bones: ARM, turn: [16, 0, 18], from: 0.08, to: 0.92, hold: 0.35 },
    ],
  },
  { // he goes over it to that side with all his weight, both his long arms out, and rolls back
    at: /^shin[LR]$/, over: 1.5,
    does: [
      { bones: HIPS, turn: [0, 0, -7], move: [-0.03, -0.05, 0], from: 0.02, to: 0.88, hold: 0.3 },
      { bones: TRUNK, turn: [5, 0, -12], from: 0.05, to: 0.9, hold: 0.3 },
      { bones: HEAD, turn: [2, 0, 17], from: 0.12, hold: 0.35 },
      { bones: ARM, turn: [-6, 0, 24], from: 0.05, to: 0.86, hold: 0.3 },
      { bones: ARM, turn: [-10, 0, -20], side: 'far', from: 0.08, to: 0.92, hold: 0.3 },
      { bones: FORE, turn: [-14, 0, 0], side: 'pair', from: 0.12, to: 0.96, hold: 0.3 },
    ],
  },
  { // up off it with a snort, as cattle go from a goad; and down upon it hard
    at: /^foot[LR]$/, over: 1.3,
    does: [
      { bones: HIPS, turn: [0, -6, 5], move: [-0.028, 0.03, -0.03], from: 0.02, to: 0.58, hold: 0.3 },
      { bones: HIPS, turn: [4, 0, 0], move: [0.012, -0.06, 0.02], from: 0.48, hold: 0.2 },
      { bones: TRUNK, turn: [-7, -4, 4], from: 0.03, to: 0.6, hold: 0.3 },
      { bones: TRUNK, turn: [9, 0, 0], from: 0.5, hold: 0.2 },
      { bones: HEAD, turn: [-14, 0, 0], from: 0.06, to: 0.62, hold: 0.3 },
      { bones: HEAD, turn: [16, 7, 0], from: 0.52, hold: 0.25 },
      { bones: ARM, turn: [-10, 0, 15], side: 'pair', from: 0.05, to: 0.7, hold: 0.3 },
    ],
  },
];

export const MOTION: Motion = {
  ...MAN,
  lies: /^(feeler|lesser)\d/,
  trails: { bones: /^$/ }, // (but none of them is held by it: they hang, and come down to it only as he flings them)
  bends: [ // "protruded limply": they hang back as he goes, and do not stream from him as in a gale
    { bones: /^(feeler|lesser)\d[1-3]$/, most: 13 },
    { bones: /^(feeler|lesser)\d[4-6]$/, most: 20 },
    { bones: THROAT, most: 14 },
  ],
  rig: { ...man([0.2, 0.75]), limbs: /^(feeler|lesser|trunk)\d/ },
  carriage: { hips: 7, chest: 8.5, list: 6, sway: 0.023, bob: 0.015, arms: 15, elbow: 10 },
  breath: { every: 4, chest: 4.6, shoulders: 5, belly: 1.6, winded: 1.1 },
  shift: { every: [2.6, 5.5], over: 1.4, far: 0.036, list: 5.2, turn: 4.4 },
  gaze: { chest: 0.2, yaw: 50, up: 26, down: 42, hz: 1.3, throws: 1 },
  lean: { start: 0.4, pace: 4.5, most: 10 },
  trembles: /^(feeler|lesser)/, // (the score of long tentacles that "protruded limply" from him writhe slowly: they do not shiver)
  casts: {
    much: 1.1,
    blows: {
      wilbur_words: [ // bent to the page, his nose all but on it; and the two words are heaved out of him over the top of it
        { at: 0.35, ahead: -0.006, up: -0.022, lean: 13, turn: -6, nod: 13, raise: 7 },
        { at: 0.82, ahead: -0.03, up: -0.012, lean: -7, turn: -15, tilt: -4, nod: -4, raise: 12 },
        { at: 1, ahead: 0.02, up: -0.03, lean: 9, turn: 8, nod: -10, raise: 4 },
        { at: 2, ahead: 0.042, up: -0.052, lean: 17, turn: 14, tilt: 4, nod: -8, raise: -4, shake: 0.9 },
        { at: 2.45, ahead: 0.004, up: -0.018, lean: 9, turn: 0, nod: 12, raise: 5 },
      ],
      summon: [ // filled like a bellows, down over his knees; and it is bawled up into the rafters, "in his heavy bass voice"
        { at: 0.42, ahead: 0.012, up: -0.07, lean: 22, nod: 14, raise: -5 },
        { at: 0.88, ahead: -0.02, up: 0.012, lean: -13, nod: -13, raise: 12 },
        { at: 1, ahead: -0.022, up: 0.014, lean: -17, nod: -17, raise: 13, shake: 1 },
        { at: 1.5, ahead: -0.012, up: 0, lean: -12, tilt: 7, nod: -15, raise: 12, shake: 2 },
        { at: 2, ahead: -0.016, up: 0.006, lean: -14, tilt: -7, nod: -13, raise: 11, shake: 1.6 },
        { at: 2.35, ahead: 0.02, up: -0.055, lean: 17, tilt: 0, nod: 15, raise: -5 },
      ],
      wilbur_bleat: [ // "in that strange, resonant fashion which hinted at sound-producing organs unlike the run of mankind's": it does not begin in his throat, but comes up through all of him
        { at: 0.6, ahead: -0.01, up: -0.075, lean: 21, nod: 15, raise: 8 },
        { at: 0.92, ahead: -0.02, up: -0.02, lean: -4, nod: -4, raise: 14 },
        { at: 1, ahead: -0.004, up: 0.01, lean: -13, nod: -12, raise: 13, shake: 1.2 },
        { at: 1.5, ahead: 0.012, up: -0.012, lean: -11, tilt: 6, nod: -14, raise: 11, shake: 2.6 },
        { at: 2, ahead: 0.016, up: -0.03, lean: -8, tilt: -6, nod: -10, raise: 9, shake: 2.4 },
        { at: 2.32, ahead: 0.03, up: -0.06, lean: 21, tilt: 0, nod: 17, raise: -8 },
        { at: 2.7, up: -0.012, lean: -2, nod: 0, raise: 8 },
      ],
      wilbur_draw: [ // he sits back into it on his haunches and hauls, over the one shoulder and over the other
        { at: 0.6, ahead: 0.026, up: -0.03, lean: 13, turn: -8, nod: -8, raise: 4 },
        { at: 1, ahead: 0.028, up: -0.035, lean: 14, turn: -8, nod: -10 },
        { at: 1.5, ahead: -0.045, up: -0.075, lean: -14, turn: 14, tilt: 7, nod: 4, raise: 9, shake: 1 },
        { at: 1.88, ahead: 0.014, up: -0.035, lean: 9, turn: -4, tilt: 0, nod: -8 },
        { at: 2, ahead: -0.02, up: -0.06, lean: 4, nod: 8, raise: 8 },
      ],
    },
  },
  adds: {
    walk: [{ from: 0, to: 72, round: true, does: [ // his head goes down into each step
      { bones: HEAD, turn: [3.5, 0, 0], side: 'own', beats: 2, from: 0.1, to: 1.1 },
      { bones: TRUNK, turn: [1.8, 0, 0], side: 'own', beats: 2 },
    ] }],
    run: [{ from: 0, to: 40, round: true, does: [ // the lope: shoulder over shoulder
      { bones: TRUNK, turn: [0, 0, -4], side: 'own', beats: 1, from: 0.05, to: 1.05 },
      { bones: HEAD, turn: [0, 0, 7], side: 'own', beats: 1, from: 0.1, to: 1.1 },
      { bones: HEAD, turn: [4, 0, 0], side: 'own', beats: 2, from: 0.1, to: 1.1 },
    ] }],
    speak: [{ from: 0, to: 64, does: [ // he brings each word up from a long way down, and nods it out
      { bones: TRUNK, turn: [4, 0, 0], side: 'own', beats: 2 },
      { bones: HEAD, turn: [-8, 0, 0], side: 'own', beats: 2, from: 0.06 },
      { bones: HEAD, turn: [0, 5, 8], side: 'own', beats: 1 },
      { bones: COLLAR, turn: [0, 0, 6], side: 'pair', beats: 2 },
      { bones: ARM_R, turn: [-12, 0, 0], side: 'own', from: 0.1, to: 0.8, hold: 0.3 },
      { bones: FORE_R, turn: [-30, 0, 0], side: 'own', from: 0.14, to: 0.84, hold: 0.3 },
      { bones: HAND_R, turn: [-24, 0, 0], side: 'own', beats: 1, from: 0.2, to: 0.9 },
    ] }],
    arrive: [
      { from: 26, to: 76, does: [ // the page is turned with the whole hand, and his head goes over after it
        { bones: FORE_R, turn: [-10, 34, 0], side: 'own', beats: 1 },
        { bones: HAND_R, turn: [0, 0, 30], side: 'own', beats: 1, from: 0.06 },
        { bones: HEAD, turn: [11, 8, 0], side: 'own', hold: 0.4 },
        { bones: CHEST, turn: [5, 4, 0], side: 'own', hold: 0.4 },
      ] },
      { from: 70, to: 172, does: [ // "Grandfather kept me saying the Dho formula last night": he says it, and rocks to it from the hips up
        { bones: HIPS, turn: [0, 0, 0], move: [0, 0, 0.016], side: 'own', beats: 3 },
        { bones: SPINE, turn: [6, 0, 0], side: 'own', beats: 3, from: 0.02 },
        { bones: CHEST, turn: [4, 0, 0], side: 'own', beats: 3, from: 0.05 },
        { bones: HEAD, turn: [7, 0, 0], side: 'own', beats: 3, from: 0.09 },
        { bones: HEAD, turn: [9, 0, 0], side: 'own', hold: 0.6 },
        { bones: JAW, turn: [9, 0, 0], side: 'own', beats: 9, from: 0.08, to: 0.94 },
      ] },
      { from: 166, to: 216, does: [ // something has called, out on the hill: he is still on the instant, his head up and laid over to it
        { bones: HEAD, turn: [-14, 24, -13], side: 'own', hold: 0.72 },
        { bones: TRUNK, turn: [-5, 5, 0], side: 'own', hold: 0.7 },
        { bones: COLLAR, turn: [0, 0, 8], side: 'pair', hold: 0.7 },
      ] },
      { from: 208, to: 262, does: [ // and again, from the other side
        { bones: HEAD, turn: [-10, -26, 15], side: 'own', hold: 0.72 },
        { bones: TRUNK, turn: [-3, -6, 0], side: 'own', hold: 0.7 },
        { bones: HIPS, turn: [0, 0, 0], move: [0.02, 0, 0], side: 'own', hold: 0.6 },
      ] },
      { from: 256, to: 346, does: [ // he stoops to you, snuffs at you three times, and plucks his coat to
        { bones: HIPS, turn: [3, 0, 0], move: [-0.016, -0.045, 0.02], side: 'own', hold: 0.5 },
        { bones: TRUNK, turn: [8, -4, 0], side: 'own', hold: 0.5 },
        { bones: HEAD, turn: [-13, 4, 12], side: 'own', from: 0.05, hold: 0.55 },
        { bones: HEAD, turn: [-6, 0, 0], side: 'own', beats: 4, from: 0.24, to: 0.72 },
        { bones: COLLAR, turn: [0, 0, 6], side: 'pair', beats: 4, from: 0.2, to: 0.7 },
      ] },
      { from: 328, to: 372, does: [ // and draws himself up over you
        { bones: TRUNK, turn: [-6, 0, 0], side: 'own', hold: 0.3 },
        { bones: HEAD, turn: [6, 0, -8], side: 'own', from: 0.1, hold: 0.35 },
        { bones: COLLAR, turn: [0, 8, 9], side: 'pair', from: 0.05, to: 0.8, hold: 0.2 },
      ] },
    ],
    phase: [
      { from: 3, to: 37, does: [ // "anger and alarm": he hugs it to him, and it is going
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.04, -0.012], side: 'own', hold: 0.5 },
        { bones: SPINE, turn: [10, 0, 0], side: 'own', hold: 0.5 },
        { bones: HEAD, turn: [15, 0, 0], side: 'own', from: 0.05, hold: 0.45 },
        { bones: HEAD, turn: [0, 11, 6], side: 'own', beats: 2.5, from: 0.2 },
        ...buttons({ from: 0.04, to: 1, hold: 0.6 }),
      ] },
      { from: 46, to: 120, does: [ // and then he is glad of it: he heaves and wallows in what he is, and his long arms work
        { bones: HIPS, turn: [0, 7, 5], move: [0.03, 0, 0], side: 'own', beats: 1.5 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.03, 0], side: 'own', beats: 3 },
        { bones: SPINE, turn: [4, -7, -5], side: 'own', beats: 1.5, from: 0.03 },
        { bones: CHEST, turn: [-7, 0, 0], side: 'own', beats: 3, from: 0.05 },
        { bones: HEAD, turn: [-12, 0, 0], side: 'own', to: 0.8, hold: 0.5 },
        { bones: HEAD, turn: [0, 13, 9], side: 'own', beats: 2.5, from: 0.08 },
        { bones: ARM, turn: [0, 0, 15], side: 'pair', beats: 2 },
        { bones: FORE, turn: [-30, 0, 0], side: 'struck', beats: 2, from: 0.06 },
        { bones: FORE, turn: [-30, 0, 0], side: 'far', beats: 2, from: 0.2 },
        { bones: JAW, turn: [14, 0, 0], beats: 3, from: 0.1, to: 0.9 },
      ] },
      { from: 106, to: 150, does: [ // he looks down at it, and up at you
        { bones: HEAD, turn: [21, 0, 7], side: 'own', to: 0.75, hold: 0.5 },
        { bones: TRUNK, turn: [5, 0, 0], side: 'own', to: 0.75, hold: 0.45 },
        { bones: FORE_R, turn: [-26, 14, 0], side: 'own', to: 0.8, hold: 0.45 },
        { bones: HAND_R, turn: [-20, 0, 0], side: 'own', from: 0.1, to: 0.8, hold: 0.4 },
        { bones: HEAD, turn: [-8, 0, -5], side: 'own', from: 0.62, hold: 0.25 },
      ] },
    ],
    stagger: [{ from: 1, to: 34, does: [ // set back on his heels like a felled ox that has not yet gone down
      { bones: HIPS, turn: [-5, 5, 0], move: [0.012, -0.05, -0.04], side: 'own', hold: 0.2 },
      { bones: TRUNK, turn: [-8, -7, 6], side: 'own', to: 0.7, hold: 0.2 },
      { bones: TRUNK, turn: [11, 0, 0], side: 'own', from: 0.45, hold: 0.2 },
      { bones: HEAD, turn: [-10, 0, 15], side: 'own', from: 0.05, to: 0.7, hold: 0.25 },
      { bones: HEAD, turn: [12, 10, 0], side: 'own', beats: 1.5, from: 0.45 },
      { bones: ARM, turn: [-16, 0, 26], side: 'pair', to: 0.8, hold: 0.2 },
      { bones: FORE, turn: [-22, 0, 0], side: 'pair', from: 0.08, to: 0.9, hold: 0.2 },
    ] }],
    death: [
      { from: 44, to: 140, does: [ // "N'gai, n'gha'ghaa, bugg-shoggog": his mouth goes on with it, on what breath there is, each less than the last
        { bones: JAW, turn: [15, 0, 0], beats: 6, to: 0.8 },
        { bones: CHEST, turn: [-7, 0, 0], side: 'own', from: 0.02, to: 0.3, hold: 0.1 },
        { bones: CHEST, turn: [-5, 0, 0], side: 'own', from: 0.28, to: 0.52, hold: 0.1 },
        { bones: CHEST, turn: [-3, 0, 0], side: 'own', from: 0.5, to: 0.72, hold: 0.1 },
        { bones: HEAD, turn: [0, 0, 9], side: 'own', beats: 1.5, from: 0.05, to: 0.75 },
        { bones: HAND_R, turn: [16, 0, 0], side: 'own', beats: 3, from: 0.1, to: 0.7 },
      ] },
    ],
    summon: [{ from: 38, to: 72, does: [ // the book is shaken at them
      { bones: ARM_L, turn: [-7, 0, 7], side: 'own', beats: 3 },
      { bones: FORE_L, turn: [-9, 0, 0], side: 'own', beats: 3, from: 0.04 },
      { bones: ARM_R, turn: [0, 0, -9], side: 'own', beats: 2 },
      { bones: HAND_R, turn: [-26, 0, 0], side: 'own', hold: 0.4 },
    ] }],
    wilbur_words: [
      { from: 6, to: 42, does: [ // "the Voorish sign", drawn on the air beside the page
        { bones: ARM_R, turn: [-20, 0, -8], side: 'own', hold: 0.45 },
        { bones: FORE_R, turn: [-44, 0, 0], side: 'own', hold: 0.45 },
        { bones: FORE_R, turn: [0, 20, 10], side: 'own', beats: 1.5, from: 0.2 },
        { bones: HAND_R, turn: [-30, 0, 0], side: 'own', from: 0.1, hold: 0.45 },
      ] },
      { from: 50, to: 87, does: [{ bones: JAW, turn: [8, 0, 0], beats: 4 }, { bones: HEAD, turn: [0, 5, 8], side: 'own', hold: 0.4 }] }, // he goes on with it under his breath
    ],
    wilbur_hands: [
      { from: 50, to: 90, does: [ // nothing in them: he looks, and wrings them on it, and then he looks at you
        { bones: HEAD, turn: [13, 0, 5], side: 'own', to: 0.6, hold: 0.4 },
        { bones: HEAD, turn: [-9, 0, -7], side: 'own', from: 0.5, hold: 0.3 },
        { bones: FORE_R, turn: [-15, 0, 0], side: 'own', beats: 2, to: 0.7 },
        { bones: HAND_R, turn: [22, 0, 0], side: 'own', beats: 2, from: 0.05, to: 0.75 },
        { bones: TRUNK, turn: [5, -5, 0], side: 'own', to: 0.7, hold: 0.35 },
      ] },
    ],
    wilbur_sabbat: [
      { from: 10, to: 40, does: [ // he strains up to it as if he would pull it down with his hands
        { bones: ARM, turn: [0, 0, 6], side: 'pair', beats: 4 },
        { bones: HEAD, turn: [-7, 0, 9], side: 'own', hold: 0.5 },
        { bones: CHEST, turn: [-4, 0, 0], beats: 2 },
      ] },
      { from: 50, to: 98, does: [ // and, bent under it, looks up from under his brows to see where it falls
        { bones: HEAD, turn: [-15, 0, 0], side: 'own', hold: 0.5 },
        { bones: HEAD, turn: [0, 16, 7], side: 'own', beats: 1, from: 0.08 },
        { bones: COLLAR, turn: [0, 0, 7], side: 'pair', hold: 0.5 },
        { bones: TRUNK, turn: [0, 5, 3], side: 'own', beats: 1 },
      ] },
    ],
    wilbur_feelers: [{ from: 2, to: 27, does: [ // sunk on his haunches, his head low between the lifted arms
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.04, -0.016], side: 'own', hold: 0.4 },
      { bones: HEAD, turn: [8, 0, -8], side: 'own', hold: 0.4 },
    ] }],
    wilbur_feelers_2: [{ from: 34, to: 70, does: [ // the weight of them carries him round, and he has to shake himself back
      { bones: HIPS, turn: [0, -7, -4], move: [-0.02, -0.03, 0], side: 'own', to: 0.7, hold: 0.25 },
      { bones: TRUNK, turn: [6, -7, 0], side: 'own', to: 0.75, hold: 0.25 },
      ...shakes(1.2, 2, { from: 0.25 }),
    ] }],
    wilbur_bleat: [{ from: 16, to: 60, does: [ // and the other throat goes with it, over his shoulder
      { bones: /^trunk[1-4]$/, turn: [-7, 0, 0], hold: 0.5 },
      { bones: THROAT, turn: [0, 0, 5], side: 'own', beats: 3, late: 0.03 },
      { bones: ROOTS, turn: [-6, 0, 0], beats: 4, late: 0.02, to: 0.7 },
      { bones: JAW, turn: [10, 0, 0], beats: 5, to: 0.7 },
    ] }],
    wilbur_draw_burst: [{ from: 20, to: 64, does: [ // spent by it, open to all the air, he gets his breath
      { bones: TRUNK, turn: [-6, 0, 0], side: 'own', to: 0.5, hold: 0.3 },
      { bones: TRUNK, turn: [9, 0, 0], side: 'own', from: 0.4, hold: 0.25 },
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.035, 0], side: 'own', from: 0.35, hold: 0.25 },
      ...shakes(1.3, 2, { from: 0.35 }),
      { bones: ARM, turn: [12, 0, 0], side: 'struck', from: 0.2, to: 0.8, hold: 0.2 },
    ] }],
  },
  hurt: {
    ...HURT,
    own: [
      cries(16, 0.9),
      ...LIMBS,
      { // what hangs under the buttons must not be seen: he hugs the coat to him with the book, and turns a shoulder on who struck
        at: /^chest$/, over: 1.8,
        does: [
          { bones: CHEST, turn: [6, 0, 0], along: true, from: 0.02, to: 0.5, hold: 0.35 },
          { bones: SPINE, turn: [7, -11, 0], side: 'own', from: 0.08, to: 0.92, hold: 0.55 },
          { bones: CHEST, turn: [4, -13, 0], side: 'own', from: 0.08, to: 0.92, hold: 0.55 },
          { bones: HEAD, turn: [2, 20, 0], side: 'own', from: 0.16, hold: 0.55 },
          { bones: ARM_L, turn: [6, -30, -8], side: 'own', from: 0.08, to: 0.94, hold: 0.55 },
          { bones: FORE_L, turn: [-40, -80, 0], side: 'own', from: 0.1, to: 0.94, hold: 0.55 },
          { bones: COLLAR, turn: [0, 0, 9], side: 'pair', from: 0.1, to: 0.9, hold: 0.5 },
        ],
      },
      { // the book comes down over his belly, his knees go together, and something stirs in there that is not he
        at: /^(hips|feelers|trunk)$/, not: /^chest$/, over: 1.7,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.055, -0.035], from: 0.02, to: 0.92, hold: 0.45 },
          { bones: SPINE, turn: [11, 0, 0], along: true, from: 0.03, to: 0.9, hold: 0.45 },
          { bones: ARM_L, turn: [-20, -4, 0], side: 'own', from: 0.05, to: 0.92, hold: 0.5 },
          { bones: FORE_L, turn: [-40, -56, 0], side: 'own', from: 0.07, to: 0.92, hold: 0.5 },
          { bones: HIPS, turn: [0, 4, 3], beats: 4, from: 0.25 },
          { bones: SPINE, turn: [0, -5, 4], beats: 4, from: 0.28 },
          { bones: HEAD, turn: [-10, 0, 0], from: 0.5, hold: 0.3 },
          shaped({ eyes: 0.95 }, { to: 0.7, hold: 0.5 }),
        ],
      },
    ],
  },
  holds: [{ thing: 'book', by: ['handL'] }], // (later under his arm: there it goes with his breast)
  later: [{
    from: 1,
    waves: [{ bones: THROAT, deg: 5, every: 4, late: 0.13, deeper: 1.15, still: 0.3 }], // "when the thing breathed, its tail and tentacles rhythmically changed color": the breath goes down it
    swells: [{ bones: THROAT, much: 0.16, every: 4, late: 0.13, tall: 0 }],
    hurt: {
      ...HURT,
      own: [
        cries(20, 1),
        ...LIMBS,
        { // "the leathery, reticulated hide of a crocodile": it gives in and comes out again, and he is over you with it, bellowing
          at: /^chest$/, over: 1.7,
          does: [
            { bones: CHEST, turn: [9, 0, 0], along: true, from: 0.02, to: 0.42, hold: 0.3 },
            { bones: TRUNK, turn: [-9, 0, 0], from: 0.34, to: 0.72, hold: 0.25 },
            { bones: HEAD, turn: [-16, 0, 0], from: 0.36, to: 0.86, hold: 0.4 },
            { bones: JAW, turn: [16, 0, 0], from: 0.34, to: 0.92, hold: 0.5 },
            { bones: TRUNK, turn: [10, 0, 0], from: 0.62, hold: 0.25 },
            { bones: ARM, turn: [10, 0, 22], side: 'pair', from: 0.3, to: 0.88, hold: 0.4 },
            drawnUp(7, { from: 0.03, to: 0.6 }),
          ],
        },
        { // all that hangs there is in at once, like a hand shut; he goes down over it, and it is a while before they are let out again
          at: /^(hips|feelers)$/, not: /^chest$/, over: 1.9,
          does: [
            { bones: HIPS, turn: [0, 0, 0], move: [0, -0.075, -0.045], from: 0.02, to: 0.92, hold: 0.45 },
            { bones: SPINE, turn: [13, 0, 0], along: true, from: 0.03, to: 0.9, hold: 0.45 },
            { bones: ROOTS, turn: [-17, 0, 0], from: 0.02, to: 0.86, hold: 0.45, late: 0.02 },
            { bones: /^(feeler|lesser)\d[4-6]$/, turn: [-34, 0, 0], from: 0.05, to: 0.95, hold: 0.4, late: 0.03 },
            { bones: HEAD, turn: [0, 9, 5], beats: 2, from: 0.4 },
            shaped({ eyes: 0.95 }, { to: 0.7, hold: 0.5 }),
          ],
        },
        { // the other throat is snatched up over his back and screams there; his rump goes from under it
          at: /^trunk$/, not: /^chest$/, over: 1.6,
          does: [
            { bones: /^trunk[1-3]$/, turn: [-24, 0, 0], from: 0.02, to: 0.85, hold: 0.45, late: 0.02 },
            { bones: /^trunk[4-7]$/, turn: [0, 0, 16], beats: 3, from: 0.1, late: 0.03 },
            { bones: HIPS, turn: [9, 0, 0], move: [0, -0.03, 0.04], from: 0.02, to: 0.85, hold: 0.35 },
            { bones: TRUNK, turn: [-9, 13, 0], from: 0.05, to: 0.9, hold: 0.4 },
            { bones: HEAD, turn: [-7, 26, 0], from: 0.12, to: 0.94, hold: 0.45 },
            { bones: ARM, turn: [12, 0, 20], side: 'pair', from: 0.06, to: 0.86, hold: 0.3 },
          ],
        },
      ],
    },
  }],
  habits: [ // He snuffs the air as his grandfather's cattle did; he hearkens to the whippoorwills; he feels whether he is buttoned, mutters over the book, rolls his great shoulders. Out of the coat he paws at the floor, shakes himself, and what hangs from him stirs, and looks about it.
    { every: [3.5, 7], over: 2.1, does: [ // up and round, a snort for each
      { bones: HEAD, turn: [-13, 7, 0], hold: 0.45 },
      { bones: /^head$/, turn: [-7, 0, 0], beats: 4, from: 0.18, to: 0.88 },
      { bones: COLLAR, turn: [0, 0, 7], side: 'pair', beats: 4, from: 0.15, to: 0.85 },
      { bones: TRUNK, turn: [-4, 2, 0], hold: 0.4 },
    ] },
    { every: [6, 11], over: 2.8, until: 1, does: [ // "timing their cries in unison with the sufferer's struggling breath": he has gone quite still to hear them
      { bones: HEAD, turn: [-4, 20, -17], hold: 0.72 },
      { bones: CHEST, turn: [0, 5, 4], hold: 0.68 },
    ] },
    { every: [5, 10], over: 2.6, until: 1, does: [...buttons({ hold: 0.55 }), { bones: HEAD, turn: [15, 0, 0], from: 0.08, to: 0.72, hold: 0.45 }, { bones: CHEST, turn: [5, 5, 0], side: 'own', to: 0.85, hold: 0.4 }] },
    { every: [7, 13], over: 3, until: 1, does: [ // the book is brought up, and he says a line of it over
      { bones: /^clavL$/, turn: [0, 0, 7], side: 'own', hold: 0.5 },
      { bones: ARM_L, turn: [-16, 0, 0], side: 'own', hold: 0.5 },
      { bones: FORE_L, turn: [-40, -16, 0], side: 'own', from: 0.04, hold: 0.5 },
      { bones: HEAD, turn: [13, 13, 0], side: 'own', from: 0.08, hold: 0.55 },
      { bones: JAW, turn: [9, 0, 0], beats: 6, from: 0.2, to: 0.85 },
      { bones: TRUNK, turn: [3, 0, 0], beats: 2, from: 0.15, to: 0.95 },
    ] },
    { every: [5, 10], over: 1.9, does: [ // one shoulder up and over, and the other
      { bones: CHEST, turn: [0, 7, 7], beats: 1 },
      { bones: COLLAR, turn: [0, 11, 13], to: 0.7 },
      { bones: COLLAR, turn: [0, -11, -13], side: 'far', from: 0.3 },
      { bones: HEAD, turn: [4, -7, -8], beats: 1, late: 0.06 },
    ] },
    { every: [4.5, 9], over: 3, from: 1, does: [ // "Whateley's gorilla-like lope": down on the knuckles of his free hand, and he sways over them, looking up at you
      { bones: HIPS, turn: [9, 0, -5], move: [-0.05, -0.15, 0.01], side: 'own', hold: 0.5 },
      { bones: TRUNK, turn: [15, 0, 10], side: 'own', hold: 0.5 },
      { bones: HEAD, turn: [-21, 0, -8], side: 'own', from: 0.04, hold: 0.5 },
      { bones: ARM_R, turn: [-16, 0, 6], side: 'own', from: 0.02, to: 0.96, hold: 0.5 },
      { bones: FORE_R, turn: [26, 0, 0], side: 'own', from: 0.03, to: 0.95, hold: 0.5 },
      { bones: TRUNK, turn: [0, 6, 3], side: 'own', beats: 2, from: 0.15, to: 0.95 },
    ] },
    { every: [3, 6.5], over: 1.3, from: 1, does: [...shakes(1.4, 3), { bones: SPINE, turn: [6, 0, 0], hold: 0.4 }] },
    { every: [2.5, 5.5], over: 2.6, from: 1, does: [ // the sucking mouths come up out of the hang of them, and feel about
      { bones: /^(feeler|lesser)[0-4][3-6]$/, turn: [-15, 0, 0], hold: 0.35, late: 0.04, to: 0.85 },
      { bones: /^(feeler|lesser)[5-9][3-6]$/, turn: [-15, 0, 0], hold: 0.35, late: 0.04, from: 0.12 },
      { bones: /^trunk[1-3]$/, turn: [-13, 0, 0], hold: 0.45, late: 0.04 },
      { bones: /^trunk[4-7]$/, turn: [0, 13, 0], side: 'own', beats: 1.5, late: 0.05, from: 0.1 },
      shaped({ eyes: 0.9 }, { from: 0.3, to: 0.42, hold: 0.1 }), // (and the eyes in his hips blink)
    ] },
  ],
};
