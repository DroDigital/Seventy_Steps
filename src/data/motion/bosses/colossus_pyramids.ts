/**
 * Five heads for each forepaw, and a tread the ground shakes under: the weight is brought over each foot before the next comes up. "The
 * Unknown God of the Dead, which licks its colossal chops": it is fourteen metres high and in no haste; what is nervous in it is its paws.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { HEAD, legs } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion } from '../motionTypes';

/** Its trunk before the haunches, and what lies on its breast alone. */
const FRONT = /^chest$/;
const HIPS = /^pelvis$/;
const JAW = /^jaw$/;
const LIPS = /^lip[LR]\d$/;
const TAIL = /^tail[0-2]$/;
/** The heads of its paws, that are never of one mind: these and those. */
const SOME = /^paw[LR]_h[024]$/;
const OTHERS = /^paw[LR]_h[13]$/;
const MOUTHS = /^paw[LR]_j\d$/;

export const MOTION: Motion = {
  ...BEAST,
  skin: [{ of: /^(arm|fore)[LR]/, not: /^(spine|neck|chest)$/ }], // (its maker hung its arms in part on its back)
  rig: { hips: 'pelvis', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head', legs: [...legs('palm*', 'arm*', 'paw*'), ...legs('foot*', 'thigh*', 'foot*')] },
  steps: { turn: { hips: 0.28, chest: 0.1, feet: 0.5 }, stride: [0.75, 1.3] },
  carriage: { hips: 8, chest: 9, list: 8, sway: 0.03, bob: 0.024, arms: 0, elbow: 0, arch: 7 },
  breath: { every: 2.5, chest: 4.4, shoulders: 0, belly: 2.6, winded: 1 },
  shift: { every: [2, 4.5], over: 1.6, far: 0.028, list: 3.6, turn: 2.6 },
  gaze: { chest: 0.12, yaw: 42, up: 14, down: 18, hz: 1.3 }, // (seen from under it: bowed further it shows a crown and hides the maw)
  swells: [{ bones: /^(spine|chest)$/, much: 0.075, every: 2.5, late: 0.08, tall: 0.5 }], // (a rib cage a man could stand up in, that is seen to fill)
  waves: [
    { bones: /^tail[1-3]$/, deg: 3.4, every: 3.6, late: 0.17, deeper: 1.15 },
    { bones: /^paw[LR]_(h\d|t\d[ab])$/, deg: 3.4, every: 1.9, late: 0.18 },
    { bones: /^lip[LR]\d(tip)?$/, deg: 4, every: 2.4, late: 0.2 },
  ],
  soft: [
    { bones: /^head$/, hz: 1.8, damp: 0.48, share: 0.38, most: 11 },
    { bones: /^tail[1-3]$/, hz: 1.8, damp: 0.32, share: 0.32, most: 14 },
    { bones: /^lip[LR]\d(tip)?$/, hz: 4, damp: 0.34, share: 0.45, most: 18 },
  ],
  casts: { much: 0.9, step: 0, blows: {
    colossus_dunes: [ // it is let out of the paws, and not out of the great mouth: it bows over them, and presses, and shakes with it
      { at: 0.55, ahead: -0.03, up: 0.006, lean: -11, tilt: 8, nod: -8 },
      { at: 1, ahead: 0.02, up: -0.055, lean: 12, tilt: -5, nod: -6, cock: 7, shake: 1 },
      { at: 1.6, ahead: 0.024, up: -0.07, lean: 17, tilt: 5, nod: -8, cock: -7, shake: 2 },
      { at: 2, ahead: 0.024, up: -0.066, lean: 15, tilt: 0, nod: -7, cock: 0, shake: 1.4 },
      { at: 2.5, up: -0.014, lean: 1, nod: 0 },
    ],
  } },
  adds: {
    colossus_paw: [ // it leans off the paw that goes up, and looks after it; and what it brought down it leans on
      { from: 2, to: 60, does: [{ bones: FRONT, turn: [-6, 0, -7], hold: 0.4 }, { bones: HIPS, turn: [0, 0, 0], move: [0.022, -0.012, -0.02], hold: 0.4 }, { bones: HEAD, turn: [-3, -5, 5], from: 0.12, hold: 0.35 }] },
      { from: 66, to: 112, does: [{ bones: FRONT, turn: [6, 0, 6], hold: 0.25 }, { bones: HIPS, turn: [0, 0, 0], move: [-0.012, -0.014, 0.016], hold: 0.25 }, { bones: HEAD, turn: [1, -6, -5], from: 0.1, hold: 0.2 }] },
    ],
    colossus_grasp: [ // what it has taken up it brings before the aperture, and feeds
      { from: 4, to: 58, does: [{ bones: FRONT, turn: [-5, 5, 6], hold: 0.35 }, { bones: HIPS, turn: [0, 0, 0], move: [-0.018, -0.012, -0.014], hold: 0.35 }] },
      { from: 88, to: 130, does: [{ bones: HEAD, turn: [8, 5, -4], hold: 0.4 }, { bones: JAW, turn: [12, 0, 0], beats: 2 }, { bones: LIPS, turn: [14, 0, 0], beats: 2, side: 'pair' }] },
    ],
    colossus_lumber: [ // it gathers itself on its haunches as a lion does before it goes, and its weight comes on after it when it stops
      { from: 2, to: 60, does: [{ bones: HIPS, turn: [-4, 0, 0], move: [0, -0.035, -0.04], hold: 0.35 }, { bones: HIPS, turn: [0, 0, 5], beats: 1.5, from: 0.25, to: 0.95 }, { bones: FRONT, turn: [6, 0, 0], hold: 0.4 }, { bones: HEAD, turn: [-6, 0, 0], hold: 0.4, from: 0.1 }, { bones: TAIL, turn: [0, 14, 0], beats: 1.5, late: 0.06, to: 0.85 }] },
      { from: 104, to: 159, does: [{ bones: FRONT, turn: [7, 0, 0], hold: 0.15, to: 0.8 }, { bones: HEAD, turn: [2, 0, 6], hold: 0.1, from: 0.08, to: 0.85 }, { bones: TAIL, turn: [-9, 0, 0], hold: 0.1, late: 0.06, to: 0.8 }] },
    ],
    colossus_hammer: [ // it holds the blow a very long time: it goes on rising all that while, and its head goes back
      { from: 14, to: 82, does: [{ bones: FRONT, turn: [-8, 0, 0], from: 0.05, hold: 0.45 }, { bones: HEAD, turn: [-9, 0, 0], from: 0.2, hold: 0.35 }, { bones: FRONT, turn: [0, 0, 4], beats: 1.5, from: 0.1 }, { bones: LIPS, turn: [-16, 0, 0], side: 'pair', hold: 0.5, late: 0.04 }, { bones: JAW, turn: [8, 0, 0], from: 0.3, hold: 0.4 }] },
      { from: 92, to: 139, does: [{ bones: FRONT, turn: [5, 0, 4], hold: 0.2 }, { bones: HEAD, turn: [-3, 6, -6], from: 0.1, hold: 0.2 }] },
    ],
    colossus_jaws: [ // what it has its teeth in it wrenches from side to side
      { from: 72, to: 114, does: [{ bones: HEAD, turn: [0, 14, 9], beats: 1.5 }, { bones: FRONT, turn: [0, 5, 6], beats: 1.5, from: 0.06 }, { bones: LIPS, turn: [12, 0, 0], side: 'pair', hold: 0.4 }] },
    ],
    colossus_heave: [ // down into the sand with all of its breast, and up out of it with the ground after it
      { from: 2, to: 54, does: [{ bones: HIPS, turn: [3, 0, 0], move: [0, -0.03, 0.01], hold: 0.35 }, { bones: FRONT, turn: [7, 0, 0], hold: 0.35 }, { bones: HEAD, turn: [6, 0, 0], hold: 0.3, from: 0.06 }] },
      { from: 70, to: 110, does: [{ bones: HIPS, turn: [0, 0, 0], move: [0, -0.026, 0], hold: 0.15 }, { bones: FRONT, turn: [6, 0, 3], hold: 0.15 }, { bones: HEAD, turn: [3, 0, -6], hold: 0.15, from: 0.08 }] },
    ],
    colossus_sands: [ // it stamps: up with that whole side of it, and what goes through the ground goes through it as well
      { from: 2, to: 58, does: [{ bones: FRONT, turn: [-8, -3, -8], hold: 0.35 }, { bones: HIPS, turn: [0, 0, 0], move: [0.024, 0, -0.024], hold: 0.35 }, { bones: HEAD, turn: [-5, 4, -4], from: 0.1, hold: 0.3 }, { bones: LIPS, turn: [-16, 0, 0], side: 'pair', from: 0.2, hold: 0.4 }] },
      { from: 62, to: 109, does: [{ bones: FRONT, turn: [4, 0, 6], hold: 0.15 }, { bones: FRONT, turn: [3, 0, 0], beats: 2.5, to: 0.8 }, { bones: HEAD, turn: [-4, 0, 5], beats: 2.5, from: 0.05, to: 0.85 }, { bones: TAIL, turn: [16, 0, 0], beats: 1.5, late: 0.06, to: 0.86 }] },
    ],
    colossus_dunes: [{ from: 48, to: 112, does: [{ bones: /^paw[LR]_h[024]$/, turn: [-16, 0, 0], hold: 0.4 }, { bones: /^paw[LR]_h[13]$/, turn: [-20, 0, 0], hold: 0.35, from: 0.06 }, { bones: MOUTHS, turn: [22, 0, 0], hold: 0.45, from: 0.03 }] }], // (it is the ten small ones that spit the sand)
    colossus_columns: [{ from: 16, to: 104, does: [{ bones: HEAD, turn: [-11, 0, 0], hold: 0.4 }, { bones: FRONT, turn: [-4, 0, 0], hold: 0.4 }, { bones: HEAD, turn: [0, 8, 4], beats: 1.5, from: 0.3 }] }], // (it looks up at the roof it brings down)
    phase: [{ from: 36, to: 86, does: [{ bones: HEAD, turn: [-10, 0, 0], hold: 0.4 }, { bones: HEAD, turn: [0, 9, 6], beats: 1.5, from: 0.15 }, { bones: FRONT, turn: [-4, 0, 0], hold: 0.35 }, { bones: TAIL, turn: [0, 14, 0], beats: 1.5, late: 0.06, to: 0.85 }] }],
    arrive: [
      { from: 6, to: 196, does: [{ bones: HEAD, turn: [17, 0, 0], hold: 0.86 }] }, // (nothing of it is to be seen but its paws, until it rises)
      { from: 362, to: 450, does: [{ bones: HEAD, turn: [0, 9, 13], beats: 2.5 }, { bones: LIPS, turn: [-15, 0, 0], side: 'pair', hold: 0.4, from: 0.1 }, { bones: TAIL, turn: [0, 13, 0], beats: 2.5, from: 0.12, to: 0.95, late: 0.03 }] }, // (it shakes the sand out of its mane; its paws have only now come down, and are stood on)
    ],
    stagger: [{ from: 0, to: 34, does: [{ bones: HIPS, turn: [0, 0, 6], move: [-0.03, -0.045, -0.03], hold: 0.35 }, { bones: FRONT, turn: [-6, 0, 8], hold: 0.35 }, { bones: HEAD, turn: [-8, -9, 8], from: 0.06, hold: 0.35 }, { bones: JAW, turn: [16, 0, 0], hold: 0.4 }] }],
    death: [{ from: 40, to: 130, does: [{ bones: HEAD, turn: [5, 6, 10], hold: 0.6 }, { bones: JAW, turn: [9, 0, 0], hold: 0.6, from: 0.1 }, { bones: LIPS, turn: [12, 0, 0], hold: 0.6, side: 'pair', from: 0.1 }] }],
  },
  hurt: { // too much of it to be moved: the heads of that forepaw start back from the blade and snap at it, its lips draw off its teeth and the tail goes over
    guard: 0, give: 1.5, pain: 0.9, looks: 0.6, dwells: 0.5, clip: 0.35, slow: 0.68,
    own: [
      // the great head, struck: flung up, and shaken as a lion shakes off a wasp
      { at: /^head$/, over: 1.3, does: [
        { bones: HEAD, turn: [-7, 0, 0], along: true, to: 0.5, hold: 0.4 },
        { bones: HEAD, turn: [0, 11, 8], beats: 2, from: 0.34 },
        { bones: LIPS, turn: [-22, 0, 0], side: 'pair', to: 0.7, hold: 0.45 },
        { bones: JAW, turn: [14, 0, 0], hold: 0.45 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.012, -0.022], along: true, hold: 0.4 },
      ] },
      // its breath is knocked out of it, and it heaves for it twice
      { at: /^mass$/, over: 1.7, does: [
        shaped({ breathe: -1, heave: -1 }, { to: 0.4, hold: 0.3 }), shaped({ breathe: 1, heave: 1 }, { from: 0.32, to: 0.7, hold: 0.15 }), shaped({ breathe: 1, heave: 0.8 }, { from: 0.66, hold: 0.1 }),
        { bones: /^(spine|chest)$/, turn: [0, 0, 0], size: [-0.09, -0.04, -0.09], to: 0.4, hold: 0.4 }, { bones: /^(spine|chest)$/, turn: [0, 0, 0], size: [0.07, 0.05, 0.07], from: 0.38, to: 0.8, hold: 0.2 },
        { bones: JAW, turn: [17, 0, 0], beats: 1.5 }, { bones: HIPS, turn: [0, 0, 0], move: [0, -0.022, -0.045], along: true, to: 0.62, hold: 0.4 }, { bones: FRONT, turn: [-9, 0, 0], along: true, to: 0.6, hold: 0.4 },
        { bones: HEAD, turn: [13, 0, 0], along: true, to: 0.5, hold: 0.3 }, { bones: HEAD, turn: [-12, 0, 5], from: 0.4, hold: 0.3 },
      ] },
      // the arm it leans on gives, and that shoulder goes down to its paw
      { at: /^arm[LR]$/, over: 1.2, does: [
        { bones: FRONT, turn: [7, 0, -11], hold: 0.45 }, { bones: HIPS, turn: [0, 0, 0], move: [0.02, -0.03, 0], hold: 0.4 }, { bones: HEAD, turn: [3, 13, -7], from: 0.08, hold: 0.4 },
        { bones: /^paw[LR]_h\d$/, turn: [13, 0, 0], hold: 0.4 }, { bones: JAW, turn: [13, 0, 0], from: 0.1, hold: 0.3 },
      ] },
      // a paw has heads of its own: they shriek and strike at the blade, those of the other look round, and the great one comes down to see
      { at: /^(paw[LR]|feelers)$/, over: 1.5, does: [
        { bones: /^paw[LR]_h[024]$/, turn: [-26, 7, 0], beats: 2.5 }, { bones: /^paw[LR]_h[13]$/, turn: [-22, -9, 0], beats: 2.5, from: 0.07 }, { bones: MOUTHS, turn: [24, 0, 0], beats: 2.5, from: 0.04 },
        { bones: /^paw[LR]_h\d$/, turn: [-10, 26, 0], side: 'far', from: 0.12, hold: 0.5 },
        { bones: HEAD, turn: [-11, -5, 6], to: 0.34, hold: 0.25 }, { bones: HEAD, turn: [9, 9, 0], from: 0.24, hold: 0.45 }, { bones: FRONT, turn: [-6, 0, 0], to: 0.34, hold: 0.25 }, { bones: FRONT, turn: [5, 0, 7], from: 0.2, hold: 0.4 }, { bones: LIPS, turn: [-15, 0, 0], side: 'pair', from: 0.15, hold: 0.4 },
      ] },
      // behind: the haunch gives under it, and it all but sits
      { at: /^thigh[LR]$/, over: 1.3, does: [
        { bones: HIPS, turn: [-7, 0, -9], move: [0.028, -0.065, 0], hold: 0.45 }, { bones: FRONT, turn: [3, 9, 0], hold: 0.4 }, { bones: HEAD, turn: [-3, 14, -5], from: 0.1, hold: 0.4 }, { bones: TAIL, turn: [0, 16, 0], hold: 0.35, late: 0.07, to: 0.78 },
      ] },
      // the shin: its rump swings away over the other leg, and the tail goes in
      { at: /^shin[LR]$/, over: 1.2, does: [
        { bones: HIPS, turn: [5, -6, 9], move: [-0.05, 0.004, 0.012], hold: 0.45 }, { bones: FRONT, turn: [2, 6, -5], hold: 0.35 }, { bones: HEAD, turn: [2, 10, 0], from: 0.1, hold: 0.35 }, { bones: TAIL, turn: [-17, 0, 0], hold: 0.35, late: 0.07, to: 0.78 },
      ] },
      // the foot: up off the ground with it, its rump high and its breast down, and the tail straight up
      { at: /^foot[LR]$/, over: 1.1, does: [
        { bones: HIPS, turn: [9, 0, 6], move: [-0.02, 0.05, 0.05], hold: 0.35 }, { bones: FRONT, turn: [-9, -6, 5], from: 0.05, hold: 0.35 }, { bones: HEAD, turn: [-19, -15, 5], from: 0.08, hold: 0.35 }, { bones: TAIL, turn: [17, 0, 0], hold: 0.35, late: 0.07, to: 0.78 }, { bones: JAW, turn: [15, 0, 0], hold: 0.35 },
      ] },
      // the tail is whipped away, and it starts forward from under it
      { at: /^tail$/, over: 1.2, does: [
        { bones: TAIL, turn: [0, 18, 0], beats: 2, late: 0.07, to: 0.85 }, { bones: HIPS, turn: [6, 0, 0], move: [0, -0.012, 0.03], hold: 0.35 }, { bones: HEAD, turn: [-9, 0, 0], from: 0.06, hold: 0.35 },
      ] },
      { not: /^(tail|leg|paw[LR])$/, over: 1.1, does: [{ bones: TAIL, turn: [0, 13, 0], beats: 1, late: 0.1, to: 0.85 }] },
    ],
  },
  habits: [ // The five heads of a paw look about them, each its own way; it licks its chops; the tail goes over; it snuffs from side to side.
    { every: [0.8, 2], over: 1.3, does: [{ bones: SOME, turn: [-18, 11, 0], beats: 1.5 }, { bones: OTHERS, turn: [-15, -13, 0], beats: 1.5, from: 0.12 }, { bones: MOUTHS, turn: [18, 0, 0], beats: 2, from: 0.05 }] },
    { every: [1.5, 3.5], over: 1.6, does: [{ bones: LIPS, turn: [-16, 0, 0], side: 'pair', to: 0.55, hold: 0.3, late: 0.04 }, { bones: LIPS, turn: [15, 0, 0], side: 'pair', from: 0.45, hold: 0.3, late: 0.04, to: 0.95 }, { bones: JAW, turn: [13, 0, 0], to: 0.55, hold: 0.35 }, { bones: HEAD, turn: [-5, 0, 7], hold: 0.35 }] },
    { every: [2, 4], over: 1.6, does: [{ bones: TAIL, turn: [0, 14, 0], beats: 1, late: 0.09 }] },
    { every: [2.5, 5], over: 2, does: [{ bones: HEAD, turn: [3, 9, 6], beats: 1, late: 0.05 }, { bones: FRONT, turn: [0, 3, 4], beats: 1 }] },
  ],
  later: [{ from: 1, gaze: { chest: 0.12, yaw: 42, up: 24, down: 12, hz: 1.4, keep: 0.75 } }], // (its throat once open, it carries the head high, and lets that be seen)
};
