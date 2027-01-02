/**
 * A dog's bones in a dog's gaits, and no breath in them: the head low and turning to the scent, the wings raised and now and then
 * rustling. All it does it does as a hound: it crouches before it springs, shakes itself after, and whips round to bite what has bitten it.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST, cries, HEAD_SOFT, TAIL_SOFT } from '../motionKinds';
import { HEAD } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

/** It sinks between its shoulders with its eyes on you, its haunches treading under it and its wings lifting off its back. */
const CROUCHES: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [4, 0, 0], move: [0, -0.13, -0.09], hold: 0.5 },
  { bones: /^hips$/, turn: [0, 5, 5], move: [0.03, 0, 0], beats: 2.5, from: 0.2 },
  { bones: /^(spine|chest)$/, turn: [3, 0, 0], hold: 0.5, late: 0.04 },
  { bones: /^neck$/, turn: [15, 0, 0], hold: 0.5, from: 0.05 },
  { bones: /^head$/, turn: [-15, 0, 0], hold: 0.5, from: 0.05 },
  { bones: /^wing[LR]1$/, turn: [0, -6, 14], side: 'pair', hold: 0.5, from: 0.1 },
  { bones: /^tail[1-4]$/, turn: [0, 13, 0], beats: 2, late: 0.05 },
];

/** Its head goes back on its neck as a snake's does, its jaws parting, and its weight with it. */
const DRAWS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-3, 0, 0], move: [0, -0.09, -0.11], hold: 0.45 },
  { bones: /^neck$/, turn: [-19, 0, 5], hold: 0.45, from: 0.08 },
  { bones: /^head$/, turn: [17, 0, 6], hold: 0.45, from: 0.1 },
  { bones: /^jaw$/, turn: [15, 0, 0], hold: 0.3, from: 0.35 },
  { bones: /^wing[LR]1$/, turn: [0, -5, 12], side: 'pair', hold: 0.4, from: 0.12 },
  { bones: /^tail[1-4]$/, turn: [0, 11, 0], beats: 1.5, late: 0.05 },
];

/** Up on its hind legs, it sinks on them and treads for its balance, its head cocked over the paw that is coming and its tail working behind it. */
const REARS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-5, 0, 0], move: [0, -0.1, -0.06], hold: 0.4 },
  { bones: /^hips$/, turn: [0, 7, 5], move: [0.045, 0, 0], beats: 1.5, from: 0.1 },
  { bones: /^chest$/, turn: [0, -7, -5], beats: 1.5, from: 0.15 },
  { bones: /^neck$/, turn: [-6, 0, 9], hold: 0.4, from: 0.1 },
  { bones: /^head$/, turn: [8, 0, 9], hold: 0.4, from: 0.14 },
  { bones: /^jaw$/, turn: [14, 0, 0], hold: 0.3, from: 0.35 },
  { bones: /^tail[1-4]$/, turn: [0, 14, 0], beats: 1.5, late: 0.05 },
];

/** It comes down on its forefeet, its shoulders sinking between them, its wings thrown up to stop it, and its hind end after. */
const LANDS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [8, 0, 0], move: [0, -0.1, 0.05], hold: 0.1, to: 0.7 },
  { bones: /^hips$/, turn: [-6, 0, 0], move: [0, -0.07, -0.04], hold: 0.1, from: 0.4 },
  { bones: /^neck$/, turn: [11, 0, 0], beats: 1, from: 0.05 },
  { bones: /^wing[LR]1$/, turn: [0, 0, 26], side: 'pair', beats: 1, from: 0.02 },
  { bones: /^wing[LR][2-5]$/, turn: [0, 0, 9], side: 'pair', beats: 1, late: 0.05, from: 0.04 },
  { bones: /^tail[1-3]$/, turn: [15, 0, 0], beats: 1, late: 0.06 },
];

