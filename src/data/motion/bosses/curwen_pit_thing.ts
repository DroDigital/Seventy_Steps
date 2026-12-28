/**
 * Something misshapen, thrown down a well and never fed: it cannot climb, it turns what face it has up to the light and works its limbs.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion } from '../motionTypes';

export const MOTION: Motion = {
  rig: { hips: 'hulk', trunk: [], head: 'crown', limbs: /^(long[A-E]|hand[ABC]|stump)$/ },
  steps: null,
  place: { // it was thrown down a well: the brick round the mouth of that is not its own, and it comes round in it by its arms
    lies: /^root$/,
    grips: { hauls: 'hulk', knock: 'snd_hand', hands: [{ limb: ['handA', 'handB', 'handC'], gives: [38, 2] }, { limb: ['longA', 'longB', 'longC'], gives: [38, 4] }] },
  },
  gaze: { chest: 0, yaw: 52, up: 46, down: 14, hz: 0.8 },
  drive: { back: 0.02, down: 0.05, pitch: 6, twist: 0 },
  waves: [
    { bones: /^hulk$/, deg: 1.7, every: 5, late: 0 },
    { bones: /^(long[ABC]|hand[ABC]|stump)$/, deg: 3.4, every: 3.8, late: 0.2 },
    { bones: /^maw$/, deg: 3, every: 3.2, late: 0 },
  ],
  swells: [{ bones: /^(pith|hulk|crown)$/, much: 0.045, every: 3.4, late: 0.16 }],
  soft: [
    { bones: /^crown$/, hz: 1.9, damp: 0.42, share: 0.3, most: 10 },
    { bones: /^(long[BC]|hand[ABC])$/, hz: 2.6, damp: 0.36, share: 0.4, most: 14 },
  ],
  bends: [{ bones: /^long[DE]$/, most: 32 }], // (the end of the long arm hangs loose, but it is an arm, and no whip)
  adds: {
    // Crouched, it shudders and turns its head about after what it has heard, and its fingers go along the brick.
    arrive: [
      { from: 10, to: 66, does: [
        { bones: /^hulk$/, side: 'own', turn: [2, 1.6, 2.4], beats: 9, hold: 0.5 },
        { bones: /^crown$/, side: 'own', turn: [0, 17, 6], beats: 1, hold: 0.3 },
        { bones: /^long[AB]$/, side: 'own', turn: [-7, 10, 0], beats: 2, late: 0.06, hold: 0.4 },
        { bones: /^(handA|stump)$/, side: 'own', turn: [-9, -7, 0], beats: 1.5, from: 0.15 },
      ] },
    ],
    // Sunk down on the rim, what is left in it goes out of it by the long arm: twice it claws, and is done.
    death: [
      { from: 40, to: 80, does: [
        { bones: /^long[AB]$/, side: 'own', turn: [-9, 6, 0], beats: 2, late: 0.07, hold: 0.1, to: 0.9 },
        { bones: /^(hulk|crown)$/, side: 'own', turn: [2.4, 0, 1.6], beats: 1.5, hold: 0.1, to: 0.8 },
      ] },
      { from: 32, to: 132, does: [ // (the other arm goes slack and drops over the brick; this runs on past the clip's end, so that it stays there)
        { bones: /^handA$/, side: 'own', turn: [10, 0, 12] },
        { bones: /^handB$/, side: 'own', turn: [18, 0, 10], from: 0.04 },
      ] },
    ],
    // The arm coiled back, it strains and quakes on the other one; when it has reached, and fallen short, it sags and pants.
    pit_reach: [
      { from: 6, to: 34, does: [
        { bones: /^hulk$/, side: 'own', turn: [1.5, 2, 3], beats: 4, hold: 0.4 },
        { bones: /^crown$/, side: 'own', turn: [-6, 8, 6], from: 0.1, hold: 0.3 },
        { bones: /^long[BC]$/, side: 'own', turn: [-6, 8, 0], beats: 1.5, late: 0.06 },
        { bones: /^handA$/, side: 'own', turn: [7, 0, 6], hold: 0.4 },
      ] },
      { from: 44, to: 82, does: [
        { bones: /^hulk$/, side: 'own', turn: [4, 0, 3], move: [0, -0.02, 0], hold: 0.2 },
        { bones: /^crown$/, side: 'own', turn: [7, -8, -6], beats: 1.5, from: 0.1 },
        { bones: /^maw$/, side: 'own', turn: [11, 0, 0], beats: 2.5, from: 0.15 },
        { bones: /^long[AB]$/, side: 'own', turn: [-7, -6, 0], beats: 1.5, from: 0.2, late: 0.08 },
      ] },
    ],
    // Its arms thrown out for nothing, it drags the long one home over the brick.
    pit_thrash: [
      { from: 44, to: 70, does: [
        { bones: /^hulk$/, side: 'own', turn: [3, 5, 4], hold: 0.2 },
        { bones: /^crown$/, side: 'own', turn: [6, 10, -5], beats: 1.5, from: 0.05 },
        { bones: /^maw$/, side: 'own', turn: [11, 0, 0], beats: 2, from: 0.15 },
        { bones: /^hand[AB]$/, side: 'own', turn: [-8, 5, 0], beats: 1.5, from: 0.1, late: 0.08 },
      ] },
    ],
    // It leaps, feebly, at the light as it whines, and falls back.
    speak: [
      { from: 2, to: 40, does: [
        { bones: /^hulk$/, side: 'own', turn: [-4, 0, 0], move: [0, 0.055, 0.01], hold: 0.1 },
        { bones: /^crown$/, side: 'own', turn: [-9, 0, 4], from: 0.08, hold: 0.25 },
        { bones: /^(longA|handA)$/, side: 'pair', turn: [-10, 0, 8], from: 0.1, hold: 0.2 },
      ] },
      { from: 34, to: 72, does: [
        { bones: /^hulk$/, side: 'own', turn: [5, 0, 2], move: [0, -0.035, 0], hold: 0.15 },
        { bones: /^crown$/, side: 'own', turn: [4, 6, -4], beats: 2, hold: 0.3 },
      ] },
    ],
  },
  hurt: { // never fed, and it knows nothing but to cringe: all of it sinks down on itself, what was hurt is snatched in, and what face it has goes to the place, and up to you, and opens
    guard: 0, give: 1.7, pain: 1.25, looks: 0.6, draws: 0.15, knock: { far: 0.034, hz: 1.5, damp: 0.5, tilt: 4, drop: 0.055 },
    dent: { bones: /^(pith|hulk|crown)$/, push: 0.024, girth: 0.1, reach: 0.3, speed: 1.8, hz: 2, damp: 0.2, over: true },
    shy: [{ bones: /^(long[A-C]|hand[ABC]|stump)$/, deg: 12, reach: 0.6 }],
    own: [
      { at: /^trunk$/, over: 1.2, does: [
        { bones: /^(longA|handA)$/, turn: [-18, 0, 12], side: 'pair', to: 0.7, hold: 0.2 },
        { bones: /^(longB|handB)$/, turn: [-16, -10, 0], side: 'pair', from: 0.05, to: 0.8, hold: 0.2 },
        { bones: /^crown$/, turn: [-6, 0, 0], from: 0.3 },
        { bones: /^maw$/, turn: [12, 0, 0], beats: 1.5, from: 0.1 },
      ] },
      { at: /^teeth$/, over: 1.2, does: [ // both arms come up before it
        { bones: /^(longA|handA)$/, turn: [-20, -8, 10], side: 'pair', from: 0.04, to: 0.9, hold: 0.4 },
        { bones: /^(longB|handB)$/, turn: [-16, -22, 0], side: 'pair', from: 0.08, to: 0.95, hold: 0.4 },
        { bones: /^maw$/, turn: [-14, 0, 0], to: 0.45, hold: 0.4 },
        { bones: /^maw$/, turn: [13, 0, 0], beats: 1.5, from: 0.4 },
      ] },
      { at: /^limbLong$/, over: 1.3, does: [ // drawn up over the rim against its breast, and it bows over it
        { bones: /^longA$/, turn: [-14, 0, 5], side: 'own', to: 0.85, hold: 0.45 },
        { bones: /^longB$/, turn: [-10, -17, 0], side: 'own', to: 0.9, hold: 0.45 },
        { bones: /^longC$/, turn: [-10, -19, 0], side: 'own', from: 0.02, to: 0.92, hold: 0.45 },
        { bones: /^hulk$/, turn: [7, 9, -8], side: 'own', move: [0, -0.015, 0], to: 0.85, hold: 0.4 },
        { bones: /^crown$/, turn: [6, 17, -8], side: 'own', from: 0.05, to: 0.65, hold: 0.45 },
        { bones: /^crown$/, turn: [-13, 0, 0], side: 'own', from: 0.55 },
        { bones: /^maw$/, turn: [11, 0, 0], beats: 1.5, from: 0.15 },
      ] },
      { at: /^limbHand$/, over: 1.2, does: [
        { bones: /^handA$/, turn: [-20, 14, -16], side: 'own', to: 0.85, hold: 0.45 },
        { bones: /^hand[BC]$/, turn: [-14, 24, 0], side: 'own', from: 0.02, to: 0.9, hold: 0.45, late: 0.03 },
        { bones: /^hulk$/, turn: [6, -8, 7], side: 'own', to: 0.85, hold: 0.4 },
        { bones: /^crown$/, turn: [8, -18, 8], side: 'own', from: 0.05, to: 0.65, hold: 0.45 },
        { bones: /^crown$/, turn: [-13, 0, 0], side: 'own', from: 0.55 },
        { bones: /^maw$/, turn: [11, 0, 0], beats: 1.5, from: 0.15 },
      ] },
      { at: /^limbStump$/, over: 1.1, does: [ // what there is of it goes down and in; it doubles up on that side, and the long arm comes round to cover it
        { bones: /^stump$/, turn: [34, 0, 14], side: 'own', to: 0.8, hold: 0.4 },
        { bones: /^stump$/, turn: [0, 0, 16], side: 'own', beats: 4, from: 0.3 },
        { bones: /^hulk$/, turn: [11, -9, 9], side: 'own', move: [0, -0.03, 0], to: 0.85, hold: 0.35 },
        { bones: /^longA$/, turn: [-12, -16, 6], side: 'own', from: 0.06, hold: 0.4 },
        { bones: /^long[BC]$/, turn: [-6, -26, 0], side: 'own', from: 0.08, hold: 0.4, late: 0.03 },
        { bones: /^crown$/, turn: [10, -12, 0], side: 'own', from: 0.05, to: 0.7, hold: 0.4 },
        { bones: /^maw$/, turn: [13, 0, 0], beats: 2.5, from: 0.1 },
      ] },
    ],
  },
  habits: [ // It turns its mouth up to the light and claws at the wall; it shudders; it drags itself round where it lies; it leaps, clumsily, up and down in its shaft.
    { every: [2.5, 5.5], over: 1.8, does: [{ bones: /^crown$/, turn: [-13, 0, 0], hold: 0.4 }, { bones: /^maw$/, turn: [14, 0, 0], beats: 1.5 }, { bones: /^long[AB]$/, turn: [-13, 0, 0], side: 'own', beats: 1, late: 0.08 }, { bones: /^hand[AB]$/, turn: [-17, 0, 0], side: 'own', beats: 1.5, late: 0.08 }] },
    { every: [4, 8], over: 0.9, does: [{ bones: /^(hulk|crown)$/, turn: [0, 3, 4], beats: 5 }] },
    { every: [6, 11], over: 2.4, does: [{ bones: /^hulk$/, turn: [3, 10, 6], beats: 1 }, { bones: /^stump$/, turn: [-14, 0, 0], beats: 2 }] },
    { every: [6, 11], over: 1.9, does: [
      { bones: /^hulk$/, side: 'own', turn: [-3, 0, 3], move: [0, 0.05, 0], to: 0.4, hold: 0.05 },
      { bones: /^hulk$/, side: 'own', turn: [-4, 0, -4], move: [0, 0.065, 0], from: 0.36, to: 0.76, hold: 0.05 },
      { bones: /^hulk$/, side: 'own', turn: [5, 0, 0], move: [0, -0.025, 0], from: 0.7, hold: 0.2 },
      { bones: /^crown$/, side: 'own', turn: [-9, 0, 0], from: 0.04, to: 0.8, hold: 0.4 },
      { bones: /^(longA|handA)$/, side: 'pair', turn: [-9, 0, 8], from: 0.05, to: 0.42, hold: 0.1 },
      { bones: /^(longA|handA)$/, side: 'pair', turn: [-11, 0, 10], from: 0.41, to: 0.8, hold: 0.1 },
    ] },
  ],
};
