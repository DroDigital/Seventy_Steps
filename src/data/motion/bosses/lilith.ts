/**
 * "The insane titter of a naked phosphorescent thing which swam into sight, scrambled ashore, and climbed up to squat leeringly": a thing
 * and no woman, light, quick and sure of itself as a cat is, never upright for long and never quite quiet. She lays her head over, she
 * titters with all of her body, she paws; she strides insolently, her hips rolled and her shoulders thrown back against them. Later she
 * has her wings.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN, MAN_SOFT } from '../motionKinds';
import { ARM, COLLAR, FORE, HAND, HEAD } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const CHEST = /^chest$/;
const TRUNK = /^(spine|chest)$/;
const WING = /^wing[LR]$/;
const FAN = /^wing(fore|tip)[LR]$/;

type When = Pick<MotionStroke, 'from' | 'to' | 'hold'>;

/** The titter: it is in her shoulders and her breast before it is in her mouth, and her head goes back with it. */
const titter = (much: number, beats: number, when: When = {}): MotionStroke[] => [
  { bones: CHEST, turn: [5 * much, 0, 2 * much], beats, ...when },
  { bones: COLLAR, turn: [0, 0, 9 * much], side: 'pair', beats, ...when },
  { bones: HEAD, turn: [-6 * much, 0, 0], hold: 0.5, ...when },
  { bones: /^head$/, turn: [5 * much, 0, 3 * much], beats, ...when },
  { bones: FAN, turn: [0, 0, 5 * much], side: 'pair', beats, ...when },
];

/** Her wings, both alike or one of them: raised, and laid back (less than nothing: brought round ahead of her). A far one is said as it lies, on her right. */
const wings = (up: number, back: number, when: When & { beats?: number; side?: 'pair' | 'struck' | 'far' } = {}): MotionStroke[] => {
  const s = when.side === 'far' ? -1 : 1;
  return [
    { bones: WING, turn: [0, s * back, s * up], side: 'pair', ...when },
    { bones: FAN, turn: [0, 0.6 * s * back, 0.6 * s * up], side: 'pair', late: 0.07, ...when },
  ];
};

