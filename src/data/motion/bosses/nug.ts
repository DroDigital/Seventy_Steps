/**
 * A heap of swollen flesh six metres high on two great fists, with a mouth down the whole front of it and nothing else to know it by. All it
 * does it does with the bulk: that sinks and is heaved up, is thrown from the one fist onto the other and comes to rest late; the forefeet
 * bury their weight before the hind legs follow, and the crown of feelers is never still.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { beast } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const BULK = /^spine$/;
const CREST = /^head$/;
const LIPS = /^lip[LR]$/;
const RIDGE = /^beak0$/; // the long tooth of flesh that hangs before the maw
const FEELERS = /^feel\d[0-3]$/;
const BELLY = /^bel[LR][0-2]$/; // the tentacles that hang under it, before...
const TAILS = /^rump[LR][0-2]$/; // ...and behind

/** The maw: gapes (more than nought), or is clenched. */
const maw = (deg: number, more: Partial<MotionStroke> = {}): MotionStroke => ({ bones: LIPS, turn: [0, deg, 0], side: 'pair', ...more });
/** All the bulk of it heaved, sunk or shoved over the feet, that stay. */
const heaved = (move: readonly [number, number, number], more: Partial<MotionStroke> = {}): MotionStroke => ({ bones: HIPS, turn: [0, 0, 0], move, ...more });
/** A boil on its back that fills, or falls in. */
const boil = (k: number, by: number, more: Partial<MotionStroke> = {}): MotionStroke => ({ bones: new RegExp(`^knot${k}$`), turn: [0, 0, 0], size: [by, by, by], side: 'own', ...more });

