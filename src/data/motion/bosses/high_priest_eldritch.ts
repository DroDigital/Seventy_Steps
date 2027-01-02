/**
 * Out of the robe it goes on its hands and drags the rest: the back heaves over each arm it sets its weight on, and is never still.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { HEAD, legs } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion } from '../motionTypes';

const BULK = /^spine[1-3]$/;
const CHEST = /^chest$/;
const NECK = /^neck$/;
const ONLY_HEAD = /^head$/;
const HUMP = /^hump$/;
const SEAT = /^haunch$/;
const STIRS = /^stir[123]$/;

export const MOTION: Motion = {
  ...BEAST,
  rig: { hips: 'haunch', trunk: ['spine1', 'spine2', 'spine3', 'chest'], neck: ['neck'], head: 'head', legs: legs('foot*', 'arm*', 'paw*'), things: /^(flute|lamp|flame)$/ },
  skin: [{ of: /^head$/, not: /^neck$/, grows: true }], // (its crown hung in part on its neck: as that bowed deep, the skull was drawn out through the silk that goes with the head)
  sole: { // the silk it lies in and its haunch in that: they stay where they lie as its paws reach out, and are heaved after them as those pull
    of: /^(root|haunch|spine[12]|belly|flank[LR]|robe|fold\d|hem\d)$/, by: /^(robe|fold\d|hem\d)$/, within: /^(root|haunch|spine[12]|belly|flank[LR])$/, lobes: 10, high: 0.32, rim: 0.09, far: 1.4,
    pulled: { by: /^foot[LR]$/ },
    bears: [{ bones: /^robe$/, by: 0.85 }, { bones: /^haunch$/, by: 0.55 }, { bones: /^spine1$/, by: 0.34 }, { bones: /^spine2$/, by: 0.15 }, { bones: /^spine3$/, by: 0 }],
  },
  steps: { turn: { hips: 0.5, chest: 0.15, feet: 0.5 }, stride: [0.72, 1.3], lift: 0.12, clear: 0.13, plants: true },
  carriage: { hips: 5, chest: 6, list: 4, sway: 0.016, bob: 0.012, arms: 0, elbow: 0 },
  breath: { every: 3.4, chest: 2.4, shoulders: 0, belly: 2, winded: 1.2 },
  shift: { every: [2.5, 5], over: 1.5, far: 0.022, list: 3.5, turn: 2.4 },
  gaze: { chest: 0.12, yaw: 48, up: 30, down: 26, hz: 1.2 },
  waves: [{ bones: /^spine[1-3]$/, deg: 1.4, every: 4.6, late: 0.2 }],
  swells: [{ bones: /^(haunch|belly|flank[LR]|hump|throat)$/, much: 0.045, every: 3.4, late: 0.14 }],
  wields: /^(flute|lamp)$/,
  bends: [ // (what the tale will not say is what is under that silk: at every pull of its arms it was blown up over the crown like a leaf, and a blank cone stood there. It is heavy, and clings to what it hides)
    { bones: /^maskF1$/, most: 6, falls: 2.2 },
    { bones: /^maskF[2-4]$/, most: 11, falls: 2.2 },
    { bones: /^maskB[1-3]$/, most: 7 },
    { bones: /^mask[LR]$/, most: 9 },
  ],
  falls: /^(mask|flute|lamp)$/, // (as it dies: what it held, and what it hid behind)
  hurt: { // a hide with too much in it: the blow goes round it in a wave; the paw that was struck is held up off the floor, and the silk mask is knocked from its place and settles again
    guard: 0, give: 1.2, pain: 1.15, looks: 0.5, slow: 1.1,
    dent: { bones: /^(haunch|spine[1-3]|hump|belly|flank[LR]|throat)$/, push: 0.02, girth: 0.08, reach: 0.22, speed: 1.6, hz: 2.1, damp: 0.22, over: true },
    own: [
      // The bulk of it: driven in where it was struck, and then all of that comes rolling back over the place, the last fold after the first.
      { at: /^body$/, over: 1.7, does: [
        { bones: BULK, turn: [-8, 0, 0], along: true, to: 0.44, hold: 0.36, late: 0.02 },
        { bones: /^(spine3|chest)$/, turn: [0, 7, 5], to: 0.5, hold: 0.35, late: 0.03 },
        { bones: BULK, turn: [6, 0, 0], along: true, from: 0.38, to: 1, hold: 0.2, late: 0.05 },
        { bones: SEAT, turn: [0, 0, 0], move: [0, 0.004, -0.03], along: true, to: 0.6, hold: 0.35 },
        { bones: HUMP, turn: [-16, 0, 0], from: 0.08, to: 0.8, hold: 0.25 },
        { bones: NECK, turn: [9, 0, 0], from: 0.05, to: 0.66, hold: 0.35 },
        { bones: NECK, turn: [-8, 0, 0], from: 0.6, to: 1, hold: 0.2 },
        shaped({ swell: 0.85 }, { from: 0.3, to: 0.85, hold: 0.2 }),
        shaped({ blow: 0.6 }, { from: 0.05, to: 0.45, hold: 0.2 }),
      ] },
      // The head, whatever that is: thrown the way of the blow, the breath going out of it into the silk and drawn in again; it sways back.
      { at: /^head$/, over: 1.7, does: [
        { bones: NECK, turn: [-11, 0, 0], along: true, to: 0.5, hold: 0.3 },
        { bones: ONLY_HEAD, turn: [-9, 0, 0], along: true, from: 0.02, to: 0.55, hold: 0.3 },
        { bones: /^(spine3|chest)$/, turn: [-6, 0, 0], along: true, from: 0.03, to: 0.6, hold: 0.3 },
        { bones: /^(neck|head)$/, turn: [0, 7, 9], beats: 1.5, from: 0.45, to: 1, late: 0.06 },
        { bones: /^mask$/, turn: [2, -4, 4], hold: 0.45 },
        shaped({ blow: 0.95 }, { to: 0.4, hold: 0.2 }),
        shaped({ suck: 0.8 }, { from: 0.36, to: 0.8, hold: 0.3 }),
      ] },
      // The silk mask: that must not come off. It bows its head right down and away into its own flesh, and what is behind the silk goes round.
      { at: /^mask$/, over: 1.8, does: [
        { bones: NECK, turn: [0, -11, 0], from: 0.05, to: 0.95, hold: 0.5 },
        { bones: ONLY_HEAD, turn: [-3, -10, 0], from: 0.08, to: 0.97, hold: 0.5 },
        { bones: BULK, turn: [3, -6, 0], from: 0.04, to: 0.9, hold: 0.5, late: 0.04 },
        { bones: HUMP, turn: [-12, 0, 0], from: 0.05, to: 0.9, hold: 0.5 },
        { bones: STIRS, turn: [12, 16, 0], beats: 4 },
        shaped({ blow: 0.5 }, { to: 0.35, hold: 0.2 }),
      ] },
      // The silk it lies in: it draws itself in out of reach, and looks down to see that it is still covered.
      { at: /^robe$/, over: 1.6, does: [
        { bones: BULK, turn: [-6, 0, 0], along: true, to: 0.34, hold: 0.3, late: 0.02 },
        { bones: SEAT, turn: [0, -7, 6], move: [-0.022, 0.012, -0.01], from: 0.05, to: 0.8, hold: 0.45 },
        { bones: BULK, turn: [3, 5, -3], from: 0.06, to: 0.9, hold: 0.45, late: 0.04 },
        { bones: /^(neck|head)$/, turn: [10, 11, 0], from: 0.12, to: 0.95, hold: 0.45, late: 0.05 },
      ] },
      // The arm it bears on gives, and all of the bulk slides down over that shoulder and has to be thrust up again.
      { at: /^arm[LR]$/, over: 1.7, does: [
        { bones: SEAT, turn: [1, 2, -4], move: [0.012, -0.012, 0], to: 0.75, hold: 0.4 },
        { bones: BULK, turn: [1.5, 3, -4], to: 0.78, hold: 0.42, late: 0.03 },
        { bones: CHEST, turn: [2, 5, -6], to: 0.8, hold: 0.42 },
        { bones: /^(neck|head)$/, turn: [-6, -5, 10], from: 0.04, to: 0.7, hold: 0.4, late: 0.05 },
        shaped({ swell: 0.6 }, { from: 0.35, to: 0.9, hold: 0.3 }),
      ] },
      // A paw: snatched up off the floor and shaken, the bulk leant away over the other, the blind mask bowed to it.
      { at: /^paw[LR]$/, over: 1.7, does: [
        { bones: SEAT, turn: [0, 0, 4], move: [-0.03, 0, -0.02], to: 0.8, hold: 0.5 },
        { bones: BULK, turn: [-4, 0, 5], to: 0.85, hold: 0.5, late: 0.03 },
        { bones: /^(neck|head)$/, turn: [9, 12, -4], from: 0.1, to: 0.95, hold: 0.5, late: 0.05 },
        { bones: /^toe[LR][123]$/, turn: [18, 0, 0], beats: 4, from: 0.1, to: 0.9 },
      ] },
      // The flute, the lamp: it cares for those as for nothing of its flesh. It takes the thing in to its belly and closes itself over it.
      { at: /^(flute|lamp)$/, over: 1.7, does: [
        { bones: BULK, turn: [6, -4, 0], from: 0.04, to: 0.9, hold: 0.5, late: 0.04 },
        { bones: CHEST, turn: [6, 9, 0], from: 0.02, to: 0.9, hold: 0.5 },
        { bones: /^armR$/, turn: [0, 24, 0], side: 'own', from: 0, to: 0.86, hold: 0.55 },
        { bones: /^foreR$/, turn: [-14, 26, 0], side: 'own', from: 0.03, to: 0.9, hold: 0.55 },
        { bones: /^(neck|head)$/, turn: [12, -5, 0], from: 0.1, to: 0.95, hold: 0.5, late: 0.05 },
      ] },
      { over: 1.1, does: [{ bones: STIRS, turn: [7, 9, 0], beats: 3 }] },
    ],
  },
  habits: [ // Something stirs behind the silk; the back heaves; the mask is cocked at you.
    { every: [2.5, 5.5], over: 1.4, does: [{ bones: STIRS, turn: [9, 13, 0], beats: 3 }] },
    { every: [3, 6.5], over: 2, does: [
      { bones: BULK, turn: [0, 6, 6], beats: 1, late: 0.1 },
      { bones: HUMP, turn: [-12, 0, 0], hold: 0.3 },
      { bones: NECK, turn: [0, -5, -5], beats: 1, from: 0.14 },
    ] },
    { every: [4, 8], over: 2.2, does: [{ bones: HEAD, turn: [0, 6, 14], hold: 0.5, late: 0.05 }] },
    // It settles in the silk, drawing the folds up about it; a breath goes out into the mask.
    { every: [4, 8], over: 2.4, does: [
      { bones: SEAT, turn: [0, 5, 0], move: [0, -0.02, 0], beats: 1 },
      { bones: BULK, turn: [-4, 0, 0], to: 0.6, hold: 0.3, late: 0.05 },
      { bones: NECK, turn: [9, 0, 0], from: 0.4, to: 1, hold: 0.3 },
      shaped({ swell: 0.8 }, { to: 0.6, hold: 0.3 }),
      shaped({ blow: 0.7 }, { from: 0.45, to: 0.95, hold: 0.3 }),
    ] },
  ],
  adds: {
    // It weaves as it gazes, as a snake does that has no eyes to do it with.
    priest_mask: [{ from: 8, to: 92, does: [
      { bones: /^(neck|head)$/, turn: [0, 7, 8], beats: 2, late: 0.05 },
      { bones: /^(spine3|chest)$/, turn: [0, 4, 4], beats: 2, from: 0.04 },
      { bones: STIRS, turn: [10, 14, 0], beats: 5 },
    ] }],
    // All there is goes in at that mouth, a gulp and a gulp and a gulp, and each goes down the length of it.
    priest_void: [{ from: 28, to: 80, does: [
      { bones: BULK, turn: [5, 0, 0], beats: 3, late: 0.06 },
      { bones: HUMP, turn: [-12, 0, 0], beats: 3, from: 0.1 },
      { bones: /^(neck|head)$/, turn: [-6, 4, 5], beats: 3 },
      { bones: SEAT, turn: [0, 0, 0], move: [0, -0.012, 0.01], beats: 3, from: 0.08 },
    ] }],
    // As it rears the silk stays where it lies: its clip has the whole heap tipped up off the floor.
    priest_incense: [{ from: 34, to: 84, does: [{ bones: /^robe$/, turn: [9, 0, 0], hold: 0.55 }] }],
    // It comes up out of the blow with a shudder that runs back down it.
    stagger: [{ from: 2, to: 33, does: [
      { bones: /^(neck|head)$/, turn: [-9, 7, 9], hold: 0.35, late: 0.05 },
      { bones: BULK, turn: [0, 4, 5], beats: 1.5, late: 0.06 },
      shaped({ swell: 0.7 }, { from: 0.1, to: 0.8, hold: 0.3 }),
    ] }],
    // What has fallen settles into the silk, fold after fold.
    death: [{ from: 40, to: 230, does: [ // (and its head, that its clip had folded in under its own breast till the crown came out through the neck, goes down ahead of it and lies there under the silk)
      { bones: NECK, turn: [-34, 0, 0], from: 0, to: 1, hold: 0.82 },
      { bones: ONLY_HEAD, turn: [-26, 0, 6], from: 0.02, to: 1, hold: 0.82 },
    ] }, { from: 50, to: 104, does: [
      { bones: BULK, turn: [2.5, 0, 2.5], beats: 1.5, late: 0.08 },
      { bones: HUMP, turn: [9, 0, 0], beats: 1.5, from: 0.05 },
    ] }],
  },
};
