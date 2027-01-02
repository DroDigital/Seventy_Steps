/**
 * "A hideous hollow breathing", slow and deep; a heavy stagger, the trunk rolled over each foot, the arms loose from the shoulders. A thing
 * long dead that takes itself for a man: nothing in it holds quite fast, and all it does is begun a little too late and goes a little too far.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { FINGERS, MAN } from '../motionKinds';
import { ARM, COLLAR, FORE, HAND, HEAD, TRUNK } from '../motionRigs';
import type { Motion } from '../motionTypes';

const HIPS = /^hips$/;
const JAW = /^jaw$/;

export const MOTION: Motion = {
  ...MAN,
  skin: [{ of: /^thigh/, not: /^f\d/ }, { of: /^thigh/, not: /^tail/, claims: true }], // (its maker hung its thighs in part on its fingers, and on the tails of its coat: as its leg gave, its trousers flew out with those)
  steps: { turn: { hips: 0.5, chest: 0.14, feet: 0.56 }, stride: [0.72, 1.3], lift: 0.05, quick: 1.15 },
  carriage: { hips: 7, chest: 5, list: 8, sway: 0.027, bob: 0.017, arms: 16, elbow: 5 },
  breath: { every: 4.6, chest: 4.8, shoulders: 5, belly: 1.2, winded: 0.9 },
  shift: { every: [2.4, 5.5], over: 1.5, far: 0.037, list: 5.4, turn: 4 },
  gaze: { chest: 0.2, yaw: 54, up: 34, down: 34, hz: 1.1 },
  lean: { start: 0.5, pace: 5.5, most: 12 },
  soft: [
    { bones: /^head$/, hz: 1.9, damp: 0.45, share: 0.32, most: 13 },
    { bones: /^hand[LR]$/, hz: 2.8, damp: 0.36, share: 0.5, most: 22 },
    { bones: FINGERS, hz: 4, damp: 0.34, share: 0.5, most: 20 },
  ],
  casts: {
    much: 1,
    blows: { // "I did not shriek, but all the fiendish ghouls that ride the night-wind shrieked for me": it goes through him, he does not give it. He is drawn up on the breath as if by a string, further and further back, and dropped.
      outsider_shriek: [
        { at: 0.4, ahead: 0.008, up: -0.034, lean: 9, nod: 10, raise: -3 },
        { at: 1, ahead: -0.012, up: -0.02, lean: -9, nod: -10, raise: 9, shake: 0.6 },
        { at: 1.6, ahead: -0.006, up: -0.03, lean: -13, tilt: 5, nod: -15, cock: 6, raise: 12, shake: 1.8 },
        { at: 2, ahead: -0.006, up: -0.03, lean: -12, tilt: -4, nod: -13, cock: -5, raise: 11, shake: 2.2 },
        { at: 2.36, ahead: 0.018, up: -0.05, lean: 15, nod: 18, raise: -7 },
        { at: 2.7, up: -0.012, lean: 4, nod: 7, raise: 3 },
      ],
    },
  },
  adds: {
    outsider_shriek: [{ // the arms are not held up alike, and not still: the one is hauled higher, the other sinks and is snatched up after it, the paws opened wide
      from: 8, to: 72,
      does: [
        { bones: /^armR$/, turn: [0, 0, -24], side: 'own', to: 0.86, hold: 0.45 },
        { bones: /^foreR$/, turn: [0, 0, 11], side: 'own', beats: 4, from: 0.1, to: 0.86 },
        { bones: /^handR$/, turn: [0, 0, -34], side: 'own', from: 0.05, to: 0.84, hold: 0.55 },
        { bones: /^armL$/, turn: [0, 0, -17], side: 'own', from: 0.08, to: 0.56, hold: 0.2 },
        { bones: /^armL$/, turn: [0, 0, 26], side: 'own', from: 0.4, to: 0.95, hold: 0.35 },
        { bones: /^foreL$/, turn: [0, 0, 10], side: 'own', beats: 5, from: 0.14, to: 0.9 },
        { bones: /^handL$/, turn: [0, 0, 30], side: 'own', from: 0.14, to: 0.92, hold: 0.5 },
        { bones: JAW, turn: [16, 0, 0], from: 0.04, to: 0.9, hold: 0.6 },
        { bones: TRUNK, turn: [0, 3, 5], side: 'own', beats: 1, from: 0.08, to: 0.9 },
        { bones: TRUNK, turn: [-4, 0, 0], side: 'own', from: 0.1, to: 0.84, hold: 0.55 },
        { bones: HEAD, turn: [0, 7, 0], side: 'own', beats: 3, from: 0.2, to: 0.92 },
        { bones: HEAD, turn: [-7, 0, 0], side: 'own', from: 0.1, to: 0.86, hold: 0.5 },
      ],
    }],
    outsider_topple: [
      { // swaying on his heels, his arms coming up by themselves for a balance he no longer has
        from: 8, to: 46,
        does: [
          { bones: TRUNK, turn: [-3.5, 0, 0], side: 'own', to: 0.95, hold: 0.5 },
          { bones: TRUNK, turn: [0, 0, 6], side: 'own', beats: 1, to: 0.94 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.034, 0, 0], side: 'own', beats: 1, to: 0.92 },
          { bones: HEAD, turn: [-5, 0, 8], side: 'own', beats: 1, from: 0.1, to: 1 },
          { bones: HEAD, turn: [-5, 0, 0], side: 'own', from: 0.06, to: 0.98, hold: 0.45 },
          { bones: /^armR$/, turn: [12, 0, -12], side: 'own', from: 0.04, to: 0.74, hold: 0.25 },
          { bones: /^foreR$/, turn: [-14, 0, 0], side: 'own', from: 0.12, to: 0.82, hold: 0.25 },
          { bones: /^armL$/, turn: [14, 0, 14], side: 'own', from: 0.36, to: 1, hold: 0.25 },
          { bones: /^foreL$/, turn: [-14, 0, 0], side: 'own', from: 0.44, to: 1, hold: 0.2 },
          { bones: JAW, turn: [16, 0, 0], from: 0.1, to: 0.95, hold: 0.5 },
        ],
      },
      { from: 58, to: 98, does: [{ bones: HEAD, turn: [9, 0, 8], side: 'own', to: 0.7, hold: 0.4 }, { bones: HEAD, turn: [-6, 0, -5], side: 'own', from: 0.55, to: 1, hold: 0.2 }] }, // his head hangs, and is brought up
    ],
    outsider_stumble: [
      { // a step's worth back on his heels, all but over, before he comes
        from: 1, to: 38,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.016, -0.01, -0.045], side: 'own', to: 0.95, hold: 0.35 },
          { bones: TRUNK, turn: [-6, 0, -4], side: 'own', from: 0.04, to: 0.97, hold: 0.35 },
          { bones: HEAD, turn: [-6, 0, 8], side: 'own', from: 0.16, hold: 0.3 },
          { bones: /^armR$/, turn: [-15, 0, -12], side: 'own', from: 0.12, hold: 0.3 },
          { bones: /^foreR$/, turn: [-18, 0, 0], side: 'own', from: 0.22, hold: 0.25 },
          { bones: /^armL$/, turn: [-12, 0, 22], side: 'own', from: 0.26, hold: 0.25 },
          { bones: /^foreL$/, turn: [-20, 0, 0], side: 'own', from: 0.36, hold: 0.2 },
        ],
      },
      { // and has to get his breath before he can lift his head
        from: 74, to: 116,
        does: [
          { bones: HEAD, turn: [9, 0, 7], side: 'own', to: 0.85, hold: 0.4 },
          { bones: TRUNK, turn: [4, 0, 4], side: 'own', to: 0.8, hold: 0.35 },
          { bones: /^armR$/, turn: [20, 0, 0], side: 'own', from: 0.05, to: 0.8, hold: 0.3 },
          { bones: /^armL$/, turn: [13, 0, 0], side: 'own', from: 0.16, to: 0.9, hold: 0.3 },
        ],
      },
    ],
    outsider_clutch: [
      { // the paws feel ahead of him, one before the other
        from: 10, to: 37,
        does: [
          { bones: TRUNK, turn: [-3, -5, 0], side: 'own', to: 0.95, hold: 0.4 },
          { bones: HEAD, turn: [0, 4, 9], side: 'own', from: 0.1, hold: 0.4 },
          { bones: /^armR$/, turn: [-13, 0, 0], side: 'own', from: 0.12, hold: 0.35 },
          { bones: /^foreL$/, turn: [-12, 6, 0], side: 'own', from: 0.3, hold: 0.25 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.012, -0.018], side: 'own', hold: 0.4 },
        ],
      },
      { from: 47, to: 86, does: [{ bones: HEAD, turn: [7, 0, -10], side: 'own', to: 0.8, hold: 0.4 }, { bones: TRUNK, turn: [3, 5, -3], side: 'own', from: 0.04, to: 0.75, hold: 0.35 }] },
    ],
    outsider_rake: [{ from: 44, to: 82, does: [{ bones: HEAD, turn: [7, 0, -11], side: 'own', hold: 0.35 }, { bones: TRUNK, turn: [3, 0, -3], side: 'own', from: 0.05, to: 0.9 }] }],
    outsider_lurch: [{ from: 42, to: 82, does: [{ bones: HEAD, turn: [8, 0, 11], side: 'own', to: 0.85, hold: 0.4 }, { bones: TRUNK, turn: [3, 0, 4], side: 'own', from: 0.04, to: 0.8, hold: 0.3 }, { bones: /^armR$/, turn: [14, 0, 0], side: 'own', from: 0.1, to: 0.8, hold: 0.3 }] }],
    phase: [ // "I tried to raise my hand to shut out the sight ... my arm could not fully obey my will": he shrinks back from it, his face turned away, the arm shaking; "so that I had to stagger forward"
      {
        from: 2, to: 50,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.01, -0.018, -0.035], side: 'own', hold: 0.5 },
          { bones: TRUNK, turn: [-5, 5, 0], side: 'own', to: 0.96, hold: 0.5 },
          { bones: HEAD, turn: [0, 11, -7], side: 'own', from: 0.12, hold: 0.5 },
          { bones: /^foreR$/, turn: [8, 0, 0], side: 'own', beats: 4, from: 0.26, to: 0.94 },
          { bones: /^armL$/, turn: [-16, 0, 14], side: 'own', from: 0.3, hold: 0.4 },
          { bones: /^foreL$/, turn: [-30, 0, 0], side: 'own', from: 0.36, hold: 0.35 },
        ],
      },
      { from: 42, to: 84, does: [{ bones: HIPS, turn: [0, 0, 0], move: [0, -0.045, 0.03], side: 'own', to: 0.85, hold: 0.25 }, { bones: TRUNK, turn: [6, 0, 5], side: 'own', from: 0.03, to: 0.9, hold: 0.25 }, { bones: HEAD, turn: [6, 0, 9], side: 'own', from: 0.12, hold: 0.3 }] },
    ],
    arrive: [
      { // the paw put out, and the rest of him goes with it
        from: 304, to: 384,
        does: [
          { bones: TRUNK, turn: [3, 4, 2], side: 'own', hold: 0.4 },
          { bones: /^armR$/, turn: [-8, 0, 0], side: 'own', hold: 0.4 },
          { bones: /^handR$/, turn: [-18, 0, 0], side: 'own', from: 0.15, hold: 0.45 },
          { bones: HEAD, turn: [0, -3, 9], side: 'own', from: 0.12, hold: 0.4 },
          { bones: /^foreR$/, turn: [5, 0, 0], side: 'own', beats: 5, from: 0.25, to: 0.85 },
          { bones: /^armL$/, turn: [-14, 0, 6], side: 'own', from: 0.2, to: 0.95, hold: 0.35 },
          { bones: /^foreL$/, turn: [-22, 0, 0], side: 'own', from: 0.28, hold: 0.3 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.008, 0.024], side: 'own', hold: 0.4 },
        ],
      },
      { from: 374, to: 438, does: [{ bones: HEAD, turn: [9, 0, -9], side: 'own', hold: 0.35 }, { bones: TRUNK, turn: [4, 0, -4], side: 'own', to: 0.9, hold: 0.3 }, { bones: HIPS, turn: [0, 0, 0], move: [0.024, -0.016, 0], side: 'own', to: 0.95, hold: 0.35 }] },
    ],
    death: [
      { from: 0, to: 30, does: [ // it goes through him, and there is nothing in him to take it: he is straightened like a thing on a string, his arms swung out and his head let fall back
        { bones: TRUNK, turn: [-7, 0, 3], side: 'own', hold: 0.15 },
        { bones: HEAD, turn: [-9, 0, -5], side: 'own', from: 0.08, hold: 0.15 },
        { bones: ARM, turn: [8, 0, 20], side: 'pair', from: 0.04, hold: 0.1 },
        { bones: HAND, turn: [16, 0, 0], side: 'pair', beats: 2, from: 0.1, hold: 0.2 },
      ] },
      { // the paw meets "a cold and unyielding surface of polished glass": he comes close to it, his head laid aside, and the other hand comes up as the one in the glass does
        from: 22, to: 300,
        does: [
          { bones: TRUNK, turn: [5, 3, 0], side: 'own', hold: 0.75 },
          { bones: HEAD, turn: [0, -2, 10], side: 'own', from: 0.02, hold: 0.75 },
          { bones: /^handR$/, turn: [-30, 0, 0], side: 'own', from: 0.03, hold: 0.75 },
          { bones: /^foreR$/, turn: [4, 0, 0], side: 'own', beats: 15, from: 0.03 },
          { bones: /^armL$/, turn: [-24, 0, 5], side: 'own', from: 0.04, hold: 0.7 },
          { bones: /^foreL$/, turn: [-46, 0, 0], side: 'own', from: 0.06, hold: 0.7 },
          { bones: JAW, turn: [16, 0, 0], from: 0.03, hold: 0.7 },
        ],
      },
      { // and it takes the strength out of his knees: he goes down before it, the paw sliding down the glass after him and his face last, still turned up to what is there
        from: 46, to: 330,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.02, -0.17, 0.02], side: 'own', hold: 0.75 },
          { bones: TRUNK, turn: [6, 0, 5], side: 'own', from: 0.02, hold: 0.75 },
          { bones: HEAD, turn: [-9, 0, 4], side: 'own', from: 0.03, hold: 0.75 },
          { bones: /^armR$/, turn: [-6, 0, 0], side: 'own', from: 0.01, hold: 0.75 },
        ],
      },
    ],
    run: [{ from: 0, to: 46, round: true, does: [ // he falls onto the left foot and is dragged up off it by the right
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.016, 0], side: 'own', beats: 1 },
      { bones: TRUNK, turn: [2, 0, -3.5], side: 'own', beats: 1, from: 0.03 },
      { bones: HEAD, turn: [3, 0, -6], side: 'own', beats: 1, from: 0.1 },
    ] }],
    walk: [{ from: 0, to: 70, round: true, does: [
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.012, 0], side: 'own', beats: 1 },
      { bones: TRUNK, turn: [1.5, 0, -3], side: 'own', beats: 1, from: 0.03 },
      { bones: HEAD, turn: [3, 0, -6], side: 'own', beats: 1, from: 0.1 },
    ] }],
  },
  aside: [ // he does not step: he falls that way, doubled up and low, and has to throw an arm out at the end of it to stay on his feet
    { bones: TRUNK, turn: [9, 0, 0], side: 'own', to: 0.95, hold: 0.45 },
    { bones: HIPS, turn: [0, 0, 0], move: [0, -0.07, 0], side: 'own', to: 0.8, hold: 0.4 },
    { bones: HEAD, turn: [8, 0, 0], side: 'own', from: 0.05, to: 0.6, hold: 0.3 },
    { bones: ARM, turn: [-10, 0, 46], from: 0.42, to: 1, hold: 0.25 },
    { bones: FORE, turn: [-16, 0, 0], from: 0.46, to: 1, hold: 0.2 },
    { bones: TRUNK, turn: [0, 0, -9], from: 0.42, to: 1, hold: 0.25 },
  ],
  hurt: { // rotten in every joint: what is struck flies loose and swings on, and he nearly goes over with it before he has hauled himself upright
    give: 1.4, back: 0.75, damp: 0.5, pain: 0.6, guard: 0.8, draws: 0.25, looks: 0.25, slow: 1.05, clip: 0.4, knock: { far: 0.05, hz: 1.1, damp: 0.5, tilt: 3.5 },
    own: [
      { // the neck does not hold: the head goes over onto the far shoulder, lies there, and is thrown up again too far
        at: /^head$/, not: JAW, over: 1.6,
        does: [
          { bones: HEAD, turn: [5, 2, 9], from: 0.05, to: 0.84, hold: 0.5 },
          { bones: HEAD, turn: [-6, 0, -6], from: 0.7, to: 1, hold: 0.15 },
          { bones: TRUNK, turn: [2, 0, 3], from: 0.02, to: 0.8, hold: 0.4 },
          { bones: ARM, turn: [0, 0, -20], side: 'far', from: 0.08, to: 0.8, hold: 0.3 },
        ],
      },
      { // the jaw is knocked off its hinge, and is worked back
        at: JAW, over: 1.5,
        does: [
          { bones: JAW, turn: [17, 13, 0], from: 0.04, to: 0.8, hold: 0.6 },
          { bones: HEAD, turn: [-7, -11, 5], to: 0.7, hold: 0.45 },
          { bones: HEAD, turn: [5, 4, 0], beats: 2, from: 0.62, to: 1 },
          { bones: TRUNK, turn: [-3, -5, 0], to: 0.75, hold: 0.4 },
        ],
      },
      { // the hollow breath is knocked out of it: the breast falls in, the head drops onto it; and it is drawn in again with all of the back
        at: /^chest$/, over: 1.7,
        does: [
          { bones: TRUNK, turn: [5, 0, 0], along: true, from: 0.06, to: 0.66, hold: 0.45 },
          { bones: HEAD, turn: [7, 0, 0], along: true, from: 0.1, to: 0.72, hold: 0.45 },
          { bones: COLLAR, turn: [0, -9, 9], side: 'pair', from: 0.05, to: 0.6, hold: 0.45 },
          { bones: JAW, turn: [18, 0, 0], from: 0.06, to: 0.95, hold: 0.6 },
          { bones: TRUNK, turn: [-4, 0, 0], from: 0.6, to: 1, hold: 0.3 },
          { bones: HEAD, turn: [-6, 0, 0], from: 0.64, to: 1, hold: 0.25 },
        ],
      },
      { // it breaks in the middle, and hangs over it
        at: /^hips$/, over: 1.6,
        does: [
          { bones: TRUNK, turn: [15, 0, 0], along: true, from: 0.05, to: 0.94, hold: 0.45 },
          { bones: HEAD, turn: [6, 0, 5], from: 0.14, hold: 0.45 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.05, -0.03], along: true, to: 0.92, hold: 0.45 },
          { bones: ARM, turn: [-14, 0, 6], side: 'far', from: 0.12, to: 0.9, hold: 0.4 },
        ],
      },
      { // the shoulder drops as if nothing held it up, all of him hung over from it, the arm swinging from the one thread; and he turns to it as to a thing he had forgotten
        at: /^arm[LR]$/, over: 1.6,
        does: [
          { bones: COLLAR, turn: [0, 14, -18], to: 0.85, hold: 0.55 },
          { bones: TRUNK, turn: [3, 9, -12], from: 0.02, to: 0.9, hold: 0.5 },
          { bones: ARM, turn: [18, 0, 0], beats: 2.5, from: 0.05, to: 0.95 },
          { bones: HAND, turn: [20, 0, 0], beats: 4, from: 0.08, to: 0.9 },
          { bones: HEAD, turn: [9, 12, 5], from: 0.12, to: 0.95, hold: 0.45 },
        ],
      },
      { // struck below the elbow it is flung wide, and what is below the elbow goes round like a flail on that; till the other paw has caught it
        at: /^fore[LR]$/, over: 1.6,
        does: [
          { bones: ARM, turn: [-10, 0, 46], to: 0.7, hold: 0.5 },
          { bones: FORE, turn: [34, 0, 26], beats: 2.5, from: 0.03, to: 0.72 },
          { bones: HAND, turn: [26, 0, 0], beats: 4, from: 0.06, to: 0.9 },
          { bones: TRUNK, turn: [2, 9, 8], to: 0.7, hold: 0.4 },
          { bones: HEAD, turn: [4, 16, 0], from: 0.05, to: 0.95, hold: 0.5 },
          { bones: ARM, turn: [-30, -24, 0], side: 'far', from: 0.36, to: 1, hold: 0.35 },
          { bones: FORE, turn: [-52, -10, 0], side: 'far', from: 0.38, to: 1, hold: 0.35 },
        ],
      },
      { // the paw he takes up before his face, and stands bowed over that, as if he saw for the first time what it is that he has for a hand
        at: /^hand[LR]$/, over: 1.7,
        does: [
          { bones: ARM, turn: [-40, -12, 4], from: 0.02, to: 0.84, hold: 0.55 },
          { bones: FORE, turn: [-66, 0, 0], from: 0.03, to: 0.86, hold: 0.55 },
          { bones: HAND, turn: [30, 0, 0], beats: 3, from: 0.04, to: 0.5 },
          { bones: HAND, turn: [-26, 0, 0], from: 0.4, to: 0.95, hold: 0.5 },
          { bones: TRUNK, turn: [7, -5, 4], to: 0.9, hold: 0.5 },
          { bones: HEAD, turn: [13, 8, 4], from: 0.06, to: 0.95, hold: 0.5 },
          { bones: ARM, turn: [14, 0, -12], side: 'far', from: 0.04, to: 0.85, hold: 0.4 },
        ],
      },
      { // the leg folds, and he goes down over it on that side, the paw on that side let down for the floor and the other thrown up
        at: /^thigh[LR]$/, over: 1.6,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.045, -0.15, -0.015], to: 0.92, hold: 0.5 },
          { bones: TRUNK, turn: [5, 0, -14], from: 0.02, to: 0.92, hold: 0.45 },
          { bones: HEAD, turn: [4, 0, 15], from: 0.08, hold: 0.4 },
          { bones: ARM, turn: [-6, 0, 26], from: 0.03, to: 0.9, hold: 0.45 },
          { bones: ARM, turn: [-16, 0, -62], side: 'far', from: 0.02, to: 0.52, hold: 0.2 },
          { bones: FORE, turn: [-24, 0, 0], side: 'far', beats: 2.5, from: 0.1, to: 0.9 },
        ],
      },
      { // the foot is struck from under him: he pitches after it on his face, both paws out before him to fall on, and does not quite fall
        at: /^shin[LR]$/, over: 1.5,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [-0.02, -0.06, 0.05], to: 0.88, hold: 0.45 },
          { bones: TRUNK, turn: [17, 0, 3], from: 0.01, to: 0.88, hold: 0.45 },
          { bones: HEAD, turn: [-24, 0, 0], from: 0.05, to: 0.95, hold: 0.45 },
          { bones: ARM, turn: [-62, 0, 8], side: 'pair', from: 0.03, to: 0.9, hold: 0.4 },
          { bones: FORE, turn: [-12, 0, 0], side: 'pair', beats: 2, from: 0.1, to: 0.95 },
          { bones: HAND, turn: [-34, 0, 0], side: 'pair', from: 0.08, to: 0.9, hold: 0.4 },
        ],
      },
      { // he hobbles off it, all of him over the other
        at: /^foot[LR]$/, over: 1.3,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [-0.04, 0.006, -0.01], to: 0.88, hold: 0.4 },
          { bones: TRUNK, turn: [5, 7, 7], from: 0.03, to: 0.9, hold: 0.4 },
          { bones: HEAD, turn: [9, 8, -6], from: 0.1, hold: 0.4 },
          { bones: ARM, turn: [12, 0, -16], from: 0.06, to: 0.9, hold: 0.3 },
          { bones: ARM, turn: [-10, 0, 14], side: 'far', from: 0.1, to: 0.92, hold: 0.3 },
        ],
      },
    ],
  },
  habits: [ // His head lolls and is hauled upright; an arm jerks as if on a string; he reaches out to you, as he did to the glass; and the breath catches in him.
    { every: [3.5, 7], over: 2, does: [{ bones: HEAD, turn: [6, 0, 15], hold: 0.35, late: 0.05 }, { bones: TRUNK, turn: [2, 0, 5], hold: 0.3 }, { bones: HEAD, turn: [-4, 0, -5], from: 0.72, to: 1, hold: 0.15 }] },
    { every: [4, 8], over: 0.8, does: [{ bones: ARM, turn: [-9, 0, 7], beats: 2 }, { bones: FORE, turn: [-16, 0, 0], beats: 3 }] },
    { every: [7, 13], over: 2.8, does: [{ bones: ARM, turn: [-34, 0, 5], hold: 0.45 }, { bones: FORE, turn: [-16, 0, 0], from: 0.06, hold: 0.45 }, { bones: HAND, turn: [-18, 0, 0], from: 0.12, hold: 0.45 }, { bones: TRUNK, turn: [4, -5, 0], hold: 0.4 }, { bones: HEAD, turn: [0, 4, 9], from: 0.1, hold: 0.4 }] },
    { every: [6, 12], over: 1.9, does: [{ bones: TRUNK, turn: [-4, 0, 0], to: 0.5, hold: 0.3 }, { bones: COLLAR, turn: [0, 0, 9], side: 'pair', to: 0.55, hold: 0.3 }, { bones: HEAD, turn: [-6, 0, 0], from: 0.05, to: 0.55 }, { bones: TRUNK, turn: [6, 0, 0], from: 0.42, to: 1, hold: 0.25 }, { bones: HEAD, turn: [9, 0, 0], from: 0.46, to: 1, hold: 0.25 }] },
  ],
};