export const MOTION: Motion = {
  ...BEAST,
  skin: [ // (its maker hung its forefeet and its beaks in part on its hind end, and made the forelegs and the flanks they lay against as one)
    { of: /^(fore|hand|arm)L$/, not: /^(thigh|shin|foot)L$/, apart: true }, // (its left forefoot rested against the hind one: two limbs, that touch and no more)
    { of: /^(fore|arm)[LR]/, not: /^(hips|spine|(thigh|shin|foot)[LR])$/, folds: 12 },
    { of: /^beak/, not: /^(hips|spine)$/ },
  ],
  rig: { ...beast('hand*'), neck: [], limbs: /^((bel|rump)[LR]\d|feel\d\d|eye[LR]\d)$/ },
  carriage: { hips: 6, chest: 7, list: 6, sway: 0.03, bob: 0.02, arms: 0, elbow: 0, arch: 6 },
  breath: { every: 2.9, chest: 2.4, shoulders: 0, belly: 2, winded: 1.2 },
  shift: { every: [2.4, 5], over: 1.7, far: 0.028, list: 3, turn: 3 },
  gaze: { chest: 0.14, yaw: 46, up: 30, down: 26, hz: 1.1 },
  drive: { back: 0.05, down: 0.04, pitch: 8, twist: 0 },
  casts: { // (only how it swells and trembles: where the bulk of it goes is said below, stroke by stroke)
    much: 1, step: 0,
    blows: {
      nug_drone: [{ at: 0.6, swell: -0.04 }, { at: 1, swell: 0.07, shake: 0.8 }, { at: 1.5, swell: 0.08, shake: 1.6 }, { at: 2, swell: 0.05, shake: 1.6 }, { at: 2.4, swell: -0.04, shake: 0 }],
      nug_rumble: [{ at: 0.78, swell: 0.07 }, { at: 1, swell: -0.04, shake: 0 }, { at: 2, swell: -0.05, shake: 2.4 }, { at: 2.5, swell: 0, shake: 0.6 }],
      nug_boils: [{ at: 0.5, shake: 0 }, { at: 0.95, shake: 1.6 }, { at: 1.35, shake: 2 }, { at: 2, shake: 1.4 }, { at: 2.5, shake: 0 }],
    },
  },
  adds: {
    idle: [{ from: 0, to: 300, round: true, does: [ // the maw breathes, and the two sides of it not quite together
      { bones: /^lipL$/, turn: [0, 6, 0], beats: 2, side: 'own' }, { bones: /^lipR$/, turn: [0, -5, 0], beats: 2, from: 0.05, to: 1.05, side: 'own' },
      { bones: LIPS, turn: [0, 3, 0], beats: 5, side: 'pair' }, { bones: RIDGE, turn: [3, 0, 3], beats: 2, from: 0.1, to: 1.1, side: 'own' },
    ] }],
    nug_maw: [ // it opens as it is drawn back; and what it has, it gulps down
      { from: 0, to: 32, does: [heaved([0, 0.02, -0.035], { hold: 0.3 }), { bones: BULK, turn: [-13, 0, 0], side: 'own', hold: 0.3 }, { bones: CREST, turn: [-10, 0, 0], side: 'own', from: 0.1, hold: 0.25 }] },
      { from: 2, to: 44, does: [maw(17, { hold: 0.4 }), { bones: FEELERS, turn: [-9, 0, 0], side: 'own', late: 0.05, hold: 0.4 }] },
      { from: 54, to: 90, does: [maw(-13, { hold: 0.4 }), { bones: CREST, turn: [-9, 0, 5], beats: 2 }, { bones: BULK, turn: [-7, 4, 4], from: 0.1, hold: 0.3 }, { bones: /^throat$/, turn: [0, 0, 0], size: [0.3, 0.3, 0.3], beats: 2, side: 'own' }] },
    ],
    nug_pound: [ // onto the right fist, for the left to go up; and all of it onto that where it has come down
      { from: 4, to: 42, does: [{ bones: BULK, turn: [0, 0, 8], side: 'own', hold: 0.45 }, { bones: CREST, turn: [-4, 6, -6], side: 'own', from: 0.12, hold: 0.4 }] },
      { from: 8, to: 44, does: [{ bones: /^armL$/, turn: [0, 0, -24], side: 'own', hold: 0.45 }] }, // (no higher than the skin of that flank lets it)
      { from: 52, to: 73, does: [{ bones: BULK, turn: [5, 0, -7], side: 'own', hold: 0.3 }, { bones: CREST, turn: [5, 0, 7], side: 'own', from: 0.15, hold: 0.2 }] },
    ],
    nug_pound_2: [
      { from: 3, to: 34, does: [{ bones: /^foreR$/, turn: [-34, 0, 0], side: 'own', hold: 0.4 }, { bones: /^handR$/, turn: [-22, 0, 0], side: 'own', from: 0.1, hold: 0.35 }] }, // the claws of it thrown open before you
      { from: 0, to: 32, does: [{ bones: BULK, turn: [0, 0, -7], side: 'own', hold: 0.4 }, { bones: CREST, turn: [-4, -6, 5], side: 'own', from: 0.12, hold: 0.3 }] },
      { from: 44, to: 83, does: [{ bones: BULK, turn: [6, 0, 8], side: 'own', hold: 0.35 }, { bones: CREST, turn: [6, -7, -8], side: 'own', from: 0.12, hold: 0.25 }, heaved([-0.02, -0.02, 0], { side: 'own', hold: 0.3 })] },
    ],
    nug_roll: [ // drawn back over its hams, its shoulder brought round to you, before the bulk goes; and it does not know at once which way it has come up
      { from: 2, to: 46, does: [heaved([0, -0.03, -0.045], { side: 'own', hold: 0.4 }), { bones: BULK, turn: [-11, 15, 6], side: 'own', hold: 0.4 }, { bones: CREST, turn: [8, -12, 0], side: 'own', from: 0.12, hold: 0.35 }, maw(-12, { hold: 0.4 })] },
      // As long as it comes on, all that hangs on it is shaken: the feelers stream and whip, the long tooth slaps to and fro before the maw,
      // and the flesh of its flanks runs in waves.
      { from: 54, to: 108, loose: true, does: [
        { bones: /^feel\d[0-5]$/, turn: [13, 0, 0], side: 'own', beats: 4, late: 0.035, hold: 0.7 }, { bones: /^feel\d[0-5]$/, turn: [0, 0, 11], side: 'own', beats: 3, late: 0.05, hold: 0.7 },
        { bones: /^eye[LR][0-3]$/, turn: [13, 0, 9], side: 'own', beats: 3.5, late: 0.04, hold: 0.7 },
        { bones: /^(bel|rump)[LR][0-4]$/, turn: [17, 0, 8], side: 'own', beats: 3, late: 0.04, hold: 0.7 },
        { bones: /^beak[0-2]$/, turn: [12, 0, 11], side: 'own', beats: 2.5, late: 0.06, hold: 0.7 },
        maw(17, { beats: 2.5, hold: 0.7 }), maw(6, { beats: 6, from: 0.1, hold: 0.7 }),
        { bones: /^fold[LR]$/, turn: [0, 0, 0], size: [0.12, 0.08, 0.12], side: 'own', beats: 4, late: 0.1, hold: 0.7 },
        { bones: /^(throat|knot[0-3])$/, turn: [0, 0, 0], size: [0.14, 0.14, 0.14], side: 'own', beats: 4, from: 0.08, hold: 0.7 },
      ] },
      { from: 104, to: 150, does: [{ bones: BULK, turn: [0, 7, 11], side: 'own', beats: 1.5 }, { bones: CREST, turn: [0, 11, -11], side: 'own', beats: 1.5, from: 0.14 }, maw(13, { from: 0.2 })] },
    ],
    nug_burst: [
      { from: 0, to: 37, does: [heaved([0, -0.085, -0.03], { hold: 0.45 }), { bones: BULK, turn: [21, 0, 0], side: 'own', hold: 0.45 }, { bones: CREST, turn: [15, 0, 0], side: 'own', from: 0.1, hold: 0.35 }, maw(-12, { hold: 0.4 })] },
      { from: 46, to: 86, does: [heaved([0, 0.03, -0.02], { to: 0.55, hold: 0.3 }), { bones: BULK, turn: [-17, 0, 0], side: 'own', to: 0.55, hold: 0.3 }, heaved([0, -0.05, 0], { from: 0.45, hold: 0.2 }), { bones: BULK, turn: [12, 0, 8], side: 'own', from: 0.45, hold: 0.2 }, maw(16, { beats: 2 })] },
    ],
    arrive: [{ from: 262, to: 456, does: [ // up, it does not stand like a stone: the weight goes from fist to fist, and it breathes what there is to breathe here
      heaved([0.03, 0, 0], { side: 'own', beats: 1.5 }), { bones: BULK, turn: [0, 8, -8], side: 'own', beats: 1.5, from: 0.03 }, { bones: CREST, turn: [0, 9, 8], side: 'own', beats: 1.5, from: 0.1 }, maw(12, { from: 0.3, to: 0.72, hold: 0.4 }),
    ] }],
    phase: [ // clenched on what is coming up in it, lower and lower; then all of it shaken by that, and open
      { from: 0, to: 74, does: [heaved([0, -0.05, -0.015], { hold: 0.45 }), { bones: BULK, turn: [15, 0, 0], side: 'own', hold: 0.45 }, { bones: CREST, turn: [12, 0, 0], side: 'own', from: 0.1, hold: 0.4 }, maw(-18, { hold: 0.5 })] },
      { from: 52, to: 130, does: [heaved([0, 0.035, 0], { hold: 0.35 }), { bones: BULK, turn: [-15, 0, 0], side: 'own', hold: 0.35 }, { bones: BULK, turn: [0, 6, 9], side: 'own', beats: 3 }, { bones: CREST, turn: [-11, 0, -8], side: 'own', from: 0.08, hold: 0.3 }, maw(17, { hold: 0.4 })] },
    ],
    stagger: [{ from: 0, to: 34, does: [heaved([-0.03, -0.03, -0.035], { side: 'own', hold: 0.4 }), { bones: BULK, turn: [-14, 6, 10], side: 'own', hold: 0.35 }, { bones: CREST, turn: [-10, 0, -12], side: 'own', from: 0.12, hold: 0.3 }, maw(18, { hold: 0.4 })] }],
    death: [ // it comes down over its own maw, and off to one side, and settles there; and the feelers sink one after another
      { from: 22, to: 170, does: [
        { bones: BULK, turn: [20, 0, 17], side: 'own', hold: 0.3 }, { bones: CREST, turn: [20, 0, 12], side: 'own', from: 0.06, hold: 0.3 }, heaved([0, -0.11, 0.03], { hold: 0.35 }), { bones: /^(bel|rump)[LR][0-2]$/, turn: [24, 0, 0], side: 'own', from: 0.04, hold: 0.35 }, maw(15, { from: 0.05, hold: 0.3 }),
        { bones: /^feel[024][0-4]$/, turn: [20, 0, -14], side: 'own', from: 0.12, late: 0.03, hold: 0.3 }, { bones: /^feel[135][0-4]$/, turn: [20, 0, 15], side: 'own', from: 0.2, late: 0.03, hold: 0.3 }, { bones: /^eye[LR][0-3]$/, turn: [14, 0, 0], side: 'own', from: 0.25, late: 0.03, hold: 0.3 },
        { bones: /^arm[LR]$/, turn: [-30, 0, 26], side: 'pair', from: 0.02, hold: 0.3 }, { bones: /^fore[LR]$/, turn: [-28, 0, 12], side: 'pair', from: 0.05, hold: 0.3 }, // (its fists go out from under it, to either side)
      ] },
    ],
    // It has no arm to call with: the whole heap goes, and each time another way, so that it can be told what is coming.
    nug_drone: [ // sunk in on itself, all the air of it drawn in; then up on its fists, swaying, as long as it drones; and emptied
      { from: 0, to: 34, does: [heaved([0, -0.055, -0.02], { hold: 0.35 }), { bones: BULK, turn: [15, 8, 0], side: 'own', hold: 0.35 }, { bones: CREST, turn: [10, 0, 0], side: 'own', from: 0.12, hold: 0.3 }, maw(-14, { hold: 0.35 })] },
      { from: 22, to: 76, does: [
        heaved([0, 0.024, 0.01], { hold: 0.5 }), { bones: BULK, turn: [-14, 0, 0], side: 'own', hold: 0.5 }, { bones: BULK, turn: [0, 12, 7], side: 'own', beats: 1.5, hold: 0.6 }, { bones: CREST, turn: [-12, 0, 0], side: 'own', from: 0.08, hold: 0.5 },
        maw(12, { hold: 0.6 }), maw(7, { beats: 6, hold: 0.7 }), { bones: RIDGE, turn: [-8, 0, 0], side: 'own', hold: 0.6 },
      ] },
      { from: 64, to: 98, does: [heaved([0, -0.05, 0.02], { hold: 0.25 }), { bones: BULK, turn: [14, 0, 0], side: 'own', hold: 0.25 }, { bones: CREST, turn: [12, 0, 6], side: 'own', from: 0.12, hold: 0.2 }] },
    ],
    nug_rumble: [ // heaved up as high as its legs are long, and let fall
      { from: 0, to: 40, does: [heaved([0, 0.085, -0.035], { hold: 0.45 }), { bones: BULK, turn: [-23, 0, 0], side: 'own', hold: 0.45 }, maw(22, { from: 0.1, hold: 0.5 }), { bones: CREST, turn: [-11, 0, 0], side: 'own', from: 0.1, hold: 0.4 }, { bones: RIDGE, turn: [-16, 0, 0], side: 'own', hold: 0.4 }] },
      { from: 42, to: 85, does: [heaved([0, -0.09, 0], { hold: 0.35 }), { bones: BULK, turn: [20, 0, 0], side: 'own', hold: 0.3 }, maw(-16, { hold: 0.3 }), { bones: BULK, turn: [0, 0, 9], side: 'own', beats: 2.5 }, { bones: CREST, turn: [11, 0, 0], side: 'own', from: 0.08, hold: 0.2 }] },
    ],
    nug_boils: [ // bowed till its back is all there is of it to see, with what is rising there; and flung up as they burst
      { from: 0, to: 48, does: [
        heaved([0, -0.03, 0.015], { hold: 0.5 }), { bones: BULK, turn: [25, 6, 0], side: 'own', hold: 0.5 }, { bones: CREST, turn: [13, 0, 0], side: 'own', from: 0.08, hold: 0.45 },
        boil(3, 0.5, { to: 0.88, hold: 0.5 }), boil(2, 0.55, { from: 0.14, to: 0.92, hold: 0.5 }), boil(1, 0.55, { from: 0.28, to: 0.96, hold: 0.5 }), boil(0, 0.6, { from: 0.4, hold: 0.45 }),
      ] },
      { from: 36, to: 76, does: [
        heaved([0, 0.032, -0.02], { hold: 0.3 }), { bones: BULK, turn: [-17, 0, 0], side: 'own', hold: 0.3 }, { bones: BULK, turn: [0, 6, 8], side: 'own', beats: 2 }, { bones: CREST, turn: [-14, 0, 0], side: 'own', from: 0.06, hold: 0.3 },
        maw(16, { hold: 0.3 }), { bones: FEELERS, turn: [-8, 0, 0], side: 'own', beats: 1.5, late: 0.05 },
      ] },
      { from: 62, to: 88, does: [heaved([0, -0.035, 0], { hold: 0.2 }), { bones: BULK, turn: [9, 0, 0], side: 'own', hold: 0.2 }] },
    ],
  },
  waves: [
    { bones: /^feel\d[0-2]$/, deg: 4.5, every: 2.6, late: 0.17, deeper: 1.15, still: 0.7 },
    { bones: /^eye[LR][01]$/, deg: 4, every: 3.4, late: 0.2 },
    { bones: /^(bel|rump)[LR][01]$/, deg: 4, every: 3.2, late: 0.2, still: 0.6 },
  ],
  swells: [{ bones: /^(throat|fold[LR]|knot\d|lip[LR])$/, much: 0.06, every: 2.9, late: 0.1 }],
  hurt: { // all its feelers are in at once, as a snail's horns go, and come out again one after another; and the heap of it goes as what was struck of it bids
    guard: 0, give: 1.5, pain: 0.5, looks: 0.5, clip: 0.25, slow: 0.8, knock: { far: 0.04, hz: 1.9, damp: 0.6, tilt: 4 },
    dent: { bones: /^(fold[LR]|throat|knot\d|lip[LR]|spine|hips)$/, push: 0.014, girth: 0.07, reach: 0.25, speed: 1.6, hz: 2.3, damp: 0.24, over: true },
    shy: [{ bones: /^(feel\d[0-5]|eye[LR][0-3])$/, deg: 15, reach: 0.95 }, { bones: /^(bel|rump)[LR]\d$/, deg: 11, reach: 0.4 }],
    own: [
      { not: /^(beak|maw|throat|limb)$/, over: 0.9, does: [{ bones: /^beak[01]$/, turn: [9, 0, 0], beats: 2 }] }, // the beak shuts twice on nothing
      { at: /^rump$/, over: 0.95, does: [ // it is sat down, and closes over the place: all that hangs under it takes hold there
        heaved([0, -0.045, -0.045], { along: true, hold: 0.52, to: 0.85 }), { bones: BULK, turn: [15, 0, 0], along: true, from: 0.1, hold: 0.57 }, { bones: CREST, turn: [-15, 0, 0], along: true, from: 0.2, hold: 0.52 },
        { bones: BELLY, turn: [20, 0, 0], side: 'own', from: 0.08, late: 0.05, hold: 0.52 }, { bones: TAILS, turn: [-20, 0, 0], side: 'own', from: 0.08, late: 0.05, hold: 0.52 },
      ] },
      { at: /^mass$/, over: 1, does: [ // the whole heap is knocked in, gapes, and rolls from side to side on its fists till it is at rest
        { bones: BULK, turn: [-11, 0, 0], along: true, to: 0.5, hold: 0.3 }, { bones: BULK, turn: [0, -5, 15], beats: 1.5, from: 0.12 }, heaved([-0.03, -0.02, 0], { from: 0.08, to: 0.6 }), { bones: CREST, turn: [0, 0, -12], beats: 1.5, from: 0.2 },
        maw(18, { hold: 0.52 }), boil(0, 0.4), boil(1, 0.4, { from: 0.1 }), boil(2, 0.4, { from: 0.2 }),
      ] },
      { at: /^chest$/, over: 1.1, does: [ // reared up off it, the maw wide and the ridge thrown out before it
        { bones: BULK, turn: [-14, 0, 0], along: true, hold: 0.52 }, heaved([0, 0.03, -0.02], { along: true, hold: 0.52 }), { bones: CREST, turn: [-13, 0, 0], along: true, from: 0.1, hold: 0.52 }, { bones: RIDGE, turn: [-24, 0, 0], side: 'own', from: 0.08 }, maw(18, { from: 0.05, hold: 0.57 }),
      ] },
      { at: /^crown$/, over: 1, does: [ // beaten down between its shoulders, and shaken
        heaved([0, -0.1, -0.02], { hold: 0.4 }), { bones: BULK, turn: [9, 0, 0], hold: 0.4 }, { bones: CREST, turn: [16, 0, 0], hold: 0.4 }, { bones: CREST, turn: [0, 24, 10], beats: 3, from: 0.3 }, { bones: BULK, turn: [0, 8, 0], beats: 3, from: 0.34 },
      ] },
      { at: /^maw$/, over: 1.1, does: [ // clenched, and the whole of it snatched back and turned from you under the crest
        maw(-28, { hold: 0.6 }), heaved([0, 0.03, -0.065], { hold: 0.57 }), { bones: BULK, turn: [-16, -24, 0], hold: 0.57 }, { bones: CREST, turn: [24, 0, 0], from: 0.05, hold: 0.57 }, { bones: RIDGE, turn: [12, 0, 0], side: 'own', from: 0.1, hold: 0.57 },
      ] },
      { at: /^throat$/, over: 1.1, does: [ // it retches, twice
        maw(20, { hold: 0.6 }), { bones: BULK, turn: [24, 0, 0], to: 0.36, hold: 0.15 }, { bones: BULK, turn: [-12, 0, 0], from: 0.24, to: 0.6, hold: 0 }, { bones: BULK, turn: [22, 0, 0], from: 0.5, hold: 0.15 }, heaved([0, 0.02, -0.03], { to: 0.9, hold: 0.5 }), { bones: RIDGE, turn: [-22, 0, 0], side: 'own', hold: 0.6 },
      ] },
      { at: /^beak$/, over: 0.9, does: [ // flung aside with it, and clacked till it hangs right again
        { bones: CREST, turn: [-6, -18, 8], to: 0.6, hold: 0.3 }, { bones: BULK, turn: [0, -9, 0], from: 0.06, to: 0.7 }, { bones: /^beak[01]$/, turn: [-12, 0, 0], beats: 3, from: 0.3 },
      ] },
      { at: /^fold[LR]$/, over: 1.1, does: [ // caved in on that flank, and hung over it
        { bones: BULK, turn: [4, 6, -25], from: 0.05, hold: 0.57 }, heaved([-0.07, -0.03, 0], { hold: 0.52 }), { bones: CREST, turn: [6, 14, 0], from: 0.2, hold: 0.47 }, { bones: /^fold[LR]$/, turn: [0, 0, 0], size: [0.5, 0.5, 0.5], from: 0.25, hold: 0.3 },
      ] },
      { at: /^back$/, over: 1, does: [ // the boils start up, and it goes from under the blade
        { bones: BULK, turn: [-15, 0, 0], hold: 0.52 }, { bones: CREST, turn: [-14, 0, 0], from: 0.08, hold: 0.52 }, heaved([0, -0.03, 0.04], { hold: 0.52 }), boil(0, 0.6), boil(1, 0.6, { from: 0.06 }), boil(2, 0.6, { from: 0.12 }), boil(3, 0.6, { from: 0.18 }),
      ] },
      { at: /^shoulder[LR]$/, over: 1.1, does: [ // that shoulder is driven back, and goes down
        { bones: BULK, turn: [0, 22, -10], hold: 0.57 }, heaved([0.02, -0.03, 0], { hold: 0.57 }), { bones: CREST, turn: [8, -12, 0], from: 0.12, hold: 0.52 },
      ] },
      { at: /^fist[LR]$/, over: 1.1, does: [ // the weight is off that fist and on the other before it knows, and the crest is bent down to see
        { bones: /^arm[LR]$/, turn: [-16, 0, 4], side: 'struck', to: 0.85, hold: 0.55 }, { bones: /^fore[LR]$/, turn: [-26, 0, 0], side: 'struck', to: 0.88, hold: 0.55 }, // (and it holds it up before its maw)
        heaved([-0.07, 0.01, -0.03], { hold: 0.6 }), { bones: BULK, turn: [-4, 8, 15], hold: 0.57 }, { bones: CREST, turn: [16, 18, -8], from: 0.12, hold: 0.52 },
      ] },
      { at: /^haunch[LR]$/, over: 1.1, does: [ // it is down on that ham, and wrings itself round to the place
        { bones: HIPS, turn: [-5, 0, -7], move: [0.025, -0.055, -0.02], side: 'struck', hold: 0.57 }, { bones: BULK, turn: [-6, 17, -6], from: 0.08, hold: 0.52 }, { bones: CREST, turn: [0, 18, 0], from: 0.2, hold: 0.47 }, { bones: TAILS, turn: [16, 0, 0], side: 'own', late: 0.06, beats: 1.5 },
      ] },
      { at: /^feelers$/, over: 0.8, does: [heaved([0, -0.028, 0], { hold: 0.47 }), { bones: CREST, turn: [15, 0, 0], along: true, hold: 0.47 }, { bones: BULK, turn: [6, 0, 0], along: true, from: 0.05 }] },
      { at: /^eyestalks$/, over: 0.9, does: [ // the eyes are in like a snail's, and it wrenches itself away blind
        { bones: /^eye[LR][01]$/, turn: [0, 0, 0], size: [-0.2, -0.45, -0.2], side: 'own', hold: 0.6 }, { bones: CREST, turn: [6, -20, 8], hold: 0.52 }, { bones: BULK, turn: [0, -9, 4], from: 0.08, hold: 0.3 },
      ] },
      { at: /^tentacles$/, over: 0.8, does: [heaved([0, 0.045, -0.02], { hold: 0.4 }), { bones: BULK, turn: [-6, 0, 7], hold: 0.35 }, { bones: BELLY, turn: [26, 0, 0], side: 'own', late: 0.06, hold: 0.47 }, { bones: CREST, turn: [11, 0, 0], from: 0.12, hold: 0.47 }] },
    ],
  },
  habits: [ // Its feelers go out to you; the beak clacks; the stalked eyes part, and look two ways; it yawns, and sinks; the weight is thrown from the one fist onto the other.
    { every: [2.5, 5.5], over: 1.6, does: [{ bones: FEELERS, turn: [9, 0, 0], side: 'own', hold: 0.4, late: 0.05 }] },
    { every: [3, 7], over: 0.7, does: [{ bones: /^beak[01]$/, turn: [13, 0, 0], beats: 2 }] },
    { every: [4, 8], over: 1.7, does: [{ bones: /^eye[LR][0-2]$/, turn: [0, 12, 8], side: 'pair', hold: 0.45, late: 0.05 }] },
    { every: [5, 10], over: 1.9, does: [maw(17, { from: 0.1, hold: 0.35 }), heaved([0, 0.02, 0], { to: 0.5 }), heaved([0, -0.03, 0], { from: 0.45, hold: 0.25 }), { bones: BULK, turn: [-6, 0, 0], to: 0.55 }, { bones: BULK, turn: [6, 0, 0], from: 0.45 }, { bones: RIDGE, turn: [-12, 0, 0], side: 'own', from: 0.12, hold: 0.3 }] },
    { every: [4, 9], over: 2, does: [heaved([0.035, -0.012, 0], { hold: 0.4 }), { bones: BULK, turn: [2, 7, -7], from: 0.06, hold: 0.4 }, { bones: CREST, turn: [3, -8, 9], from: 0.16, hold: 0.35 }] },
  ],
};
