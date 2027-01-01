/**
 * "As graceful as a tigress in posture and motions": she stands as she stood for her portrait, her weight thrown on one hip and a hand before
 * her, and hardly stirs; what she does she does slowly and with all of her length, her eyes on you. It is her hair that is never at rest: it
 * "moved slightly of itself", it "visibly tightened about her head", and what hurts her it goes for. She is not surprised at anything it does.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, FINGERS, MAN } from '../motionKinds';
import { ARM, COLLAR, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const JAW = /^jaw$/;
const [ARM_R, FORE_R, HAND_R] = [/^armR$/, /^foreR$/, /^handR$/];
const [ARM_L, FORE_L, HAND_L] = [/^armL$/, /^foreL$/, /^handL$/];
const BRAID = /^braid[LR][1-3]$/; // (a rope is swung from its roots, at its whole length: bent all along it, it only rolls up into a ball)
const SIDES = /^(braid[LR]|tress[0-5])[1-3]$/; // the ropes that have a side to go to...
const BEHIND = /^tress\d[1-3]$/; // ...and those that stand behind her

type When = Pick<MotionStroke, 'from' | 'to' | 'hold' | 'beats'>;

/** All her hair: raised (less than nothing: let sink), and brought round ahead of her. */
const hair = (up: number, ahead: number, when: When = {}): MotionStroke[] => [
  { bones: SIDES, turn: [0, -ahead, up], side: 'pair', late: 0.03, ...when },
  { bones: BEHIND, turn: [0.6 * up, 0, 0], side: 'own', late: 0.03, ...when },
];

/** It tightens about her head: drawn up close, held there trembling, and let go. */
const tightens = (much: number, when: When = {}): MotionStroke[] => [...hair(13 * much, 4 * much, { hold: 0.4, ...when })];

/** Her hips go so far, and her feet stay. */
const goes = (aside: number, up: number, ahead: number, more: Partial<MotionStroke> = {}): MotionStroke => ({ bones: HIPS, turn: [0, 0, 0], move: [aside, up, ahead], ...more });

/**
 * The same in an act of all her body, where nothing holds her feet but what is said of her legs: they stand under it, her weight on the one,
 * and the knee on the side that is let down gives. `aside` and `list` of one sign: thrown out to her left.
 */