/** It shakes itself from its nose to the end of its tail, as a wet dog does, and all its bones go with it. */
const SHAKES: readonly MotionStroke[] = [
  { bones: /^(neck|head)$/, turn: [8, 0, 0], hold: 0.6 },
  { bones: /^head$/, turn: [0, 0, 19], beats: 3.5, to: 0.8 },
  { bones: /^neck$/, turn: [0, 0, 14], beats: 3.5, from: 0.03, to: 0.84 },
  { bones: /^chest$/, turn: [0, 0, 10], beats: 3.5, from: 0.08, to: 0.88 },
  { bones: /^hips$/, turn: [0, 0, -8], move: [0, -0.04, 0], beats: 3.5, from: 0.14, to: 0.94 },
  { bones: /^wing[LR]1$/, turn: [0, -4, -13], side: 'pair', hold: 0.5 },
  { bones: /^wing[LR][1-5]$/, turn: [0, 0, 5], side: 'own', beats: 3.5, from: 0.1, to: 0.92 },
  { bones: /^tail[1-4]$/, turn: [0, 14, 0], beats: 3.5, late: 0.03, from: 0.16 },
];

/** Its head low, it goes from side to side before you with its eyes never off you, one shoulder rising and then the other, and its jaws clack. */
const STALKS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [3, 0, 0], move: [0, -0.1, -0.03], hold: 0.55 },
  { bones: /^hips$/, turn: [0, 5, 5], move: [0.06, 0, 0], beats: 1.5 },
  { bones: /^chest$/, turn: [0, -6, -7], beats: 1.5, from: 0.04 },
  { bones: /^neck$/, turn: [15, 0, 0], hold: 0.55, from: 0.03 },
  { bones: /^(neck|head)$/, turn: [-3, 9, 5], beats: 1.5, late: 0.05, from: 0.06 },
  { bones: /^jaw$/, turn: [19, 0, 0], hold: 0.05, from: 0.3, to: 0.46 },
  { bones: /^jaw$/, turn: [19, 0, 0], hold: 0.05, from: 0.47, to: 0.63 },
  { bones: /^wing[LR]1$/, turn: [0, -5, 9], beats: 1.5, side: 'own', from: 0.08 },
  { bones: /^tail[1-4]$/, turn: [0, 13, 0], beats: 1.5, late: 0.06 },
];

/** It springs back off its forefeet from what it has bitten, its jaws closing on nothing. */
const RECOILS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-5, 0, 0], move: [0, -0.09, -0.11], hold: 0.25 },
  { bones: /^neck$/, turn: [-9, 0, 0], hold: 0.25, from: 0.05 },
  { bones: /^head$/, turn: [5, 0, 10], hold: 0.25, from: 0.08 },
  { bones: /^jaw$/, turn: [20, 0, 0], hold: 0.05, from: 0.25, to: 0.7 },
  { bones: /^wing[LR]1$/, turn: [0, 0, 13], side: 'pair', hold: 0.2 },
  { bones: /^tail[1-3]$/, turn: [-9, 0, 0], late: 0.05 },
];

/** How it waits: a crouching hound, low between its shoulders on bent legs, its weight going slowly from one to the other and its head weaving after you. */
const PROWLS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [1, 0, 0], move: [0, -0.065, -0.025], hold: 0.8 },
  { bones: /^neck$/, turn: [14, 0, 0], hold: 0.8, from: 0.02 },
  { bones: /^head$/, turn: [-9, 0, 0], hold: 0.8, from: 0.03 },
  { bones: /^hips$/, turn: [0, 3, 4], move: [0.034, 0, 0], beats: 2.5 },
  { bones: /^chest$/, turn: [0, -3, -6], beats: 2.5, from: 0.03 },
  { bones: /^(neck|head)$/, turn: [0, 6, 3], beats: 2.5, late: 0.03, from: 0.05 },
  { bones: /^wing[LR]1$/, turn: [0, 0, 5], beats: 2.5, side: 'own', from: 0.05 },
  { bones: /^tail[1-4]$/, turn: [0, 9, 0], beats: 2.5, late: 0.03 },
];

/** It has something in its jaws, and breaks its neck: braced on all four feet, its head flung from side to side to the shoulder. */
const WORRIES: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [5, 0, 0], move: [0, -0.07, -0.12], hold: 0.55 },
  { bones: /^neck$/, turn: [0, 15, 9], beats: 3, to: 0.9 },
  { bones: /^head$/, turn: [0, 17, 17], beats: 3, from: 0.04, to: 0.94 },
  { bones: /^chest$/, turn: [0, 7, 5], beats: 3, to: 0.88 },
  { bones: /^hips$/, turn: [0, -5, 0], move: [0.04, 0, 0], beats: 3, from: 0.06, to: 0.96 },
  { bones: /^wing[LR]1$/, turn: [0, 0, 12], beats: 3, side: 'own', from: 0.08 },
  { bones: /^tail[1-4]$/, turn: [0, -14, 0], beats: 3, late: 0.04 },
];