export const MOTION: Motion = {
  ...MAN,
  carriage: { hips: 12, chest: 10.5, list: 8, sway: 0.021, bob: 0.013, arms: 20, elbow: 15 },
  breath: { every: 3, chest: 4, shoulders: 4, belly: 1, winded: 1.2 },
  shift: { every: [1.4, 3], over: 0.95, far: 0.04, list: 7.5, turn: 7 },
  gaze: { chest: 0.2, yaw: 62, up: 40, down: 36, hz: 2.3, throws: 1 },
  waves: [
    { bones: /^wing(fore|tip)?[LR]$/, deg: 4, every: 3.6, late: 0.16, deeper: 1.25 },
    { bones: /^(spine|chest|neck|head)$/, deg: 2.6, every: 3.4, late: 0.14, deeper: 1.25 },
  ],
  soft: [...MAN_SOFT, { bones: /^wing(fore|tip)[LR]$/, hz: 2, damp: 0.34, share: 0.35, most: 14 }],
  casts: { much: 1.25 },
  adds: {
    lilith_curse: [
      { from: 2, to: 32, does: [ // sunk back over the hand she curses with
        { bones: HIPS, turn: [0, -7, 5], move: [-0.015, -0.045, -0.02], hold: 0.4 },
        { bones: TRUNK, turn: [-3, -6, -3], hold: 0.4 },
        { bones: HEAD, turn: [5, 4, 8], hold: 0.45 },
      ] },
      { from: 35, to: 74, does: [ // and thrown after it, both wings beaten down behind it
        { bones: HIPS, turn: [5, 9, 0], move: [0, -0.05, 0.04], hold: 0.25 },
        { bones: TRUNK, turn: [9, 8, 4], hold: 0.25 },
        { bones: HEAD, turn: [-9, -6, 9], hold: 0.4 },
        ...wings(-20, 0, { to: 0.6, hold: 0.1 }),
        ...titter(0.8, 5, { from: 0.35 }),
      ] },
    ],
    summon: [ // squatted, she throws up her head and titters for them, and looks from one side to the other for who is coming
      { from: 30, to: 62, does: [
        { bones: TRUNK, turn: [-13, 0, 0], hold: 0.4 },
        { bones: HEAD, turn: [-11, 0, 0], hold: 0.4 },
        { bones: ARM, turn: [-16, 0, 20], side: 'pair', hold: 0.35 },
        { bones: FORE, turn: [-26, 0, 0], side: 'pair', hold: 0.35, from: 0.06 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, 0.045, 0.01], hold: 0.35 },
        ...wings(20, -8, { hold: 0.35 }),
      ] },
      { from: 36, to: 72, does: [...titter(1.3, 6), { bones: HEAD, turn: [0, 24, 6], beats: 1, from: 0.35 }] },
    ],
    lilith_hymn: [ // she sways to what is sung to her
      { from: 8, to: 45, does: [
        { bones: HIPS, turn: [0, 5, 8], beats: 1, move: [0.03, 0, 0] },
        { bones: TRUNK, turn: [0, -4, -7], beats: 1, from: 0.05 },
        { bones: HEAD, turn: [0, 0, 11], beats: 1, from: 0.1 },
      ] },
      { from: 50, to: 90, does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.04, 0.03], hold: 0.25 },
        { bones: TRUNK, turn: [9, 5, 0], hold: 0.25 },
        ...wings(-14, 6, { to: 0.7, hold: 0.15 }),
      ] },
    ],
    lilith_rite: [ // "strode insolently": she stands in her stride with her weight thrown forward, beckons them past her one row after another, and laughs
      { from: 8, to: 44, does: [
        { bones: HIPS, turn: [-4, 8, 6], move: [0.02, -0.02, -0.02], hold: 0.3 },
        { bones: TRUNK, turn: [-6, -7, -4], hold: 0.3 },
        { bones: HEAD, turn: [-4, 0, 10], hold: 0.35 },
      ] },
      { from: 42, to: 96, does: [
        { bones: HIPS, turn: [6, -9, 0], beats: 1.5, move: [0.025, 0, 0.02] },
        { bones: TRUNK, turn: [3, 10, 5], beats: 1.5, from: 0.04 },
        { bones: ARM, turn: [-9, 10, 0], side: 'pair', beats: 1.5, from: 0.06 },
        { bones: FORE, turn: [-24, 10, 0], side: 'pair', beats: 3, from: 0.04 },
        { bones: HAND, turn: [22, 0, 0], side: 'pair', beats: 3, from: 0.1 },
        ...wings(14, 6, { beats: 2 }),
        ...titter(1, 7, { from: 0.3 }),
      ] },
    ],
    lilith_waters: [ // her hands in the water, she hauls at it as at a sheet, first with the one side of her and then with the other
      { from: 26, to: 84, does: [
        { bones: ARM, turn: [17, 0, 0], side: 'struck', beats: 3 },
        { bones: ARM, turn: [-17, 0, 0], side: 'far', beats: 3 },
        { bones: FORE, turn: [-20, 0, 0], side: 'struck', beats: 3, from: 0.03 },
        { bones: FORE, turn: [20, 0, 0], side: 'far', beats: 3, from: 0.03 },
        { bones: TRUNK, turn: [0, -7, 4], beats: 3 },
        { bones: HIPS, turn: [0, 5, 5], beats: 3, from: 0.02, move: [0.018, 0, 0] },
        { bones: HEAD, turn: [-9, 6, 12], beats: 1.5 },
        ...wings(9, -7, { beats: 3 }),
      ] },
    ],
    lilith_waters_burst: [ // it goes up with her, and falls, and she shakes it off
      { from: 15, to: 46, does: [
        { bones: TRUNK, turn: [-9, 0, 0], hold: 0.35 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, 0.02, 0.015], hold: 0.3 },
        { bones: ARM, turn: [0, 0, -15], side: 'pair', beats: 2 },
        ...wings(-22, 0, { beats: 1.5 }),
      ] },
      { from: 34, to: 66, does: [
        { bones: HIPS, turn: [5, 0, 0], move: [0, -0.05, 0], hold: 0.2 },
        { bones: TRUNK, turn: [6, 9, 0], beats: 2.5 },
        { bones: HEAD, turn: [0, 18, 8], beats: 3, from: 0.05 },
      ] },
    ],
    lilith_embrace: [ // she has it by the throat, and wrings it, her cheek laid to it
      { from: 40, to: 80, does: [
        { bones: HIPS, turn: [4, 0, 0], move: [0, -0.045, -0.02], hold: 0.35 },
        { bones: TRUNK, turn: [7, 0, 0], hold: 0.35 },
        { bones: TRUNK, turn: [0, 8, 4], beats: 3 },
        { bones: HEAD, turn: [4, 6, 13], hold: 0.45 },
        { bones: ARM, turn: [-7, 0, 0], side: 'own', beats: 3 },
        ...wings(10, -22, { hold: 0.35 }),
      ] },
    ],
    lilith_tear: [ // come down on all fours, she looks up over her claws, rakes the floor and gathers for another
      { from: 38, to: 78, does: [
        { bones: HEAD, turn: [-14, 0, 0], hold: 0.45 },
        { bones: HEAD, turn: [0, 9, 11], beats: 1 },
        { bones: TRUNK, turn: [0, 8, 4], beats: 2 },
        { bones: HIPS, turn: [0, -7, -5], beats: 2, move: [0.02, 0, 0] },
        { bones: FORE, turn: [-24, 0, 0], side: 'struck', beats: 1, to: 0.7 },
        { bones: FORE, turn: [-24, 0, 0], side: 'far', beats: 1, from: 0.3 },
        ...wings(-11, 7, { beats: 1.5 }),
      ] },
    ],
    speak: [ // she titters, and paws at you with it
      { from: 0, to: 54, does: [
        ...titter(1, 4),
        { bones: HEAD, turn: [0, 5, 13], hold: 0.45 },
        { bones: HIPS, turn: [0, 0, 5], move: [0.02, -0.02, 0], hold: 0.35 },
        { bones: ARM, turn: [-24, 0, 6], to: 0.7, hold: 0.35 },
        { bones: FORE, turn: [-38, 0, 0], from: 0.04, to: 0.74, hold: 0.35 },
        { bones: HAND, turn: [24, 0, 0], from: 0.12, to: 0.72, beats: 2 },
      ] },
    ],
    arrive: [
      { from: 20, to: 112, does: [ // "to squat leeringly": she rocks on her heels, lays her head over to one side and to the other, and shakes with it
        { bones: HIPS, turn: [0, 7, 5], beats: 1.5, move: [0.03, 0, 0] },
        { bones: TRUNK, turn: [0, -9, -6], beats: 1.5, from: 0.03 },
        { bones: HEAD, turn: [-5, 9, 20], beats: 1.5, from: 0.06 },
        { bones: FORE, turn: [-26, 0, 0], side: 'struck', from: 0.1, to: 0.5 },
        { bones: HAND, turn: [22, 0, 0], side: 'struck', from: 0.14, to: 0.5, beats: 2.5 },
        { bones: FORE, turn: [-26, 0, 0], side: 'far', from: 0.5, to: 0.95 },
        { bones: HAND, turn: [22, 0, 0], side: 'far', from: 0.54, to: 0.95, beats: 2.5 },
        ...wings(10, 0, { beats: 2 }),
      ] },
      { from: 50, to: 108, does: titter(1.5, 9) },
      { from: 104, to: 156, does: [ // and uncoils: her hips first, her shoulders rolled up after them, her head last
        { bones: HIPS, turn: [-7, 9, 6], move: [0.02, 0, 0.02], hold: 0.15, to: 0.75 },
        { bones: TRUNK, turn: [9, -9, -5], hold: 0.15, to: 0.6 },
        { bones: TRUNK, turn: [-8, 5, 0], hold: 0.2, from: 0.45 },
        { bones: HEAD, turn: [14, 0, 0], hold: 0.2, to: 0.65 },
        { bones: HEAD, turn: [-10, 0, 12], hold: 0.25, from: 0.5 },
        ...wings(9, -6, { from: 0.35, hold: 0.15 }),
      ] },
    ],
    phase: [ // unveiled, she laughs over you with all of it, and beats what she has shown you
      { from: 62, to: 126, does: [
        ...titter(1.3, 9),
        { bones: HIPS, turn: [0, 6, 7], beats: 1.5, move: [0.03, 0, 0] },
        { bones: TRUNK, turn: [0, -5, -6], beats: 1.5, from: 0.04 },
        { bones: HEAD, turn: [0, 7, 15], beats: 1.5, from: 0.08 },
        { bones: ARM, turn: [0, -12, 14], side: 'pair', beats: 2 },
        { bones: FORE, turn: [-16, 0, 0], side: 'pair', beats: 2, from: 0.05 },
        ...wings(-20, -8, { beats: 2 }),
      ] },
    ],
    stagger: [ // knocked all abroad: her claws and her wings snatch at the air for something to hold by
      { from: 1, to: 34, does: [
        { bones: HIPS, turn: [-6, 0, 6], move: [0.02, -0.035, -0.045], hold: 0.15 },
        { bones: TRUNK, turn: [-6, 9, 6], beats: 1 },
        { bones: ARM, turn: [-26, 0, 24], side: 'pair', hold: 0.15, to: 0.8 },
        { bones: FORE, turn: [-30, 0, 0], side: 'pair', beats: 1.5, from: 0.06 },
        ...wings(24, -8, { beats: 1.5 }),
      ] },
    ],
    death: [
      { from: 8, to: 50, does: [ // she claws at the air above her, hand over hand
        { bones: ARM, turn: [-15, 0, 12], side: 'pair', beats: 2.5 },
        { bones: FORE, turn: [-32, 0, 0], side: 'struck', beats: 2.5 },
        { bones: FORE, turn: [32, 0, 0], side: 'far', beats: 2.5 },
        { bones: TRUNK, turn: [0, 9, 6], beats: 2.5 },
        { bones: HEAD, turn: [0, 12, 8], beats: 2.5, from: 0.03 },
        ...wings(18, 0, { beats: 2.5 }),
      ] },
      { from: 46, to: 130, does: [ // and then they come down, stretched out still for a hold, and her head between them, and the black water has her
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.05, 0.02], hold: 0.6 },
        { bones: ARM, turn: [36, 0, -16], side: 'pair', hold: 0.6 },
        { bones: FORE, turn: [-20, 0, 0], side: 'pair', hold: 0.6, from: 0.03 },
        { bones: HAND, turn: [-16, 0, 0], side: 'pair', hold: 0.6, from: 0.06 },
        { bones: TRUNK, turn: [12, 3, 4], hold: 0.6, from: 0.04 },
        { bones: HEAD, turn: [21, 0, 5], hold: 0.55, from: 0.07 },
        ...wings(-26, 0, { hold: 0.55, from: 0.02 }),
      ] },
    ],
  },
  hurt: { // a cat's answer: she bends round it and spits, and she is no weight at all: what strikes her throws her
    give: 1.35, back: 1.15, looks: 0.45, slow: 0.85,
    knock: { far: 0.05, hz: 1.9, damp: 0.75, tilt: 3 },
    own: [
      cries(20, 0.7),
      { at: /^hips$/, over: 0.95, does: [ // her haunches are knocked from under her: down into her knees, and her wings flung out to hold her up
        { bones: HIPS, turn: [0, 8, -15], move: [-0.055, -0.075, 0], hold: 0.2 },
        { bones: TRUNK, turn: [5, -4, 7], hold: 0.2 },
        { bones: ARM, turn: [-6, 0, -28], side: 'far', from: 0.03, hold: 0.25 },
        ...wings(-12, -10, { hold: 0.15 }),
      ] },
      { at: /^chest$/, over: 1.05, does: [ // her breast caves, and both wings are clapped to in front of it
        { bones: TRUNK, turn: [10, 0, 0], hold: 0.3 },
        { bones: COLLAR, turn: [0, -14, 9], side: 'pair', hold: 0.3 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.035, -0.03], hold: 0.25 },
        ...wings(6, -40, { hold: 0.35 }),
      ] },
      { at: /^head$/, not: /^jaw$/, over: 1, does: [ // she reels, and the claws of the far hand go out blind at whoever it was: once, and back across
        { bones: TRUNK, turn: [-6, -9, 8], to: 0.6, hold: 0.2 },
        { bones: HIPS, turn: [0, -6, 0], move: [-0.02, -0.035, -0.02], to: 0.7, hold: 0.2 },
        { bones: ARM, turn: [-52, 16, 0], side: 'far', from: 0.1, hold: 0.15 },
        { bones: FORE, turn: [-30, 0, 0], side: 'far', from: 0.08, to: 0.5, hold: 0.1 },
        { bones: HAND, turn: [26, 0, 0], side: 'far', from: 0.2, to: 0.8, beats: 1 },
        ...wings(17, 0, { side: 'struck', hold: 0.25 }),
      ] },
      { at: /^jaw$/, over: 1.05, does: [ // her chin is knocked up and she is set back on her heels by it, and then she shakes it, and tries if it still shuts
        { bones: TRUNK, turn: [-9, 6, -5], to: 0.6, hold: 0.2 },
        { bones: HIPS, turn: [0, 0, 0], move: [0.02, -0.04, -0.045], to: 0.75, hold: 0.25 },
        { bones: HEAD, turn: [3, 13, 6], beats: 2, from: 0.36 },
        { bones: /^jaw$/, turn: [13, 0, 0], beats: 2.5, from: 0.34 },
        ...wings(-18, 6, { hold: 0.25 }),
      ] },
      { at: /^arm[LR]$/, over: 1, does: [ // the shoulder is wrung away and gone in under its wing, and she spits over it
        { bones: TRUNK, turn: [7, -13, 9], hold: 0.3 },
        { bones: HIPS, turn: [0, -7, 5], move: [-0.03, -0.03, 0], hold: 0.25 },
        { bones: HEAD, turn: [-10, 14, 0], from: 0.12, hold: 0.35 },
        ...wings(4, -34, { side: 'struck', hold: 0.35 }),
        ...wings(18, 8, { side: 'far', hold: 0.2 }),
      ] },
      { at: /^fore[LR]$/, over: 1, does: [ // she doubles up over it with it caught in to her, and licks at it
        { bones: TRUNK, turn: [15, 0, -4], hold: 0.35 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.05, -0.045], hold: 0.3 },
        { bones: HEAD, turn: [13, 9, -7], from: 0.14, hold: 0.35 },
        { bones: HEAD, turn: [7, 0, 0], from: 0.3, to: 0.85, beats: 3 },
        ...wings(-20, 5, { hold: 0.35 }),
      ] },
      { at: /^hand[LR]$/, over: 0.9, does: [ // a burnt paw: whipped away, and shaken
        { bones: ARM, turn: [-20, 0, 16], to: 0.75, hold: 0.25 },
        { bones: FORE, turn: [-24, 0, 14], from: 0.08, beats: 3.5 },
        { bones: HAND, turn: [26, 0, 0], from: 0.12, beats: 3.5 },
        { bones: TRUNK, turn: [-8, -8, -5], to: 0.8, hold: 0.25 },
        { bones: HIPS, turn: [0, -6, 0], move: [-0.025, 0, -0.03], to: 0.85, hold: 0.25 },
        ...wings(-24, 0, { side: 'far', hold: 0.2, to: 0.7 }),
      ] },
      { at: /^thigh[LR]$/, over: 1.05, does: [ // the leg goes: she is down on her haunches over it, the far claws nearly to the floor, her wings beating to bring her up
        { bones: HIPS, turn: [5, 0, 10], move: [-0.03, -0.1, 0], hold: 0.25 },
        { bones: TRUNK, turn: [8, -5, -6], hold: 0.25 },
        { bones: HEAD, turn: [-13, 0, 0], from: 0.1, hold: 0.3 },
        { bones: ARM, turn: [-18, 0, -12], side: 'far', from: 0.04, hold: 0.25 },
        ...wings(15, -5, { beats: 1.5 }),
      ] },
      { at: /^shin[LR]$/, over: 1, does: [ // she is tipped over it to that side, one wing beaten down to stop her and the other flung up
        { bones: HIPS, turn: [0, 0, -12], move: [0.05, -0.05, 0], hold: 0.2 },
        { bones: TRUNK, turn: [6, 6, -15], hold: 0.25 },
        { bones: HEAD, turn: [4, 0, 14], from: 0.12, hold: 0.3 },
        { bones: ARM, turn: [0, 0, -40], side: 'far', hold: 0.2 },
        ...wings(-12, 6, { side: 'struck', hold: 0.2 }),
        ...wings(14, -4, { side: 'far', hold: 0.2 }),
      ] },
      { at: /^foot[LR]$/, over: 1.15, does: [ // off the floor with her: up and back from it, all her claws in the air, and her eyes on the place
        { bones: HIPS, turn: [0, -5, 6], move: [-0.03, 0.04, -0.05], hold: 0.2, to: 0.8 },
        { bones: TRUNK, turn: [6, 0, 6], hold: 0.25 },
        { bones: HEAD, turn: [13, 10, 0], from: 0.06, hold: 0.35 },
        { bones: ARM, turn: [-22, 0, 24], side: 'pair', hold: 0.2 },
        { bones: FORE, turn: [-36, 0, 0], side: 'pair', from: 0.05, hold: 0.2 },
        ...wings(11, -12, { hold: 0.2, to: 0.75 }),
      ] },
    ],
  },
  habits: [
    { every: [2.2, 4.8], over: 1.7, does: [ // her head laid right over
      { bones: HEAD, turn: [-2, 7, 14], hold: 0.45, late: 0.08 },
      { bones: TRUNK, turn: [0, 3, -4], hold: 0.35, from: 0.08 },
    ] },
    { every: [3.5, 7], over: 1.3, does: titter(1, 5) },
    { every: [3.5, 7], over: 2.6, does: [ // she sinks down over her knees, looking up at you, and comes up out of it
      { bones: HIPS, turn: [7, 0, 0], move: [0, -0.1, -0.015], hold: 0.3 },
      { bones: TRUNK, turn: [8, 0, 0], hold: 0.3 },
      { bones: HEAD, turn: [-10, 0, 0], hold: 0.35 },
      { bones: ARM, turn: [-14, 0, 9], side: 'pair', hold: 0.35, from: 0.05 },
      ...wings(9, 0, { hold: 0.3 }),
    ] },
    { every: [4, 7.5], over: 1.6, does: [ // one shoulder rolled, and the other
      { bones: COLLAR, turn: [0, 11, 13], to: 0.7 },
      { bones: COLLAR, turn: [0, -11, -13], side: 'far', from: 0.3 },
      { bones: CHEST, turn: [0, 8, 5], beats: 1 },
    ] },
    { every: [3.5, 7], over: 1.5, does: [ // she paws, with one hand
      { bones: ARM, turn: [-26, 0, 5], hold: 0.35 },
      { bones: FORE, turn: [-40, 0, 0], from: 0.05, hold: 0.35 },
      { bones: HAND, turn: [26, 0, 0], from: 0.2, to: 0.9, beats: 2 },
    ] },
    { every: [3, 6], over: 1.3, from: 1, does: wings(20, -6, { beats: 1.5 }) },
  ],
};