const poised = (aside: number, yaw: number, list: number, when: When = {}): MotionStroke[] => {
  const lean = 122 * aside; // (degrees of a leg, for so much of her height)
  const gives = (1.9 * Math.abs(list)) * (list ? 1 : 0);
  const [thigh, shin, foot] = list > 0 ? [/^thighR$/, /^shinR$/, /^footR$/] : [/^thighL$/, /^shinL$/, /^footL$/];
  return [
    { bones: HIPS, turn: [0, yaw, list], move: [aside, -0.0009 * Math.abs(list), 0], side: 'own', ...when },
    { bones: /^thigh[LR]$/, turn: [0, -yaw, -list - lean], side: 'own', ...when },
    { bones: /^foot[LR]$/, turn: [0, 0, lean], side: 'own', ...when },
    { bones: thigh, turn: [-gives, 0, 0], side: 'own', ...when },
    { bones: shin, turn: [2 * gives, 0, 0], side: 'own', ...when },
    { bones: foot, turn: [-gives, 0, 0], side: 'own', ...when },
  ];
};

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.8, 0.8]),
  skin: [{ of: /^(shin|foot|toe)L$/, not: /^(shin|foot|toe)R$/, apart: true }], // (its maker hung the inner side of each foot in part on the other)
  bends: [{ bones: /^(braid[LR]|tress\d)[2-8]$/, most: 14 }], // ("ropy, sinuous": left behind at every joint for itself, each of them stood in corners, like a hexagon of wire)
  steps: { turn: { hips: 0.6, chest: 0.2, feet: 0.66 }, stride: [0.72, 1.36], quick: 1.1 },
  carriage: { hips: 12, chest: 7.5, list: 7.5, sway: 0.02, bob: 0.006, arms: 15, elbow: 12 },
  breath: { every: 5.2, chest: 2.4, shoulders: 2.4, belly: 0.5, winded: 0.9 },
  shift: { every: [5, 10], over: 2.2, far: 0.034, list: 6.4, turn: 4.6 },
  gaze: { chest: 0.2, yaw: 60, up: 38, down: 34, hz: 1.05 },
  casts: {
    much: 1,
    blows: {
      // "She came within an ace of completely hypnotising me": she does not loom over you. She grows taller, lays her head over, and draws you to her with it.
      gorgon_glance: [
        { at: 0.5, ahead: -0.012, up: 0.006, lean: -5, turn: -6, nod: -5, raise: 3 },
        { at: 1, ahead: 0.016, up: 0, aside: 0.016, lean: 3, turn: 5, tilt: 4, nod: 6, cock: 9, raise: -3 },
        { at: 2, ahead: 0.03, up: -0.006, aside: 0.026, lean: 7, turn: 10, tilt: 7, nod: 8, cock: 15, raise: -5 },
        { at: 2.4, ahead: 0.004, up: 0, aside: 0.004, lean: -3, turn: 2, tilt: 0, nod: -4, cock: 4, raise: 0 },
      ],
      // Up on her toes under the coil; then all of her follows the braid round, from the hip, and is drawn out after its end.
      gorgon_portrait: [
        { at: 0.5, ahead: -0.01, up: 0.006, lean: -7, turn: 12, tilt: 5, nod: -5, raise: 4 },
        { at: 0.92, ahead: -0.022, up: 0.004, lean: -10, turn: 20, tilt: 8, nod: -7, raise: 6 },
        { at: 1.1, ahead: 0.024, up: -0.02, lean: 6, turn: 16, tilt: 5, raise: 0 },
        { at: 2, ahead: 0.024, up: -0.02, lean: 5, turn: -20, tilt: -8, nod: 2, cock: -6 },
        { at: 2.4, ahead: 0, up: -0.004, lean: -4, turn: -7, tilt: -2, nod: -4, cock: 5 },
      ],
    },
  },
  adds: {
    // She stands for Marsh's picture yet: the one hip out, the shoulders laid the other way, a hand before her waist.
    idle: [{ from: 0, to: 360, round: true, does: [
      { bones: HIPS, turn: [0, 8, -9], move: [-0.036, -0.004, 0], side: 'own' },
      { bones: TRUNK, turn: [-2, -4.5, 7], side: 'own' },
      { bones: HEAD, turn: [2.5, -1, -5], side: 'own' },
      { bones: ARM_R, turn: [-6, 0, 6], side: 'own' },
      { bones: FORE_R, turn: [-58, 34, 0], side: 'own' },
      { bones: FORE_R, turn: [5, 0, 0], side: 'own', beats: 1 },
      { bones: HAND_R, turn: [18, 0, 0], side: 'own' },
      { bones: HAND_R, turn: [9, 0, 0], side: 'own', beats: 2, from: 0.1, to: 1.1 },
      { bones: ARM_L, turn: [8, 0, -5], side: 'own' },
      { bones: FORE_L, turn: [-10, 0, 0], side: 'own' },
    ] }],
    walk: [{ from: 0, to: 64, round: true, does: [ // her shoulders roll as a cat's do, under a head that goes level; the one hand is kept before her
      { bones: COLLAR, turn: [0, 9, 0], side: 'own', beats: 1, from: 0.04, to: 1.04 },
      { bones: ARM, turn: [2, 0, -5], side: 'pair' },
      { bones: ARM_R, turn: [-4, 0, 0], side: 'own' },
      { bones: FORE_R, turn: [-34, 22, 0], side: 'own' },
      { bones: HAND_R, turn: [12, 0, 0], side: 'own' },
    ] }],
    run: [{ from: 0, to: 36, round: true, does: [ // and low, her nails out before her
      goes(0, -0.024, 0),
      { bones: TRUNK, turn: [4, 0, 0], side: 'own' },
      { bones: HEAD, turn: [-5, 0, 0], side: 'own' },
      { bones: COLLAR, turn: [0, 9, 0], side: 'own', beats: 1, from: 0.04, to: 1.04 },
    ] }],
    // "Look at me, darling": the hand that was held to the ropes is held out to you, and she comes after it from the hip.
    arrive: [
      { from: 6, to: 126, does: [
        { bones: TRUNK, turn: [-3, 5, -4], side: 'own', hold: 0.45 },
        ...poised(0.024, 0, 3, { hold: 0.45 }),
        { bones: HEAD, turn: [-3, 0, 8], side: 'own', from: 0.08, hold: 0.45 },
        { bones: HAND_R, turn: [16, 0, 0], side: 'own', from: 0.25, to: 0.95, beats: 2 },
      ] },
      { from: 118, to: 262, does: [
        ...poised(0.034, -5, 8, { hold: 0.5 }),
        { bones: TRUNK, turn: [2, 6, -6], side: 'own', from: 0.04, hold: 0.5 },
        { bones: HEAD, turn: [5, 0, 9], side: 'own', from: 0.1, hold: 0.5 },
        { bones: ARM_L, turn: [-34, 0, 6], side: 'own', from: 0.12, hold: 0.45 },
        { bones: FORE_L, turn: [-36, 0, 0], side: 'own', from: 0.16, hold: 0.45 },
        { bones: HAND_L, turn: [-14, 0, 0], side: 'own', from: 0.3, to: 0.92, beats: 2 },
      ] },
      { from: 246, to: 384, does: [
        ...poised(-0.034, 5, -8, { hold: 0.45 }),
        { bones: TRUNK, turn: [-3, -5, 6], side: 'own', from: 0.04, hold: 0.45 },
        { bones: HEAD, turn: [6, 0, -7], side: 'own', from: 0.08, hold: 0.45 },
        { bones: ARM_R, turn: [-30, 0, 4], side: 'own', from: 0.1, hold: 0.45 },
        { bones: FORE_R, turn: [-92, 20, 0], side: 'own', from: 0.12, hold: 0.45 },
      ] },
      { from: 268, to: 340, does: tightens(1.1) },
    ],
    // "All of you had better look out if ever I chant the old rites": she goes down into it, and it is drawn up out of her by the hair.
    phase: [
      { from: 0, to: 40, does: [
        goes(0, -0.055, 0.01, { hold: 0.3 }),
        { bones: TRUNK, turn: [8, 0, 0], hold: 0.3 },
        { bones: HEAD, turn: [9, 0, 0], from: 0.05, hold: 0.35 },
        { bones: ARM, turn: [-22, 0, -4], side: 'pair', hold: 0.35 },
        { bones: FORE, turn: [-58, -46, 0], side: 'pair', from: 0.05, hold: 0.35 },
        ...hair(-10, 8, { hold: 0.3 }),
      ] },
      { from: 26, to: 112, does: [
        goes(0, 0.012, 0.012, { hold: 0.5 }),
        { bones: TRUNK, turn: [-7, 0, 0], hold: 0.45 },
        { bones: HEAD, turn: [-9, 0, 0], from: 0.02, to: 0.7, hold: 0.45 },
        { bones: HEAD, turn: [5, 0, 7], from: 0.55, to: 1, hold: 0.4 },
        { bones: ARM, turn: [-16, 0, 52], side: 'pair', from: 0.02, hold: 0.5 },
        { bones: FORE, turn: [-22, 0, 30], side: 'pair', from: 0.06, hold: 0.5 },
        { bones: HAND, turn: [-26, 0, 0], side: 'pair', from: 0.1, hold: 0.5 },
        { bones: FORE, turn: [5, 0, 4], side: 'pair', from: 0.2, to: 0.85, beats: 5 },
        { bones: TRUNK, turn: [0, 5, 3], side: 'own', from: 0.25, beats: 1 },
      ] },
    ],
    speak: [{ from: 0, to: 60, round: true, does: [
      { bones: ARM_L, turn: [-16, 0, 6], side: 'own' },
      { bones: FORE_L, turn: [-54, 0, 0], side: 'own' },
      { bones: HAND_L, turn: [-13, 0, 0], side: 'own', beats: 1 },
      { bones: HEAD, turn: [3, 0, 7], side: 'own' },
      { bones: HEAD, turn: [0, 0, 3], side: 'own', beats: 1 },
      { bones: TRUNK, turn: [2, 5, -3], side: 'own' },
    ] }],
    // It is she that is thrown off her feet, and her hair that catches at the air.
    stagger: [{ from: 2, to: 34, does: [
      { bones: HIPS, turn: [0, -8, 6], move: [0.024, -0.03, -0.03], side: 'own', hold: 0.2 },
      { bones: TRUNK, turn: [-5, -9, 6], side: 'own', from: 0.03, hold: 0.25 },
      { bones: HEAD, turn: [0, 8, -8], side: 'own', from: 0.08, hold: 0.25 },
      { bones: ARM_L, turn: [-12, 0, 42], side: 'own', to: 0.85, hold: 0.2 },
      { bones: FORE_L, turn: [-26, 0, 0], side: 'own', from: 0.08, to: 0.92, hold: 0.2 },
      { bones: FORE_R, turn: [-48, 16, 0], side: 'own', from: 0.2, hold: 0.2 },
      ...hair(9, 0, { beats: 1.5 }),
    ] }],
    // "My hair... is still. How strange": as it falls about her she puts up her hands to it; and when it has left her, the one goes a little way after it.
    death: [
      { from: 6, to: 32, does: [
        { bones: ARM, turn: [-34, 0, 14], side: 'pair', hold: 0.4 },
        { bones: FORE, turn: [-64, -10, 0], side: 'pair', from: 0.05, hold: 0.4 },
        { bones: HEAD, turn: [-9, 0, 10], side: 'own', from: 0.1, hold: 0.35 },
      ] },
      { from: 50, to: 128, does: [
        { bones: ARM_R, turn: [-14, 0, 0], side: 'own', hold: 0.45 },
        { bones: FORE_R, turn: [-18, 0, 0], side: 'own', from: 0.1, hold: 0.4 },
        { bones: HEAD, turn: [-6, 0, 0], side: 'own', from: 0.05, hold: 0.4 },
      ] },
    ],
    // She lifts her hands to it as it draws itself up, as one lets a hound go; and as it has you, they close.
    gorgon_coil: [
      { from: 4, to: 36, does: [
        { bones: ARM, turn: [-14, 0, 26], side: 'pair', hold: 0.4 },
        { bones: FORE, turn: [-40, 0, 14], side: 'pair', from: 0.05, hold: 0.4 },
        { bones: HAND, turn: [-22, 0, 0], side: 'pair', from: 0.1, hold: 0.4 },
        { bones: TRUNK, turn: [-4, 0, 0], hold: 0.4 },
        { bones: HEAD, turn: [-3, 0, 0], hold: 0.4 },
      ] },
      { from: 38, to: 88, does: [
        { bones: ARM, turn: [-26, 0, 4], side: 'pair', hold: 0.35 },
        { bones: FORE, turn: [-46, -26, 0], side: 'pair', from: 0.03, hold: 0.35 },
        { bones: HAND, turn: [30, 0, 0], side: 'pair', from: 0.08, hold: 0.35 },
        { bones: TRUNK, turn: [-3, 7, 0], side: 'own', from: 0.04, hold: 0.35 },
        { bones: HEAD, turn: [0, -4, 10], side: 'own', from: 0.1, hold: 0.4 },
        goes(0.02, -0.012, -0.024, { side: 'own', hold: 0.35 }),
      ] },
    ],
    // A finger's length of a gesture: the hand is held out, palm up, and draws you in.
    gorgon_glance: [
      { from: 6, to: 72, does: [
        { bones: ARM_L, turn: [-46, 0, 16], side: 'own', hold: 0.45 },
        { bones: FORE_L, turn: [-30, 14, 0], side: 'own', from: 0.05, hold: 0.45 },
        { bones: HAND_L, turn: [-20, 0, 0], side: 'own', from: 0.1, hold: 0.45 },
        { bones: /^f[12]L$/, turn: [-34, 0, 0], side: 'own', from: 0.3, to: 0.85, beats: 1.5 },
      ] },
      { from: 6, to: 50, does: tightens(0.55) },
    ],
    // She comes up out of the spring with her back, and her head last; one hand after the other is let fall.
    gorgon_strike: [{ from: 50, to: 83, does: [
      { bones: TRUNK, turn: [5, 7, 0], side: 'own', to: 0.85, hold: 0.25 },
      { bones: HEAD, turn: [6, -5, -8], side: 'own', from: 0.05, hold: 0.3 },
      goes(-0.02, -0.03, 0, { side: 'own', to: 0.9, hold: 0.25 }),
      { bones: ARM_R, turn: [-10, 0, -12], side: 'own', to: 0.85, hold: 0.25 },
      { bones: FORE_R, turn: [-30, 0, 0], side: 'own', from: 0.08, hold: 0.25 },
    ] }],
    gorgon_strike_2: [{ from: 34, to: 78, does: [
      { bones: TRUNK, turn: [6, -9, 0], side: 'own', to: 0.8, hold: 0.25 },
      { bones: HEAD, turn: [3, 6, 9], side: 'own', from: 0.05, hold: 0.35 },
      goes(0.024, -0.035, 0, { side: 'own', to: 0.85, hold: 0.25 }),
      { bones: FORE_L, turn: [-34, 0, 0], side: 'own', from: 0.05, to: 0.85, hold: 0.3 },
      { bones: HAND_L, turn: [26, 0, 0], side: 'own', from: 0.2, to: 0.9, beats: 1 },
    ] }],
    gorgon_dance_2: [{ from: 34, to: 80, does: [
      { bones: TRUNK, turn: [4, 10, 0], side: 'own', to: 0.85, hold: 0.25 },
      { bones: HEAD, turn: [-4, -8, -8], side: 'own', from: 0.05, hold: 0.35 },
      { bones: ARM_R, turn: [6, 0, -22], side: 'own', from: 0.1, hold: 0.3 },
      { bones: HIPS, turn: [0, 0, -6], move: [-0.026, 0, 0], side: 'own', from: 0.15, hold: 0.3 },
    ] }],
    gorgon_tresses: [{ from: 52, to: 92, does: [ // her arms come down as a dancer's do, the one behind the other
      { bones: ARM_L, turn: [-16, 0, 16], side: 'own', to: 0.8, hold: 0.2 },
      { bones: ARM_R, turn: [-10, 0, -20], side: 'own', from: 0.15, hold: 0.2 },
      { bones: TRUNK, turn: [0, 8, -4], side: 'own', hold: 0.25 },
      { bones: HEAD, turn: [4, -5, 9], side: 'own', from: 0.1, hold: 0.35 },
    ] }],
    // The hand goes up under the coil, and lets it go; and is kept on her hip while it is about its work.
    gorgon_portrait: [
      { from: 6, to: 42, does: [
        { bones: ARM_R, turn: [-30, 0, -22], side: 'own', hold: 0.4 },
        { bones: FORE_R, turn: [-72, 0, 0], side: 'own', from: 0.05, hold: 0.4 },
        { bones: HAND_R, turn: [-20, 0, 0], side: 'own', from: 0.1, hold: 0.4 },
      ] },
      { from: 84, to: 130, does: [
        { bones: ARM_R, turn: [-26, 0, 0], side: 'own', hold: 0.35 },
        { bones: FORE_R, turn: [-44, 10, 0], side: 'own', from: 0.04, hold: 0.35 },
        { bones: HEAD, turn: [3, 0, -8], side: 'own', from: 0.1, hold: 0.35 },
      ] },
    ],
  },
  hurt: { // She does not stoop to it: she is drawn up, and looks at you, and it is her hair that goes for you. But she is a woman of flesh, and each place tells.
    pain: 0.85, looks: 0.35, slow: 1.1, loose: 0.8,
    shy: [{ bones: SIDES, deg: 21, after: 'foe', reach: 1.25 }],
    own: [
      cries(8, 0.6),
      { at: /^head$/, not: JAW, over: 1.5, does: [ // her face is struck aside, and stays there; and then only her eyes, and her face after them, come back to you from under her brows
        { bones: HEAD, turn: [2, -15, 5], from: 0, to: 0.6, hold: 0.5 },
        { bones: HEAD, turn: [11, 0, -5], from: 0.5, to: 1, hold: 0.4 },
        { bones: TRUNK, turn: [-3, -7, 0], to: 0.7, hold: 0.4 },
        ...tightens(1.2, { from: 0.4, to: 1 }),
      ] },
      { at: JAW, over: 1.5, does: [ // her chin is knocked up. She brings it down slowly, her lips parted, and hisses
        { bones: HEAD, turn: [-14, 6, 0], to: 0.55, hold: 0.4 },
        { bones: HEAD, turn: [9, 0, 6], from: 0.45, hold: 0.35 },
        { bones: JAW, turn: [16, 0, 0], from: 0.35, hold: 0.4 },
        { bones: TRUNK, turn: [-10, 0, -3], to: 0.62, hold: 0.4 },
        goes(0, 0, -0.03, { to: 0.65, hold: 0.4 }),
        { bones: TRUNK, turn: [6, 0, 0], from: 0.5, hold: 0.3 },
      ] },
      { at: /^chest$/, over: 1.35, does: [ // drawn up like a bow, one hand to it and the other thrown out behind her, a long breath through it, her throat bare
        { bones: TRUNK, turn: [-11, -7, 6], side: 'own', hold: 0.5 },
        { bones: HEAD, turn: [-11, 6, 9], side: 'own', from: 0.05, hold: 0.45 },
        { bones: COLLAR, turn: [0, 11, 11], side: 'pair', hold: 0.45 },
        { bones: ARM_L, turn: [24, 0, 40], side: 'own', from: 0.02, hold: 0.4 },
        { bones: FORE_L, turn: [-14, 0, 12], side: 'own', from: 0.08, hold: 0.4 },
        { bones: HAND_L, turn: [-26, 0, 0], side: 'own', from: 0.13, hold: 0.4 },
        goes(0, 0.006, 0.02, { hold: 0.35 }),
      ] },
      { at: /^hips$/, over: 1.45, does: [ // doubled over it at last, and all her hair comes down over her shoulders after her head
        { bones: TRUNK, turn: [13, 0, 0], along: true, to: 0.85, hold: 0.4 },
        { bones: HEAD, turn: [8, 0, 0], from: 0.05, to: 0.7, hold: 0.4 },
        { bones: HEAD, turn: [-9, 0, 5], from: 0.6, hold: 0.3 },
        goes(0, -0.045, -0.035, { along: true, to: 0.9, hold: 0.4 }),
        ...hair(-12, 14, { to: 0.8, hold: 0.4 }),
      ] },
      { at: /^arm[LR]$/, over: 1.3, does: [ // she is turned by it, and goes with it, as in the dance: that shoulder back, the other hip out
        { bones: HIPS, turn: [0, 13, 5], move: [-0.03, -0.012, -0.015], hold: 0.5 },
        { bones: TRUNK, turn: [0, 13, -5], hold: 0.55 },
        { bones: HEAD, turn: [0, -14, 8], from: 0.08, hold: 0.5 },
      ] },
      { at: /^fore[LR]$/, over: 1.5, does: [ // snatched away behind her, tall and turned from you; and then up beside her head with it, the nails crooked, as a cat holds a paw it means to strike with
        { bones: HIPS, turn: [0, 5, 0], move: [-0.02, 0.008, -0.03], to: 0.8, hold: 0.5 },
        { bones: TRUNK, turn: [-7, 13, 8], to: 0.9, hold: 0.55 },
        { bones: HEAD, turn: [4, -17, -9], from: 0.05, hold: 0.5 },
        { bones: ARM, turn: [-22, 0, 52], from: 0.34, hold: 0.45 },
        { bones: FORE, turn: [-66, 30, 0], from: 0.36, hold: 0.45 },
        { bones: HAND, turn: [34, 0, 0], from: 0.42, hold: 0.45 },
      ] },
      { at: /^hand[LR]$/, over: 1.6, does: [ // flung from the wrist; she stoops over it, and brings it up to her mouth
        { bones: HAND, turn: [30, 0, 0], beats: 2, to: 0.4 },
        { bones: TRUNK, turn: [8, -7, 4], to: 0.9, hold: 0.5 },
        goes(0, -0.03, 0, { to: 0.85, hold: 0.45 }),
        { bones: HEAD, turn: [13, 8, 9], from: 0.04, hold: 0.55 },
        { bones: ARM, turn: [-30, 0, 2], from: 0.24, hold: 0.45 },
        { bones: FORE, turn: [-96, -26, 0], from: 0.26, hold: 0.45 },
      ] },
      { at: /^thigh[LR]$/, over: 1.4, does: [ // she sinks over it as if she made you a curtsey, the far arm out, and her face up
        { bones: HIPS, turn: [0, 8, 0], move: [0.02, -0.085, -0.02], hold: 0.35 },
        { bones: TRUNK, turn: [7, -4, -6], hold: 0.35 },
        { bones: HEAD, turn: [-9, 0, 7], from: 0.08, hold: 0.35 },
        { bones: ARM, turn: [10, 0, -34], side: 'far', from: 0.05, hold: 0.35 },
        { bones: FORE, turn: [-22, 0, 0], side: 'far', from: 0.1, hold: 0.3 },
      ] },
      { at: /^shin[LR]$/, over: 1.25, does: [ // swept aside from under her: she sways over it from the waist and both arms go out, as on a rope
        { bones: HIPS, turn: [0, 0, 5], move: [-0.03, -0.026, 0], hold: 0.35 },
        { bones: TRUNK, turn: [0, 0, 4.5], from: 0.03, hold: 0.35 },
        { bones: HEAD, turn: [0, 0, -9], from: 0.08, hold: 0.35 },
        { bones: ARM, turn: [0, 0, 34], hold: 0.35 },
        { bones: ARM, turn: [0, 0, -18], side: 'far', hold: 0.3 },
        ...hair(-8, 0, { hold: 0.3 }),
      ] },
      { at: /^foot[LR]$/, over: 1.3, does: [ // off the floor with it, tall on the other leg, her arms drawn in
        { bones: HIPS, turn: [0, -8, -6], move: [-0.035, 0.012, -0.02], hold: 0.35 },
        { bones: TRUNK, turn: [-5, 0, 5], hold: 0.35 },
        { bones: HEAD, turn: [13, 9, 0], from: 0.05, hold: 0.4 },
        { bones: ARM, turn: [-6, 0, -8], side: 'pair', hold: 0.4 },
        { bones: FORE, turn: [-44, -4, 0], side: 'pair', from: 0.04, hold: 0.4 },
        { bones: HAND, turn: [40, 0, 0], side: 'pair', from: 0.08, hold: 0.4 },
        ...hair(12, 0, { hold: 0.35 }),
      ] },
      { at: /^braid[LR]$/, over: 1.7, does: [ // "that damnable hair had a life of its own": cut, the braid is whipped back, rears like a rattler over her shoulder and strikes at the air before you; she only puts up a hand to it
        { bones: BRAID, turn: [0, 17, -12], to: 0.24, hold: 0.45 },
        { bones: BRAID, turn: [0, -8, 30], from: 0.1, to: 0.62, hold: 0.45 },
        { bones: BRAID, turn: [0, -34, -4], from: 0.42, to: 0.72, hold: 0.25 },
        { bones: BRAID, turn: [0, -28, 8], from: 0.66, to: 0.96, hold: 0.25 },
        { bones: HEAD, turn: [0, 11, -13], hold: 0.55 },
        { bones: TRUNK, turn: [0, 8, -7], from: 0.03, hold: 0.5 },
        { bones: ARM, turn: [-34, 0, 34], from: 0.08, hold: 0.5 },
        { bones: FORE, turn: [-78, 0, 0], from: 0.1, hold: 0.5 },
      ] },
      { at: /^tresses$/, over: 1.5, does: [ // it is nothing to her. All of it starts up on end, and she looks at you out of it
        ...hair(-9, 0, { to: 0.16, hold: 0.3 }),
        ...hair(23, 6, { from: 0.06, hold: 0.55 }),
        { bones: HEAD, turn: [10, 0, 9], from: 0.05, hold: 0.5 },
        { bones: TRUNK, turn: [-5, 0, 0], hold: 0.5 },
      ] },
    ],
  },
  habits: [
    { every: [4, 8], over: 3.2, does: tightens(1) }, // it draws in close about her head, and lies out again
    { every: [5, 10], over: 4.6, does: [ // a braid comes round to her cheek with its head up, and she puts up a finger to it
      { bones: BRAID, turn: [0, -17, 3], hold: 0.5, late: 0.04 },
      { bones: ARM, turn: [-34, 0, 16], from: 0.12, to: 0.92, hold: 0.45 },
      { bones: FORE, turn: [-84, 0, 0], from: 0.14, to: 0.94, hold: 0.45 },
      { bones: HAND, turn: [15, 0, 0], from: 0.36, to: 0.84, beats: 2 },
      { bones: HEAD, turn: [2, 9, -7], from: 0.08, to: 0.86, hold: 0.45 },
    ] },
    { every: [4, 8], over: 4, does: [ // she eases herself from one hip to the other, the whole length of her, like a cat that has sat long enough
      { bones: HIPS, turn: [0, 8, 9], move: [0.05, -0.008, 0], hold: 0.3 },
      { bones: TRUNK, turn: [-3, -5, -8], from: 0.08, hold: 0.3 },
      { bones: COLLAR, turn: [0, 9, 10], from: 0.12, to: 0.7 },
      { bones: COLLAR, turn: [0, -9, -10], side: 'far', from: 0.35 },
      { bones: HEAD, turn: [0, 0, 6], from: 0.14, hold: 0.35 },
    ] },
    { every: [4.5, 8], over: 4.2, from: 1, does: [ // the measure of the Roodmas dance goes through her, and all her hair is swung round after it
      { bones: HIPS, turn: [0, 12, 8], move: [0.034, -0.012, 0], beats: 1 },
      { bones: TRUNK, turn: [0, -8, -8], beats: 1, from: 0.05 },
      { bones: HEAD, turn: [0, 4, 7], beats: 1, from: 0.1 },
      { bones: ARM, turn: [-6, 0, 24], side: 'pair', hold: 0.5 },
      { bones: HAND, turn: [-20, 0, 0], side: 'pair', from: 0.08, hold: 0.5 },
      { bones: SIDES, turn: [0, 11, 0], side: 'own', beats: 1, from: 0.1, late: 0.04 },
    ] },
    { every: [6, 11], over: 3.4, does: [{ bones: HEAD, turn: [6, 4, 11], hold: 0.5, late: 0.05 }, { bones: TRUNK, turn: [3, -4, -4], hold: 0.5 }] }, // her head laid over, and her eyes on you from under her brows
    { every: [5, 10], over: 2.4, does: [{ bones: FINGERS, turn: [34, 0, 0], late: 0.12, beats: 1 }, { bones: FORE, turn: [-24, 0, 0], hold: 0.4 }, { bones: HAND, turn: [-14, 0, 0], hold: 0.4 }] }, // "claws out like a leopard's": they are put out, and drawn in
  ],
};