/** It folds the wings it came on, first the arms of them and then the fingers, shrugging them down onto its back. */
const FOLDS: readonly MotionStroke[] = [
  { bones: /^wing[LR]1$/, turn: [0, 0, -21], side: 'pair', hold: 0.4 },
  { bones: /^wing[LR][2-5]$/, turn: [0, 4, -7], side: 'pair', hold: 0.35, late: 0.05, from: 0.06 },
  { bones: /^wing[LR][1-5]$/, turn: [0, 0, 6], side: 'pair', beats: 4, from: 0.3 },
];

/** A bay: down with the head for it, then up with all of it from the haunches, and the throat working in each of its three great notes. No breath goes into it. */
const BAYS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-9, 0, 0], move: [0, -0.1, -0.08], hold: 0.6 },
  { bones: /^hips$/, turn: [-5, 0, 0], move: [0, 0.05, 0.03], beats: 3 },
  { bones: /^(neck|head)$/, turn: [-8, 0, 0], beats: 3, late: 0.03 },
  { bones: /^(neck|head)$/, turn: [0, 13, 0], beats: 1, from: 0.05 },
  { bones: /^jaw$/, turn: [13, 0, 0], beats: 3, from: 0.03 },
  { bones: /^chest$/, turn: [-4, 0, 0], beats: 3, from: 0.02 },
  { bones: /^wing[LR]1$/, turn: [0, 0, 17], side: 'pair', beats: 3, from: 0.04 },
  { bones: /^wing[LR][2-5]$/, turn: [0, 0, 6], side: 'pair', beats: 3, late: 0.05, from: 0.06 },
  { bones: /^tail[1-4]$/, turn: [11, 0, 0], beats: 3, late: 0.05 },
];

/** Its hind legs go from under it, and it treads and beats its wings to be over its feet again. */
const REELS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-9, 0, 13], move: [0.12, -0.13, -0.05], hold: 0.2 },
  { bones: /^spine$/, turn: [0, 9, -7], hold: 0.2, from: 0.06 },
  { bones: /^(neck|head)$/, turn: [0, 0, 13], beats: 2.5, from: 0.1 },
  { bones: /^wing[LR]1$/, turn: [0, 0, 19], beats: 2, side: 'own', from: 0.04 },
  { bones: /^tail[1-4]$/, turn: [0, 15, 0], beats: 1.5, late: 0.06 },
];

/** Its last bay breaks in its throat, and its legs begin to go under it. */
const BREAKS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [-5, 0, 7], move: [0.05, -0.08, -0.04], hold: 0.1, from: 0.15 },
  { bones: /^(neck|head)$/, turn: [-5, 9, 6], beats: 1.5, late: 0.05 },
  { bones: /^jaw$/, turn: [13, 0, 0], beats: 2 },
  { bones: /^wing[LR]1$/, turn: [0, 0, 17], side: 'own', beats: 1.5, from: 0.05 },
  { bones: /^tail[1-4]$/, turn: [0, 15, 0], beats: 1.5, late: 0.06 },
];

/** Down on its haunches in the figure on its amulet, and it is already going: its wings shiver to their tips with what they will be, and its head sinks. */
const GOES: readonly MotionStroke[] = [
  { bones: /^wing[LR][1-5]$/, turn: [0, 0, 5], side: 'pair', beats: 9, late: 0.03, from: 0.12 },
  { bones: /^neck$/, turn: [13, 0, 0], hold: 0.7, from: 0.2, to: 1.6 },
  { bones: /^(neck|head)$/, turn: [0, 0, 6], beats: 3, from: 0.1 },
  { bones: /^jaw$/, turn: [12, 0, 0], beats: 2, from: 0.15 },
  { bones: /^tail[1-4]$/, turn: [0, 12, 0], beats: 2, late: 0.06 },
];

/** The bay is done: its jaws close on the end of it, its wings are shrugged down and its head sinks between its shoulders with its eyes on you. */
const SETTLES: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [3, 0, 0], move: [0, -0.09, -0.02], hold: 0.2 },
  { bones: /^neck$/, turn: [15, 0, 0], hold: 0.25, from: 0.04 },
  { bones: /^head$/, turn: [-6, 0, 0], hold: 0.25, from: 0.08 },
  { bones: /^(neck|head)$/, turn: [0, 8, 5], beats: 1, from: 0.15 },
  { bones: /^jaw$/, turn: [15, 0, 0], beats: 2, from: 0.3 },
  { bones: /^wing[LR]1$/, turn: [0, 0, -15], side: 'pair', hold: 0.2 },
];

