/**
 * The father of serpents: a man's trunk reared out of a coil, the head held level while the rest sways; the coil goes the way he goes,
 * and its end comes last.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, GIANT } from '../motionKinds';
import { arms } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

/** His crawl goes up through the man on it: each push of the coil throws him over to its side and sinks him on it, his head the last to come after and held level; the arms row against it. */
const CRAWLS: readonly MotionStroke[] = [
  { bones: /^hips$/, turn: [4, 0, 0], move: [0, -0.022, 0], beats: 2, side: 'own' },
  { bones: /^(hips|spine|chest)$/, turn: [0, 3, 4.5], beats: 1, late: 0.07, side: 'own' },
  { bones: /^(neck|nape)$/, turn: [0, -3, -6], beats: 1, from: 0.12, side: 'own' },
  { bones: /^arm[LR]$/, turn: [0, 9, 3], beats: 1, from: 0.08, side: 'own' },
  { bones: /^fore[LR]$/, turn: [-7, 5, 0], beats: 1, from: 0.16, side: 'own' },
  { bones: /^wing(tip)?[LR]$/, turn: [0, -6, 9], beats: 2, late: 0.06, side: 'pair' },
];

export const MOTION: Motion = {
  ...GIANT,
  skin: [{ of: /^wing/, not: /^nape$/ }], // (its maker hung the wings' ends in part on the nape)
  rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck', 'nape'], head: 'head', arms: arms('scap*', 'arm*', 'fore*', 'hand*', [0.6, 0.6]), base: 'coil1' },
  steps: { turn: { hips: 0.12, chest: 0.05, feet: 0.72 }, stride: [0.8, 1.35] },
  carriage: { hips: 6, chest: 6, list: 3, sway: 0.014, bob: 0.006, arms: 9, elbow: 7 },
  serpent: { line: /^(coil\d+|tail\d|rattle)$/, coil: /^(coil\d+|tail1)$/, shoots: /^yig_(strike|fangs|slither)$/ },
  breath: { every: 4.4, chest: 1.9, shoulders: 1.5, belly: 0.8, winded: 0.9 },
  shift: null,
  gaze: { chest: 0.16, yaw: 60, up: 34, down: 42, hz: 1.7 },
  lean: { start: 0.42, pace: 5, most: 11 },
  waves: [
    { bones: /^(hips|spine|chest)$/, deg: 2.8, every: 4.8, late: 0.18 },
    { bones: /^coil([2-9]|1\d)$/, deg: 1.3, every: 5, late: 0.09, axes: [1, 0] },
    { bones: /^wing(tip)?[LR]$/, deg: 5.5, every: 4.4, late: 0.2 },
    { bones: /^(neck|nape)$/, deg: 3, every: 3.9, late: 0.2 },
  ],
  soft: [
    { bones: /^head$/, hz: 2.4, damp: 0.55, share: 0.2, most: 7 },
    { bones: /^hand[LR]$/, hz: 3.2, damp: 0.42, share: 0.38, most: 16 },
    { bones: /^wing(tip)?[LR]$/, hz: 2, damp: 0.34, share: 0.35, most: 14 },
    { bones: /^tongue\d$/, hz: 5, damp: 0.3, share: 0.5, most: 22 },
  ],
  adds: { // (his clips move his head and his jaws, and leave the length of him below them standing like a post)
    walk: [{ from: 0, to: 72, round: true, does: CRAWLS }],
    run: [{ from: 0, to: 44, round: true, does: CRAWLS }],
    yig_fangs: [{ from: 1, to: 33, does: [ // (drawn back into his crook before the bite)
      { bones: /^(hips|spine|chest)$/, turn: [-7, 0, 0], hold: 0.4, side: 'own' },
      { bones: /^(neck|nape)$/, turn: [-12, 0, 0], hold: 0.4, from: 0.05, side: 'own' },
      { bones: /^head$/, turn: [24, 0, 0], hold: 0.4, from: 0.05, side: 'own' },
      { bones: /^arm[LR]$/, turn: [14, 0, 14], hold: 0.4, side: 'pair' },
      { bones: /^wing[LR]$/, turn: [0, -14, 20], hold: 0.4, side: 'pair' },
    ] }],
    yig_strike: [{ from: 2, to: 40, does: [ // (he gathers himself down over the coil, and holds that)
      { bones: /^hips$/, turn: [-9, 0, 0], move: [0, -0.07, -0.02], hold: 0.5, side: 'own' },
      { bones: /^(spine|chest)$/, turn: [-8, 0, 5], hold: 0.5, side: 'own' },
      { bones: /^(neck|nape)$/, turn: [-13, 0, 0], hold: 0.5, from: 0.05, side: 'own' },
      { bones: /^head$/, turn: [30, 0, -5], hold: 0.5, from: 0.05, side: 'own' },
      { bones: /^arm[LR]$/, turn: [16, 0, 16], hold: 0.5, side: 'pair' },
      { bones: /^wing[LR]$/, turn: [0, -16, 22], hold: 0.5, side: 'pair' },
      { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 7, side: 'own' },
    ] }],
    yig_venom: [
      { from: 3, to: 37, does: [ // (it comes up his throat, and he leans back from it with his arms drawn in)
        { bones: /^(hips|spine|chest)$/, turn: [-7, 0, 0], hold: 0.45, late: 0.05, side: 'own' },
        { bones: /^(chest|neck|nape)$/, turn: [0, 0, 0], size: [0.14, 0.14, 0], beats: 2, late: 0.08, side: 'own' },
        { bones: /^fore[LR]$/, turn: [-26, 0, 0], hold: 0.45, side: 'pair' },
        { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 6, side: 'own' },
      ] },
    ],
    yig_coils: [{ from: 1, to: 31, does: [ // (wound up the other way, from the hips)
      { bones: /^(hips|spine|chest)$/, turn: [-4, 9, 4], hold: 0.35, late: 0.05, side: 'own' },
      { bones: /^(neck|nape)$/, turn: [0, -9, 0], hold: 0.35, side: 'own' },
      { bones: /^wing[LR]$/, turn: [0, -14, 18], hold: 0.35, side: 'pair' },
    ] }],
    yig_slither: [
      { from: 4, to: 52, does: [ // (he goes down on the coil, and his breast comes over it, before it is let go)
        { bones: /^hips$/, turn: [7, 0, 0], move: [0, -0.06, -0.015], hold: 0.45, side: 'own' },
        { bones: /^(spine|chest)$/, turn: [11, 0, 0], hold: 0.45, side: 'own' },
        { bones: /^(neck|nape)$/, turn: [-13, 0, 0], hold: 0.45, side: 'own' },
        { bones: /^head$/, turn: [-3, 0, 0], hold: 0.45, side: 'own' },
        { bones: /^arm[LR]$/, turn: [18, 0, 14], hold: 0.45, side: 'pair' },
        { bones: /^wing[LR]$/, turn: [0, 20, 0], hold: 0.45, side: 'pair' },
        { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 7, side: 'own' },
      ] },
      { from: 98, to: 144, does: [{ bones: /^(spine|chest|neck|nape)$/, turn: [0, 5, 6], beats: 1, late: 0.06, side: 'own' }, { bones: /^head$/, turn: [0, -8, -14], beats: 1, side: 'own' }] },
    ],
    summon: [{ from: 6, to: 78, does: [ // (he goes up on it to all his height with his arms held out, and calls them from between the stones)
      { bones: /^(hips|spine|chest)$/, turn: [-7, 0, 0], hold: 0.4, late: 0.04, side: 'own' },
      { bones: /^head$/, turn: [-16, 0, 0], hold: 0.4, from: 0.1, side: 'own' },
      { bones: /^arm[LR]$/, turn: [-26, 0, 34], hold: 0.45, from: 0.04, side: 'pair' },
      { bones: /^fore[LR]$/, turn: [-24, 0, 0], hold: 0.45, from: 0.1, side: 'pair' },
      { bones: /^wing[LR]$/, turn: [0, -12, 16], hold: 0.45, side: 'pair' },
      { bones: /^(neck|nape)$/, turn: [0, 7, 0], beats: 2, from: 0.3, side: 'own' },
      { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 11, side: 'own' },
    ] }],
    yig_rattle: [{ from: 6, to: 92, does: [ // (the breath for it goes down him and comes up again, and he lays it out before him from side to side)
      { bones: /^(hips|spine|chest)$/, turn: [-9, 0, 0], hold: 0.4, late: 0.05, to: 0.46, side: 'own' },
      { bones: /^(hips|spine|chest)$/, turn: [9, 0, 0], hold: 0.45, from: 0.4, side: 'own' },
      { bones: /^(neck|nape)$/, turn: [-10, 0, 0], hold: 0.4, side: 'own' },
      { bones: /^(chest|neck|nape)$/, turn: [0, 11, 0], beats: 1.5, from: 0.42, side: 'own' },
      { bones: /^arm[LR]$/, turn: [18, 0, 16], hold: 0.45, side: 'pair' },
      { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 13, side: 'own' },
    ] }],
    stagger: [{ from: 0, to: 34, does: [
      { bones: /^(hips|spine|chest)$/, turn: [-9, 0, 5], hold: 0.4, late: 0.05, side: 'own' },
      { bones: /^(neck|nape)$/, turn: [11, 0, 7], hold: 0.4, from: 0.05, side: 'own' },
      { bones: /^arm[LR]$/, turn: [-12, 0, 24], hold: 0.4, side: 'pair' },
      { bones: /^wing[LR]$/, turn: [0, -14, 20], hold: 0.35, side: 'pair' },
    ] }],
    death: [
      { from: 2, to: 46, does: [ // (it goes up through him once more, and he tears at the air)
        { bones: /^(hips|spine|chest|neck|nape)$/, turn: [0, 0, 9], beats: 1.5, late: 0.05, side: 'own' },
        { bones: /^arm[LR]$/, turn: [-20, 0, 26], hold: 0.35, side: 'pair' },
        { bones: /^fore[LR]$/, turn: [-20, 0, 0], beats: 2, side: 'pair' },
      ] },
      { from: 50, to: 128, does: [ // (the rattle is the last of him to be still)
        { bones: /^(tail3|rattle)$/, turn: [0, 10, 0], beats: 10, side: 'own' },
        { bones: /^hand[LR]$/, turn: [-12, 0, 0], beats: 1.5, side: 'pair' },
      ] },
      { from: 52, to: 152, does: [{ bones: /^wing[LR]$/, turn: [-24, 0, 0], hold: 0.5, side: 'pair' }] }, // (and the tent of his wings comes down over him, the one fold after the other)
    ],
    phase: [{ from: 16, to: 112, does: [ // (the serpent in him comes up through the man: it goes up the length of him, three times over)
      { bones: /^(hips|spine|chest|neck|nape)$/, turn: [-2, 0, 12], beats: 3, late: 0.05, side: 'own' },
      { bones: /^head$/, turn: [0, 0, -14], beats: 3, from: 0.15, side: 'own' },
      { bones: /^arm[LR]$/, turn: [-14, 0, 22], hold: 0.5, side: 'pair' },
      { bones: /^hand[LR]$/, turn: [-16, 0, 0], beats: 4, side: 'pair' },
      { bones: /^wing[LR]$/, turn: [0, -10, 12], beats: 2.5, side: 'pair' },
      { bones: /^coil([1-9]|1\d)$/, turn: [0, 0, 0], size: [0.12, 0.12, 0.12], beats: 2.5, late: 0.02 },
      { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 15, side: 'own' },
    ] }],
    arrive: [
      { from: 214, to: 330, does: [ // (he tastes the air for who has come, the head going level from side to side)
        { bones: /^(chest|neck|nape)$/, turn: [0, 12, 8], beats: 1.5, late: 0.04, side: 'own' },
        { bones: /^head$/, turn: [0, 0, -14], beats: 1.5, side: 'own' },
        { bones: /^jaw$/, turn: [7, 0, 0], beats: 4, side: 'own' },
        { bones: /^tongue[12]$/, turn: [-15, 0, 0], beats: 6, late: 0.02, side: 'own' },
        { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 18, side: 'own' },
      ] },
      { from: 316, to: 448, does: [
        { bones: /^(hips|spine|chest)$/, turn: [-9, 0, 0], hold: 0.35, late: 0.05, side: 'own' },
        { bones: /^(neck|nape)$/, turn: [-8, 0, 0], hold: 0.35, side: 'own' },
        { bones: /^head$/, turn: [20, 0, 0], hold: 0.35, side: 'own' },
        { bones: /^arm[LR]$/, turn: [-14, 0, 24], hold: 0.35, side: 'pair' },
        { bones: /^wing[LR]$/, turn: [0, -14, 20], hold: 0.35, side: 'pair' },
        { bones: /^hand[LR]$/, turn: [-14, 0, 0], beats: 3, side: 'pair' },
      ] },
    ],
  },
  // All of him stands on one foot, his own coil, and that lies where it lies: what is struck above it is bent about it. He has a spine to
  // answer with, and it always answers as a snake's: away from what bit it, and into the crook he strikes out of, his jaws open.
  hurt: {
    give: 1.7, pain: 1.2, guard: 0.45, looks: 0.4, slow: 0.9,
    own: [
      cries(24, 1),
      { not: /^rattle$/, over: 1.8, does: [{ bones: /^tail[12]$/, turn: [12, 0, 0], hold: 0.5 }, { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 10 }] },
      // (what is struck above it goes down into the coil: it clenches under him, from the trunk out, and the end of him lashes last of all)
      { not: /^(coil|tail)$/, over: 1.3, does: [
        { bones: /^coil([1-9]|1\d)$/, turn: [0, 0, 0], size: [0.15, 0.15, 0.15], hold: 0.25, late: 0.03, to: 0.6 },
        { bones: /^coil([6-9]|1\d)$/, turn: [0, 6, 0], beats: 1.5, from: 0.08, late: 0.03, side: 'own' },
        { bones: /^tail[1-3]$/, turn: [14, 22, 0], beats: 1.5, from: 0.3, late: 0.06, side: 'own' },
      ] },
      // the trunk: thrown back from it, all the length of him, and the neck drawn into its crook over that, the arms flung wide with their claws out
      { at: /^trunk$/, over: 1.15, does: [
        { bones: /^(hips|spine|chest)$/, turn: [-8, 0, 0], hold: 0.6, to: 0.85, late: 0.03, along: true },
        { bones: /^(hips|spine|chest)$/, turn: [-2, 0, 4], hold: 0.6, to: 0.85, late: 0.03 },
        { bones: /^(neck|nape)$/, turn: [-13, 0, 0], hold: 0.6, from: 0.04, to: 0.9 },
        { bones: /^head$/, turn: [28, 0, 0], hold: 0.6, from: 0.04, to: 0.9 },
        { bones: /^arm[LR]$/, turn: [-8, 0, 20], side: 'pair', hold: 0.55, from: 0.03, to: 0.85 },
        { bones: /^fore[LR]$/, turn: [-16, 0, 0], side: 'pair', hold: 0.5, from: 0.06, to: 0.9 },
        { bones: /^wing[LR]$/, turn: [0, -16, 24], side: 'pair', hold: 0.5 },
        { bones: /^wingtip[LR]$/, turn: [0, -10, 10], side: 'pair', late: 0.08, hold: 0.45 },
      ] },
      // the neck: it is drawn down between his shoulders, which come up about it, and he gags on it
      { at: /^neck$/, over: 1.2, does: [
        { bones: /^(neck|nape)$/, turn: [14, 0, 0], hold: 0.6 },
        { bones: /^head$/, turn: [-32, 0, 8], hold: 0.6, from: 0.04 },
        { bones: /^(chest|nape)$/, turn: [7, 0, 0], beats: 2.5, from: 0.35 },
        { bones: /^scap[LR]$/, turn: [0, 0, 19], side: 'pair', hold: 0.6 },
        { bones: /^wing[LR]$/, turn: [0, 14, -10], side: 'pair', hold: 0.5 },
      ] },
      // the coil: it draws together from there to its end, thickening as it does, and he goes up on it to see what is down there
      { at: /^coil$/, over: 1.15, does: [
        { bones: /^coil([1-9]|1\d)$/, turn: [0, 0, 0], size: [0.22, 0.22, 0.22], hold: 0.45, late: 0.025, to: 0.62 },
        { bones: /^(hips|spine)$/, turn: [-8, 0, 0], move: [0, 0.025, -0.01], hold: 0.65, to: 0.9 },
        { bones: /^chest$/, turn: [8, 0, 8], hold: 0.6, from: 0.03 },
        { bones: /^(neck|nape)$/, turn: [8, 0, 0], hold: 0.6, from: 0.04 },
        { bones: /^wing[LR]$/, turn: [0, -18, 28], side: 'pair', hold: 0.6, to: 0.85 },
        { bones: /^wingtip[LR]$/, turn: [0, -12, 12], side: 'pair', late: 0.06, hold: 0.45 },
        { bones: /^arm[LR]$/, turn: [-10, 0, 18], side: 'pair', hold: 0.5, from: 0.05 },
      ] },
      { at: /^head$/, over: 1.3, does: [{ bones: /^(neck|nape)$/, turn: [7, -12, -9], hold: 0.25 }, { bones: /^head$/, turn: [0, 10, 9], beats: 2.5, from: 0.2 }] }, // (his neck goes round on itself, and he shakes his head as a snake does with a bitten one)
      // the jaw: it is out of its hinge, and he gapes and works it until it is home again, as they do
      { at: /^jaw$/, over: 1.25, does: [{ bones: /^head$/, turn: [20, 0, 0], hold: 0.45, from: 0.15 }, { bones: /^jaw$/, turn: [20, 0, 0], beats: 3, from: 0.35 }, { bones: /^jaw$/, turn: [0, 9, 0], beats: 3, from: 0.3 }, { bones: /^(neck|nape)$/, turn: [-15, 0, 9], hold: 0.55 }, { bones: /^(spine|chest)$/, turn: [-8, 0, 0], hold: 0.55 }] },
      // an arm: that shoulder goes back with the arm drawn up under it, and the other claw goes out at what did it
      { at: /^arm$/, over: 1.3, does: [
        { bones: /^(spine|chest)$/, turn: [-9, 9, 10], hold: 0.65, to: 0.85 },
        { bones: /^arm[LR]$/, turn: [-10, 0, 14], side: 'far', hold: 0.5, from: 0.15 },
        { bones: /^fore[LR]$/, turn: [-10, 0, 0], side: 'far', hold: 0.5, from: 0.2 },
        { bones: /^arm[LR]$/, turn: [-14, 0, -6], hold: 0.4, to: 0.6 },
        { bones: /^(neck|nape)$/, turn: [-8, -8, 0], hold: 0.45, from: 0.06 },
        { bones: /^head$/, turn: [15, 10, 0], hold: 0.45, from: 0.08 },
        { bones: /^wing[LR]$/, turn: [0, -12, 20], side: 'pair', hold: 0.4 },
      ] },
      // a wing: it is folded away behind him, that shoulder dropped under it, and he goes round on it with his jaws open as the other beats
      { at: /^wing$/, over: 1.2, does: [
        { bones: /^wing[LR]$/, turn: [0, 26, -20], hold: 0.55 },
        { bones: /^wingtip[LR]$/, turn: [0, 30, 0], hold: 0.5, late: 0.04 },
        { bones: /^(spine|chest)$/, turn: [-6, 0, 0], hold: 0.55, to: 0.8, along: true },
        { bones: /^(spine|chest)$/, turn: [0, 6, 8], hold: 0.5 },
        { bones: /^(neck|nape)$/, turn: [-6, 12, 0], hold: 0.5, from: 0.05 },
      ] },
      { at: /^wing$/, over: 1.2, does: [{ bones: /^wing[LR]$/, turn: [0, -12, 22], side: 'far', beats: 2 }] },
      // the rattle, that is his voice: it is dumb. He throws himself down over it and mantles it with both wings, as a hawk does what it will not give up, his face up at you from under them
      { at: /^rattle$/, over: 1.6, does: [
        { bones: /^(hips|spine|chest)$/, turn: [14, 0, 0], hold: 0.55, late: 0.03, to: 0.9 },
        { bones: /^hips$/, turn: [0, 0, 0], move: [0, -0.06, 0], hold: 0.55, to: 0.9 },
        { bones: /^(neck|nape)$/, turn: [-9, 0, 0], hold: 0.55, from: 0.05 },
        { bones: /^head$/, turn: [-14, 0, 0], hold: 0.5, from: 0.08 },
        { bones: /^wing[LR]$/, turn: [0, 30, 16], side: 'pair', hold: 0.6, from: 0.04 },
        { bones: /^wingtip[LR]$/, turn: [0, 24, 0], side: 'pair', hold: 0.55, from: 0.1 },
        { bones: /^arm[LR]$/, turn: [-16, 0, 20], side: 'pair', hold: 0.55, from: 0.05 },
        { bones: /^fore[LR]$/, turn: [-18, 0, 0], side: 'pair', hold: 0.5, from: 0.1 },
        { bones: /^tail[1-3]$/, turn: [-8, 14, 0], hold: 0.55, late: 0.04 },
      ] },
      { at: /^tail$/, not: /^rattle$/, over: 1.3, does: [
        { bones: /^coil([3-9]|1[0-5])$/, turn: [0, 5, 0], beats: 1.5, late: 0.03, side: 'own' }, // (the coil is drawn in from it, bend by bend, and he turns to see)
        { bones: /^(hips|spine|chest)$/, turn: [-4, 11, 0], hold: 0.6 },
        { bones: /^(neck|nape)$/, turn: [4, 12, 0], hold: 0.5, from: 0.06 },
        { bones: /^wing[LR]$/, turn: [0, -14, 22], side: 'pair', hold: 0.45 },
      ] },
    ],
  },
  habits: [ // The rattle; the tongue; the head weaving level over a neck that bends under it; the wings half opened.
    { every: [2.5, 5], over: 1.5, does: [{ bones: /^tail[12]$/, turn: [11, 0, 0], hold: 0.5 }, { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 9 }] },
    { every: [1.6, 4], over: 0.6, does: [{ bones: /^jaw$/, turn: [7, 0, 0], hold: 0.4 }, { bones: /^tongue[12]$/, turn: [-14, 0, 0], beats: 2, late: 0.08 }] },
    { every: [3.5, 7], over: 2.6, does: [{ bones: /^(neck|nape)$/, turn: [0, 6, 9], beats: 1 }, { bones: /^head$/, turn: [0, -8, -17], beats: 1 }] },
    { every: [6, 12], over: 1.7, does: [{ bones: /^wing[LR]$/, turn: [0, -11, 17], side: 'pair' }, { bones: /^wingtip[LR]$/, turn: [0, -7, 9], side: 'pair', late: 0.08 }] },
  ],
};