/** What it does with its nose to the floor before it bays. */
const DIPS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [5, 0, 0], move: [0, -0.08, -0.04], hold: 0.3 },
  { bones: /^(neck|head)$/, turn: [15, 0, 0], hold: 0.3, late: 0.04 },
  { bones: /^(neck|head)$/, turn: [0, 9, 6], beats: 1.5, from: 0.1 },
  { bones: /^wing[LR]1$/, turn: [0, 0, -11], side: 'pair', hold: 0.3 },
];

export const MOTION: Motion = {
  ...BEAST,
  lies: /^tail\d/,
  bends: [{ bones: /^tail[2-6]$/, most: 24 }],
  skin: [{ of: /^wing[LR][3-5]/, not: /^(chest|spine|hips)$/ }],
  carriage: { hips: 6, chest: 5, list: 4, sway: 0.014, bob: 0.016, arms: 0, elbow: 0, arch: 13 },
  breath: null,
  shift: { every: [2.2, 5], over: 0.9, far: 0.028, list: 3.4, turn: 2.6 },
  gaze: { chest: 0.1, yaw: 68, up: 36, down: 40, hz: 2, keep: 0.75, throws: 1 }, // (its head dips and casts about as it stands: that is its own)
  waves: [
    { bones: /^wing[LR][1-5]$/, deg: 1.9, every: 3.6, late: 0.13 },
    { bones: /^(neck|head)$/, deg: 2.6, every: 4.3, late: 0.18 }, // its head is never quite at rest on its neck: it weighs the scent from side to side
  ],
  soft: [
    HEAD_SOFT, TAIL_SOFT,
    { bones: /^wing[LR][2-5]$/, hz: 2.4, damp: 0.32, share: 0.32, most: 13 },
    { bones: /^jaw$/, hz: 3.6, damp: 0.4, share: 0.3, most: 8 },
  ],
  adds: {
    hound_snap: [{ from: 2, to: 31, does: DRAWS }, { from: 42, to: 58, does: RECOILS }],
    hound_snap_2: [{ from: 0, to: 15, does: DRAWS }, { from: 27, to: 67, does: STALKS }],
    hound_pounce: [{ from: 2, to: 36, does: CROUCHES }, { from: 50, to: 66, does: LANDS }, { from: 58, to: 84, does: SHAKES }],
    hound_wings: [{ from: 4, to: 38, does: CROUCHES }, { from: 68, to: 86, does: LANDS }, { from: 80, to: 113, does: FOLDS }, { from: 82, to: 113, does: STALKS }],
    hound_dive: [{ from: 2, to: 48, does: CROUCHES }, { from: 68, to: 86, does: LANDS }, { from: 82, to: 116, does: SHAKES }],
    hound_worry: [{ from: 0, to: 16, does: DRAWS }, { from: 32, to: 64, does: WORRIES }],
    hound_maul: [{ from: 2, to: 27, does: REARS }],
    hound_maul_2: [{ from: 0, to: 12, does: REARS }],
    hound_maul_3: [{ from: 2, to: 21, does: REARS }, { from: 38, to: 84, does: STALKS }],
    hound_bay: [{ from: 2, to: 26, does: DIPS }, { from: 24, to: 76, does: BAYS }, { from: 66, to: 92, does: SETTLES }],
    phase: [{ from: 0, to: 16, does: DIPS }, { from: 12, to: 82, does: BAYS }, { from: 72, to: 96, does: SETTLES }],
    stagger: [{ from: 3, to: 34, does: REELS }],
    death: [{ from: 2, to: 30, does: BREAKS }, { from: 24, to: 80, does: GOES }],
    howl: [{ from: 0, to: 18, does: DIPS }, { from: 20, to: 106, does: BAYS }, { from: 96, to: 120, does: SETTLES }], // (its jaw widest at 30, as the howl of its arrival is heard)
  },
  hurt: { // there is no flesh on it to take a blow: its bones take it, and are knocked from under it, and it is on them again; then it whips round and bites at the place, as a dog does at what has bitten it
    guard: 0, give: 1.15, back: 1.2, damp: 0.8, looks: 0.7, knock: { far: 0.09, hz: 1.8, damp: 0.75 },
    own: [
      cries(22, 0.6),
      { not: /^(head|jaw|neck|hips|tail|wing[LR]|fore[LR]|hind[LR])$/, over: 1.25, does: [ // in the ribs or the back: all four legs give, it is bent round the place, the wing on that side claps down over it and the other is flung up to hold it
        { bones: /^hips$/, turn: [0, 0, -9], move: [-0.1, -0.135, 0], hold: 0.5, to: 0.6 },
        { bones: /^(spine|chest)$/, turn: [0, 8, 6], hold: 0.5, to: 0.7, late: 0.03 },
        { bones: /^wing[LR]1$/, turn: [0, 6, -30], hold: 0.5, to: 0.7 },
        { bones: /^wing[LR]1$/, turn: [0, 6, 30], side: 'far', hold: 0.45, to: 0.66 },
        { bones: /^wing[LR][2-5]$/, turn: [0, 4, 9], side: 'far', hold: 0.4, late: 0.04, to: 0.7 },
        { bones: /^(neck|head)$/, turn: [7, 27, 0], hold: 0.25, from: 0.24 },
        { bones: /^jaw$/, turn: [24, 0, 0], hold: 0.05, from: 0.36, to: 0.56 },
        { bones: /^jaw$/, turn: [20, 0, 0], hold: 0.05, from: 0.56, to: 0.74 },
      ] },
      { at: /^hips$/, over: 1.3, does: [ // on the rump: that is knocked down under it and it sits, propped on its forelegs with its wings flung out and its head up, and then is round upon whoever is behind it
        { bones: /^hips$/, turn: [-15, -5, -8], move: [-0.05, -0.14, -0.05], hold: 0.45, to: 0.66 },
        { bones: /^(neck|head)$/, turn: [-9, 0, 0], hold: 0.2, to: 0.4 },
        { bones: /^wing[LR]1$/, turn: [0, 5, 21], side: 'pair', hold: 0.3, to: 0.6 },
        { bones: /^(spine|chest)$/, turn: [0, 11, 0], hold: 0.3, from: 0.24, late: 0.04 },
        { bones: /^(neck|head)$/, turn: [5, 30, 0], hold: 0.3, from: 0.32 },
        { bones: /^jaw$/, turn: [24, 0, 0], hold: 0.05, from: 0.48, to: 0.66 },
        { bones: /^jaw$/, turn: [20, 0, 0], hold: 0.05, from: 0.66, to: 0.82 },
      ] },
      { at: /^(head|jaw|neck)$/, over: 1.35, does: [ // in the head: it is flung from the blade, back on its haunches with its forelegs braced where that came from in front, both wings thrown open, and shakes it out hard and low
        { bones: /^hips$/, turn: [-12, 0, 0], along: true, move: [0, -0.17, -0.16], hold: 0.5, to: 0.56 },
        { bones: /^wing[LR]1$/, turn: [0, 4, 24], side: 'pair', hold: 0.45, to: 0.58 },
        { bones: /^wing[LR][2-5]$/, turn: [0, 4, 8], side: 'pair', hold: 0.4, to: 0.62, late: 0.04 },
        { bones: /^neck$/, turn: [17, 0, 0], hold: 0.35, from: 0.34 },
        { bones: /^(neck|head)$/, turn: [0, 5, 18], beats: 4, from: 0.36, to: 0.97 },
        { bones: /^chest$/, turn: [0, 0, 7], beats: 4, from: 0.4 },
        { bones: /^wing[LR]1$/, turn: [0, 0, 7], beats: 4, side: 'own', from: 0.44 },
      ] },
      { at: /^fore/, over: 1.35, does: [ // in a foreleg: that shoulder goes down, the wing over it beating to hold it up, and its face goes down to the leg
        { bones: /^hips$/, turn: [0, 5, 0], move: [0, -0.055, -0.03], hold: 0.5, to: 0.8 },
        { bones: /^chest$/, turn: [0, 0, -9], hold: 0.5, to: 0.8 },
        { bones: /^wing[LR]1$/, turn: [0, 0, 27], beats: 2, to: 0.85 },
        { bones: /^wing[LR][2-5]$/, turn: [0, 0, 9], beats: 2, late: 0.05, to: 0.9 },
        { bones: /^neck$/, turn: [5, 15, 0], hold: 0.35, from: 0.16 },
        { bones: /^head$/, turn: [2, 14, 7], hold: 0.35, from: 0.2 },
        { bones: /^jaw$/, turn: [20, 0, 0], beats: 2.5, from: 0.36, to: 0.84 },
      ] },
      { at: /^hind/, over: 1.35, does: [ // in a hind leg: that haunch drops from under it, its back comes round, and it snaps at its own flank
        { bones: /^hips$/, turn: [-10, -11, -15], move: [0.06, -0.155, -0.03], hold: 0.5, to: 0.8 },
        { bones: /^(spine|chest)$/, turn: [0, 13, 0], hold: 0.3, from: 0.08, late: 0.04 },
        { bones: /^(neck|head)$/, turn: [8, 33, 0], hold: 0.3, from: 0.2 },
        { bones: /^jaw$/, turn: [24, 0, 0], hold: 0.05, from: 0.36, to: 0.54 },
        { bones: /^jaw$/, turn: [24, 0, 0], hold: 0.05, from: 0.54, to: 0.72 },
        { bones: /^wing[LR]1$/, turn: [0, 0, 22], side: 'far', hold: 0.45, to: 0.7 },
      ] },
      { at: /^wing/, over: 1.4, does: [ // in a wing: that one is folded down against its side and shudders there, it reels away from it, and the other beats for both
        { bones: /^wing[LR]1$/, turn: [0, 14, -32], hold: 0.65 },
        { bones: /^wing[LR][2-5]$/, turn: [0, 5, -9], hold: 0.45, late: 0.04 },
        { bones: /^wing[LR][1-5]$/, turn: [0, 0, 6], beats: 6, from: 0.3 },
        { bones: /^wing[LR]1$/, turn: [0, 0, 33], side: 'far', beats: 2.5, from: 0.05, to: 0.85 },
        { bones: /^wing[LR][2-5]$/, turn: [0, 0, 11], side: 'far', beats: 2.5, late: 0.05, from: 0.08, to: 0.9 },
        { bones: /^hips$/, turn: [0, 0, 8], move: [-0.13, -0.11, 0], hold: 0.5, to: 0.66 },
        { bones: /^(neck|head)$/, turn: [-6, 21, 0], hold: 0.3, from: 0.2 },
      ] },
      { at: /^tail$/, over: 1.1, does: [ // in the tail: it whips it in under it, hollows its back and jumps round after whoever has hold of it
        { bones: /^tail[1-4]$/, turn: [-23, 0, 0], hold: 0.4, late: 0.04 },
        { bones: /^hips$/, turn: [4, -11, 0], move: [0, -0.07, 0.06], hold: 0.45, to: 0.62 },
        { bones: /^(spine|chest)$/, turn: [-5, 12, 0], hold: 0.3, from: 0.05 },
        { bones: /^(neck|head)$/, turn: [0, 31, 0], hold: 0.3, from: 0.12 },
        { bones: /^jaw$/, turn: [24, 0, 0], hold: 0.05, from: 0.32, to: 0.55 },
      ] },
      { not: /^tail$/, over: 1, does: [{ bones: /^tail[1-3]$/, turn: [-15, 0, 0], late: 0.05 }] },
    ],
  },
  habits: [ // It is seldom out of its crouch; it rustles its wings; it throws up its head to the scent; it goes down with its nose to the floor and casts about for it; it shakes itself from end to end, as a dog does; its jaws clack.
    { every: [0.3, 1.4], over: 6, does: PROWLS },
    { every: [2.5, 5.5], over: 0.9, does: [{ bones: /^wing[LR]1$/, turn: [0, -6, 15], side: 'pair', beats: 2 }, { bones: /^wing[LR][2-5]$/, turn: [0, 0, 6], side: 'pair', beats: 2, late: 0.05 }] },
    { every: [5, 10], over: 1.8, does: [{ bones: HEAD, turn: [-12, 5, 0], hold: 0.45, late: 0.05 }, { bones: /^head$/, turn: [-4, 0, 0], beats: 4, from: 0.2, to: 0.85 }] },
    { every: [3.5, 8], over: 2.6, does: STALKS },
    { every: [9, 16], over: 1.2, does: SHAKES },
    { every: [5, 10], over: 0.9, does: [{ bones: /^jaw$/, turn: [17, 0, 0], to: 0.5, hold: 0.1 }, { bones: /^jaw$/, turn: [17, 0, 0], from: 0.48, hold: 0.1 }] },
  ],
};
