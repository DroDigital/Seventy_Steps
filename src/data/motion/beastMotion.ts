/**
 * How the great adversaries that go on four feet, on eight, on twenty or on none carry themselves (docs/BOSS_MOTION.md): the beasts, the
 * crawlers, those on tentacles for legs, and the serpent. Data only, by the name of their model; their names of bones are their own.
 */

import type { Motion } from './motionTypes';
import { BEAST, cries, EAR_SOFT, GIANT, HEAD_SOFT, MASS, TAIL_SOFT } from './motionKinds';
import { arms, beast, legs, many } from './motionRigs';

const odd = (k: number): 1 | -1 => (k % 2 ? 1 : -1);
const run = (n: number, from = 0): number[] => Array.from({ length: n }, (_, k) => from + k);

export const BEAST_MOTION: Readonly<Record<string, Motion>> = {
  // A dog's bones in a dog's gaits, and no breath in them: the head low and turning to the scent, the wings raised and now and then rustling.
  the_hound: {
    ...BEAST,
    carriage: { hips: 6, chest: 5, list: 4, sway: 0.014, bob: 0.016, arms: 0, elbow: 0, arch: 13 },
    breath: null,
    gaze: { chest: 0.1, yaw: 68, up: 36, down: 40, hz: 2, keep: 0.75 }, // (its head dips and casts about as it stands: that is its own)
    waves: [{ bones: /^wing[LR][1-5]$/, deg: 1.9, every: 3.6, late: 0.13 }],
    soft: [
      HEAD_SOFT, TAIL_SOFT,
      { bones: /^wing[LR][2-5]$/, hz: 2.4, damp: 0.32, share: 0.32, most: 13 },
      { bones: /^jaw$/, hz: 3.6, damp: 0.4, share: 0.3, most: 8 },
    ],
    hurt: { // its spine bends away from it, the wing on that side snaps open, its tail goes under it, and it has skipped off its feet and is on them again; a wing that is struck is folded in
      guard: 0, give: 1.1, back: 1.35, damp: 0.85, looks: 0.7, slow: 0.75, knock: { far: 0.07, hz: 2, damp: 0.8 },
      own: [
        cries(20, 0.7),
        { not: /^wing$/, over: 0.95, does: [{ bones: /^wing[LR]1$/, turn: [0, 8, 24], hold: 0.15 }, { bones: /^wing[LR][2-5]$/, turn: [0, 6, 9], hold: 0.15, late: 0.06 }] },
        { at: /^wing$/, over: 1.2, does: [{ bones: /^wing[LR]1$/, turn: [0, 14, -24], hold: 0.35 }, { bones: /^wing[LR][2-5]$/, turn: [0, 5, -7], hold: 0.35, late: 0.04 }] },
        { at: /^head$/, over: 1, does: [{ bones: /^(neck|head)$/, turn: [0, 4, 9], beats: 3, from: 0.2 }] },
        { not: /^tail$/, over: 1, does: [{ bones: /^tail[1-3]$/, turn: [-15, 0, 0], late: 0.05 }] },
      ],
    },
  },
  // No bigger than a good-sized rat, and never at rest; the bearded face is carried up and looks where it goes.
  brown_jenkin: {
    ...BEAST,
    carriage: { hips: 8, chest: 6, list: 4, sway: 0.02, bob: 0.02, arms: 0, elbow: 0, arch: 12 },
    breath: { every: 2.2, chest: 1.8, shoulders: 1, belly: 1.4, winded: 1.2 },
    gaze: { chest: 0.12, yaw: 66, up: 50, down: 20, hz: 2.2 },
    soft: [HEAD_SOFT, TAIL_SOFT, EAR_SOFT],
    hurt: { // no blow takes a part of him: it takes him. He is thrown his own length, over on his side with his legs going, and is on them again squealing
      guard: 0, looks: 0, knock: { far: 1.15, hz: 0.72, damp: 0.9, tilt: 58, drop: -0.7 },
      own: [
        cries(22, 0.9),
        { over: 0.9, does: [{ bones: /^tail[1-4]$/, turn: [0, 14, 8], beats: 2, late: 0.07 }, { bones: /^(spine|chest)$/, turn: [0, 10, 0], beats: 1.5 }] },
      ],
    },
  },
  // Five heads for each forepaw, and a tread the ground shakes under: the weight is brought over each foot before the next comes up.
  colossus_pyramids: {
    ...BEAST,
    rig: { hips: 'pelvis', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head', legs: [...legs('palm*', 'arm*', 'paw*'), ...legs('foot*', 'thigh*', 'foot*')] },
    steps: { turn: { hips: 0.28, chest: 0.1, feet: 0.5 }, stride: [0.75, 1.3] },
    carriage: { hips: 6, chest: 6, list: 4, sway: 0.016, bob: 0.013, arms: 0, elbow: 0, arch: 7 },
    breath: { every: 3.2, chest: 2, shoulders: 0, belly: 1.4, winded: 1 },
    shift: { every: [3, 7], over: 1.6, far: 0.018, list: 2.2, turn: 1.8 },
    gaze: { chest: 0.12, yaw: 42, up: 14, down: 18, hz: 1.3 }, // (seen from under it: bowed further it shows a crown and hides the maw)
    waves: [
      { bones: /^tail[1-3]$/, deg: 3.4, every: 3.6, late: 0.17, deeper: 1.15 },
      { bones: /^paw[LR]_(h\d|t\d[ab])$/, deg: 2.4, every: 2.2, late: 0.18 },
      { bones: /^lip[LR]\d(tip)?$/, deg: 3.5, every: 2.4, late: 0.2 },
    ],
    soft: [
      { bones: /^head$/, hz: 2.2, damp: 0.55, share: 0.2, most: 7 },
      { bones: /^tail[1-3]$/, hz: 1.8, damp: 0.32, share: 0.32, most: 14 },
      { bones: /^lip[LR]\d(tip)?$/, hz: 4, damp: 0.34, share: 0.45, most: 18 },
    ],
    hurt: { // too much of it to be moved: the heads of that forepaw start back from the blade and snap at it, its lips draw off its teeth and the tail goes over
      guard: 0, give: 1.4, pain: 1.25, looks: 0.6, dwells: 0.6,
      own: [
        { at: /^(paw|arm)[LR]$/, over: 1.1, does: [{ bones: /^paw[LR]_h\d$/, turn: [-15, 0, 0], beats: 2 }, { bones: /^paw[LR]_j\d$/, turn: [12, 0, 0], beats: 2, from: 0.1 }] },
        { over: 1.1, does: [{ bones: /^lip[LR]\d$/, turn: [-14, 0, 0], side: 'pair' }, { bones: /^tail[0-2]$/, turn: [0, 13, 0], beats: 1, late: 0.1 }, { bones: /^jaw$/, turn: [11, 0, 0], to: 0.8 }] },
      ],
    },
  },
  // Out of the robe it goes on its hands and drags the rest: the back heaves over each arm it sets its weight on, and is never still.
  high_priest_eldritch: {
    ...BEAST,
    rig: { hips: 'haunch', trunk: ['spine1', 'spine2', 'spine3', 'chest'], neck: ['neck'], head: 'head', legs: legs('foot*', 'arm*', 'paw*') },
    steps: { turn: { hips: 0.5, chest: 0.15, feet: 0.5 }, stride: [0.72, 1.3], lift: 0.08 },
    carriage: { hips: 5, chest: 6, list: 4, sway: 0.016, bob: 0.012, arms: 0, elbow: 0 },
    breath: { every: 3.4, chest: 1.6, shoulders: 0, belly: 1.4, winded: 1.2 },
    gaze: { chest: 0.12, yaw: 48, up: 30, down: 26, hz: 1.2 },
    waves: [{ bones: /^spine[1-3]$/, deg: 1.4, every: 4.6, late: 0.2 }],
    swells: [{ bones: /^(haunch|belly|flank[LR]|hump|throat)$/, much: 0.045, every: 3.4, late: 0.14 }],
    hurt: { // a hide with too much in it: the blow goes round it in a wave; the paw that was struck is held up off the floor, and the silk mask is knocked from its place and settles again
      guard: 0, give: 1.2, pain: 1.15, looks: 0.5, slow: 1.1,
      dent: { bones: /^(haunch|spine[1-3]|hump|belly|flank[LR]|throat)$/, push: 0.02, girth: 0.08, reach: 0.22, speed: 1.6, hz: 2.1, damp: 0.22, over: true },
      own: [
        { at: /^head$/, over: 1.6, does: [{ bones: /^mask$/, turn: [3, -9, 9], hold: 0.45 }] },
        { over: 1.1, does: [{ bones: /^stir[123]$/, turn: [7, 9, 0], beats: 3 }] },
      ],
    },
  },
  // A toad the size of a room, wet, furred and more than half asleep: a breath fills it slowly, and the look comes round slower.
  tsathoggua: {
    ...BEAST,
    rig: { ...beast('hand*'), neck: [] },
    steps: { turn: { hips: 0.25, chest: 0.1, feet: 0.45 }, stride: [0.75, 1.25], lift: 0.06, quick: 1.2 },
    carriage: { hips: 4, chest: 4, list: 3.5, sway: 0.016, bob: 0.01, arms: 0, elbow: 0 },
    breath: { every: 5, chest: 1.5, shoulders: 0, belly: 1.6, winded: 0.8 },
    shift: { every: [5, 10], over: 2.2, far: 0.02, list: 2.4, turn: 1.6 },
    gaze: { chest: 0.2, yaw: 40, up: 24, down: 22, hz: 0.6 },
    lean: { start: 0.24, pace: 2, most: 6 },
    waves: [{ bones: /^ear[LR]$/, deg: 4, every: 3.4, late: 0 }],
    swells: [{ bones: /^(belly|throat|cheek[LR])$/, much: 0.07, every: 5, late: 0.2 }],
    soft: [
      { bones: /^head$/, hz: 1.7, damp: 0.5, share: 0.25, most: 8 },
      { bones: /^(belly|throat|cheek[LR])$/, hz: 2.4, damp: 0.28, share: 0.3, most: 8 },
      { bones: /^ear[LR]$/, hz: 3.2, damp: 0.3, share: 0.5, most: 20 },
    ],
    hurt: { // more than half asleep: the fat of him shakes, an ear flicks as at a fly, and only some while after that does the head come round to see
      guard: 0, give: 1.4, pain: 0.9, looks: 0.85, dwells: 0.9, slow: 1.4, knock: { far: 0.026, hz: 1.3, damp: 0.6 },
      dent: { bones: /^(hips|spine|chest|belly|throat|cheek[LR])$/, push: 0.034, girth: 0.13, reach: 0.28, speed: 1.2, hz: 2.1, damp: 0.15, over: true },
      own: [
        { over: 0.55, does: [{ bones: /^ear[LR]$/, turn: [0, 0, 24], beats: 2.5 }] },
        { at: /^head$/, over: 1, does: [{ bones: /^jaw$/, turn: [9, 0, 0] }, { bones: /^ear[LR]$/, turn: [0, 0, -20], side: 'pair' }] },
      ],
    },
  },
  // The water lizard: on its belly at first, then high on its forelegs, the weight going from side to side and the long tail after it.
  bokrug: {
    ...BEAST,
    rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck', 'nape'], head: 'head', legs: [...legs('hand*', 'arm*', 'paw*'), ...legs('foot*', 'thigh*', 'foot*')] },
    carriage: { hips: 8, chest: 6, list: 4, sway: 0.018, bob: 0.012, arms: 0, elbow: 0, arch: 6 },
    breath: { every: 3.4, chest: 1.6, shoulders: 0, belly: 1.4, winded: 1.2 },
    shift: { every: [3, 7], over: 1.6, far: 0.02, list: 2.2, turn: 2 },
    gaze: { chest: 0.1, yaw: 60, up: 34, down: 34, hz: 1.3 },
    waves: [
      { bones: /^tail[1-5]$/, deg: 2.6, every: 4.4, late: 0.13, deeper: 1.12, axes: [1, 0.1] },
      { bones: /^fin\d+$/, deg: 2.4, every: 3, late: 0 },
    ],
    swells: [{ bones: /^(chest|neck)$/, much: 0.03, every: 3.4, late: 0.18 }],
    soft: [HEAD_SOFT, TAIL_SOFT],
    hurt: { // a lizard's answer: its head is at the place with the jaws open, and the tail comes round the other way after whatever did it; the sail of it shivers
      guard: 0, looks: 0.9,
      own: [
        { over: 1, does: [{ bones: /^jaw$/, turn: [15, 0, 0], from: 0.1, hold: 0.35 }] },
        { not: /^tail$/, over: 1.2, does: [{ bones: /^tail[1-5]$/, turn: [0, -11, 0], hold: 0.1, late: 0.07 }] },
        { at: /^head$/, over: 1, does: [{ bones: /^(neck|nape|head)$/, turn: [0, 6, 6], beats: 2, from: 0.15 }] },
        { over: 0.9, does: [{ bones: /^fin\d+$/, turn: [9, 0, 0], beats: 3 }] },
      ],
    },
  },
  // Its forefeet bury their weight before the hind legs follow; the crown of feelers is never still.
  nug: {
    ...BEAST,
    rig: { ...beast('hand*'), neck: [], limbs: /^((bel|rump)[LR]\d|feel\d\d|eye[LR]\d)$/ },
    carriage: { hips: 6, chest: 5, list: 4.5, sway: 0.018, bob: 0.014, arms: 0, elbow: 0, arch: 6 },
    breath: { every: 2.9, chest: 1.8, shoulders: 0, belly: 1.6, winded: 1.2 },
    gaze: { chest: 0.14, yaw: 46, up: 30, down: 26, hz: 1.1 },
    waves: [
      { bones: /^feel\d[0-2]$/, deg: 4.5, every: 2.6, late: 0.17, deeper: 1.15, still: 0.3 },
      { bones: /^eye[LR][01]$/, deg: 4, every: 3.4, late: 0.2 },
      { bones: /^(bel|rump)[LR][01]$/, deg: 2.5, every: 3.2, late: 0.2 },
    ],
    swells: [{ bones: /^(throat|fold[LR]|knot\d|lip[LR])$/, much: 0.06, every: 2.9, late: 0.1 }],
    hurt: { // all its feelers are in at once, as a snail's horns go, and come out again one after another; the beak shuts twice on nothing
      guard: 0, give: 1.15, pain: 1.1, looks: 0.5,
      dent: { bones: /^(fold[LR]|throat|knot\d|lip[LR]|spine|hips)$/, push: 0.014, girth: 0.07, reach: 0.25, speed: 1.6, hz: 2.3, damp: 0.24, over: true },
      shy: [{ bones: /^(feel\d[0-5]|eye[LR][0-3])$/, deg: 15, reach: 0.95 }, { bones: /^(bel|rump)[LR]\d$/, deg: 11, reach: 0.4 }],
      own: [{ over: 0.9, does: [{ bones: /^beak[01]$/, turn: [9, 0, 0], beats: 2 }] }],
    },
  },
  // It stands and goes on four tentacles, the pod slung among them: what is over them rides, sways and comes after.
  yeb: {
    ...BEAST,
    rig: { hips: 'pod', trunk: ['core'], head: 'crown', legs: [...legs('fore*', 'supF*0', 'supF*6', 'supF*3'), ...legs('foot*', 'supB*0', 'supB*6', 'supB*3')], limbs: /^(lash[LR]\d|trunk\d|whip\d\d)$/ },
    steps: { turn: { hips: 0.2, chest: 0.05, feet: 0.4 }, stride: [0.75, 1.3] },
    carriage: { hips: 4, chest: 4, list: 4, sway: 0.02, bob: 0.014, arms: 0, elbow: 0 },
    breath: null,
    shift: { every: [3, 6], over: 1.6, far: 0.022, list: 2.6, turn: 2 },
    gaze: null,
    waves: [
      { bones: /^(core|crown)$/, deg: 2.2, every: 4.4, late: 0.2 },
      { bones: /^lash[LR]\d$/, deg: 4, every: 3, late: 0.13, deeper: 1.1 },
      { bones: /^(trunk[01]|whip\d0)$/, deg: 4, every: 3.4, late: 0.18 },
      { bones: /^(crest|crestTip|plate|hook)[LR]$/, deg: 2.4, every: 3.8, late: 0.2 },
    ],
    swells: [{ bones: /^(pod|core|crown|cleft|bulb)$/, much: 0.045, every: 3.8, late: 0.17 }],
    soft: [
      { bones: /^(core|crown)$/, hz: 1.6, damp: 0.34, share: 0.25, most: 8 },
      { bones: /^lash[LR]\d$/, hz: 2, damp: 0.3, share: 0.3, most: 12 },
      { bones: /^(crest|crestTip|plate|hook)[LR]$/, hz: 2.8, damp: 0.34, share: 0.35, most: 12 },
    ],
    hurt: { // a pod, and it shuts: the plates come together over the core and the lashes roll in, and it sinks among its four tentacles until it dares to open
      guard: 0, give: 1.1, knock: { far: 0.035, hz: 1.3, damp: 0.7, drop: 0.012 },
      dent: { bones: /^(pod|core|crown|cleft|bulb)$/, push: 0.018, girth: 0.07, reach: 0.25, speed: 1.6, hz: 1.9, damp: 0.24, over: true },
      shy: [{ bones: /^lash[LR]\d$/, deg: 12, reach: 0.6 }, { bones: /^(trunk\d|whip\d\d)$/, deg: 12, reach: 0.5 }],
      own: [{ over: 1.2, does: [{ bones: /^(plate|hook)[LR]$/, turn: [0, -11, -7], side: 'pair', hold: 0.4 }, { bones: /^crest(Tip)?[LR]$/, turn: [0, 0, 13], side: 'pair', hold: 0.4 }] }],
    },
  },
  // Six limbs, each of many joints, about a globe with a snout that smells its way to you.
  rhan_tegoth: {
    ...BEAST,
    rig: { hips: 'root', trunk: ['breast'], head: 'head', legs: [...legs('clawf*', 'f*0', 'pawf*', 'f*2'), ...legs('clawh*', 'h*0', 'pawh*', 'h*2')], limbs: /^(m[LR]\d|pawm[LR]|prob\d)$/ },
    steps: { turn: { hips: 0.25, chest: 0.05, feet: 0.45 }, stride: [0.72, 1.32] },
    carriage: { hips: 5, chest: 4, list: 4, sway: 0.016, bob: 0.014, arms: 0, elbow: 0 },
    breath: { every: 3.2, chest: 1.2, shoulders: 0, belly: 0.6, winded: 1.2 },
    gaze: { chest: 0.15, yaw: 44, up: 30, down: 34, hz: 1.2 },
    waves: [
      { bones: /^prob[0-4]$/, deg: 5, every: 2.8, late: 0.16, deeper: 1.12, still: 0.3 },
      { bones: /^lock\d[ab]$/, deg: 4, every: 3, late: 0.2 },
      { bones: /^m[LR][1-4]$/, deg: 2, every: 3.6, late: 0.18 },
    ],
    swells: [{ bones: /^(low|breast|fur[BHTM]|gill\d[LR])$/, much: 0.035, every: 3.2, late: 0.15 }],
    soft: [
      { bones: /^head$/, hz: 2, damp: 0.5, share: 0.22, most: 8 },
      { bones: /^prob[1-4]$/, hz: 2.4, damp: 0.32, share: 0.35, most: 14 },
    ],
    hurt: { // the limb that was struck folds up with its claw shut and the globe of it settles on the others; its snout is drawn in and its gills stand open
      guard: 0, give: 1.4, pain: 1.35, looks: 0.6, draws: 1.2,
      dent: { bones: /^(low|breast|fur[BHTM])$/, push: 0.022, girth: 0.08, reach: 0.25, speed: 1.6, hz: 2.2, damp: 0.24, over: true },
      shy: [{ bones: /^prob\d$/, deg: 15, reach: 0.7 }, { bones: /^lock\d[ab]$/, deg: 10, reach: 0.3 }],
      own: [
        { over: 1, does: [{ bones: /^gill\d[LR]$/, turn: [0, 22, 0], side: 'pair', beats: 1.5 }] },
        { at: /^(proboscis|head)$/, over: 1.1, does: [{ bones: /^head$/, turn: [-10, -9, 5], hold: 0.2 }, { bones: /^prob[0-2]$/, turn: [15, 0, 0], hold: 0.35, late: 0.04 }] },
      ],
    },
  },
  // Bigger than a barn, on two dozen legs that are never all at once: the bulk rides over them, and the trunks go their own ways.
  dunwich_horror: {
    ...MASS,
    rig: { hips: 'hips', trunk: ['belly', 'waist', 'chest'], head: 'face', legs: many('sole#', 'thigh#', 'sole#', run(20), odd), limbs: /^((trunk|maw)[LR]\d(_\d)?|rope\d_\d)$/ },
    steps: { turn: { hips: 0.12, chest: 0.04, feet: 0.4 }, stride: [0.75, 1.3] },
    lean: { start: 0.22, pace: 2, most: 6 },
    gaze: { chest: 0.1, yaw: 16, up: 8, down: 20, hz: 1 },
    waves: [{ bones: /^(belly|waist|chest)$/, deg: 1.1, every: 4.4, late: 0.2 }],
    swells: [{ bones: /^(hips|belly|waist|chest|crown)$/, much: 0.03, every: 3.6, late: 0.18 }],
    soft: [{ bones: /^trunk[LR]\d_[2-7]$/, hz: 2, damp: 0.34, share: 0.25, most: 9 }],
    hurt: { // nothing so small moves the barn of it: the trunks and the ropes near the place are snatched from it, the leg that was struck comes up, and the half of a face on top writhes
      guard: 0, give: 1.5, pain: 1.1, draws: 1.2,
      dent: { bones: /^(belly|hips|waist|chest|crown)$/, push: 0.015, girth: 0.06, reach: 0.2, speed: 0.9, hz: 1.7, damp: 0.18 },
      shy: [{ bones: /^(trunk|maw)[LR]\d/, deg: 8, reach: 0.4 }, { bones: /^rope\d_\d$/, deg: 15, reach: 0.4 }],
      own: [{ over: 1.1, does: [{ bones: /^jaw$/, turn: [14, 0, 0], hold: 0.4 }, { bones: /^brow$/, turn: [8, 0, 0], hold: 0.4 }, { bones: /^face$/, turn: [0, 6, 5], beats: 1 }] }],
    },
  },
  // A black boiling mass, a forest breathing, over eight goat's legs that bear a great weight.
  shub_niggurath: {
    ...MASS,
    rig: { hips: 'low', trunk: ['mid', 'top'], legs: many('hoof#', 'leg_#a', 'hoof_#', run(8, 1), odd, 'leg_#c'), limbs: /^(rope\d_\d+|hang\d+[abc])$/ },
    steps: { turn: { hips: 0.12, chest: 0.05, feet: 0.4 }, stride: [0.75, 1.3] },
    carriage: { hips: 2.5, chest: 2.5, list: 2.5, sway: 0.012, bob: 0.01, arms: 0, elbow: 0 },
    lean: { start: 0.2, pace: 2, most: 6 },
    waves: [
      { bones: /^(low|mid|top)$/, deg: 0.9, every: 3.6, late: 0.18 },
      { bones: /^rope\d_\d+$/, deg: 1.8, every: 2.4, late: 0.08, deeper: 1.05, still: 0.3 },
      { bones: /^bank\d[a-d]$/, deg: 2.2, every: 2.8, late: 0.18 },
    ],
    swells: [{ bones: /^(low|mid|top|belly|womb|lobe\d+)$/, much: 0.04, every: 2.8, late: 0.13 }],
    soft: [
      { bones: /^rope\d_([1-9]|1[01])$/, hz: 2.4, damp: 0.32, share: 0.28, most: 9 },
      { bones: /^horn[LR][2-4]$/, hz: 4, damp: 0.4, share: 0.2, most: 5 },
    ],
    hurt: { // a cloud has nothing to hurt: it boils up from where it was struck. But a hoof that is struck stamps, and every mouth in it cries out at once
      guard: 0, pain: 0.8, give: 1.2,
      dent: { bones: /^(low|mid|top|belly|womb|lobe\d+|bank\d[a-d])$/, push: 0.018, girth: 0.07, reach: 0.24, speed: 0.9, hz: 1.4, damp: 0.24 },
      shy: [{ bones: /^rope\d_\d+$/, deg: 5, reach: 0.35 }, { bones: /^hang\d+[abc]$/, deg: 10, reach: 0.25 }],
      own: [{ over: 1.2, does: [{ bones: /^jaw\d$/, turn: [12, 0, 0], side: 'own', hold: 0.4 }, { bones: /^lip\d$/, turn: [-6, 0, 0], side: 'own', hold: 0.4 }] }],
    },
  },
  // A hole for a head, a slow wind in it; it goes on four of its ten hands and the others reach.
  nyarlathotep_eldritch: {
    ...BEAST,
    rig: { hips: 'hips', trunk: ['spine', 'chest'], head: 'hood', legs: many('palm#', 'up_#', 'hand_#', [4, 5, 8, 9], odd, 'fore_#'), limbs: /^(up|fore|hand)_[012367]$/ },
    steps: { turn: { hips: 0.25, chest: 0.08, feet: 0.45 }, stride: [0.72, 1.32], lift: 0.09 },
    carriage: { hips: 5, chest: 5, list: 3.5, sway: 0.016, bob: 0.013, arms: 0, elbow: 0 },
    breath: { every: 4.2, chest: 1.4, shoulders: 0, belly: 0.8, winded: 0.8 },
    gaze: { chest: 0.14, yaw: 46, up: 20, down: 44, hz: 0.85 },
    waves: [{ bones: /^(up|fore|hand)_[012367]$/, deg: 2.4, every: 3.8, late: 0.17, still: 0.1 }],
    soft: [
      { bones: /^hood$/, hz: 1.8, damp: 0.5, share: 0.22, most: 7 },
      { bones: /^hand_[012367]$/, hz: 2.8, damp: 0.38, share: 0.38, most: 16 },
      { bones: /^(th|in|mi|ri|pi|xx)[12]_[012367]$/, hz: 3.8, damp: 0.34, share: 0.45, most: 18 },
    ],
    hurt: { // its hands know of it before the rest of it does: the one that was struck is snatched in, the others go to the place, and the hole where a face should be comes round to look
      guard: 0, looks: 0.8, dwells: 0.6,
      shy: [{ bones: /^(up|fore)_[012367]$/, deg: 16, after: 'place', reach: 0.6 }],
      own: [{ over: 1.1, does: [{ bones: /^hood$/, turn: [0, 0, 7], beats: 1.5 }, { bones: /^hand_[012367]$/, turn: [-12, 0, 0], beats: 1, side: 'own' }] }],
    },
  },
  // A woman's shape over eight tentacles for legs: they plant where they are set, and what they carry sways over them.
  mother_hydra: {
    ...GIANT,
    rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head', arms: arms('clav*', 'arm*', 'fore*', 'hand*'), legs: many('plant#', 'st#_1', 'tl#_1', run(8), odd, 'st#_3'), limbs: /^mw\d_\d$/ },
    steps: { turn: { hips: 0.4, chest: 0.12, feet: 0.45 }, stride: [0.75, 1.3] },
    carriage: { hips: 7, chest: 7, list: 4.5, sway: 0.018, bob: 0.012, arms: 14, elbow: 12 },
    breath: { every: 4, chest: 2.1, shoulders: 2, belly: 0.9, winded: 1 },
    shift: { every: [3, 6], over: 1.8, far: 0.022, list: 3, turn: 2.6 },
    waves: [{ bones: /^tl\d_[2-4]$/, deg: 4, every: 2.8, late: 0.18 }],
    swells: [{ bones: /^under$/, much: 0.05, every: 4, late: 0 }],
    soft: [
      { bones: /^head$/, hz: 2.2, damp: 0.52, share: 0.24, most: 8 },
      { bones: /^hand[LR]$/, hz: 3, damp: 0.42, share: 0.38, most: 15 },
      { bones: /^([fc][123]|th)[LR]$/, hz: 3.8, damp: 0.36, share: 0.42, most: 16 },
    ],
    hurt: { // the tendril that was cut is snatched off the ground and those beside it shrink; her crest goes up, her arms come out, and the mouths at her back turn on you
      looks: 0.6, slow: 1.05, give: 1.2,
      shy: [{ bones: /^tl\d_[234]$/, deg: 12, reach: 0.16 }, { bones: /^mw\d_[1-8]$/, deg: 7, after: 'foe', reach: 1.1 }],
      own: [
        cries(14, 0.9),
        { over: 1.1, does: [{ bones: /^crest$/, turn: [-15, 0, 0] }, { bones: /^gill[LR]$/, turn: [0, 16, 0], side: 'pair', beats: 1.5 }] },
        { at: /^leg$/, over: 1.3, does: [{ bones: /^arm[LR]$/, turn: [-6, 0, 18], side: 'pair', hold: 0.2 }] },
      ],
    },
  },
  // "They dance slowly, awkwardly, and absurdly": the weight over one foot, the trunk a beat late, the arms last of all.
  other_gods: {
    ...GIANT,
    rig: { hips: 'hips', trunk: ['t1', 't2', 't3', 't4'], head: 't5', legs: legs('sole*', 'thigh*', 'foot*'), limbs: /^(arm(R|L|RR|LL)_\d|(paw|pad)(R|L|RR|LL))$/ },
    steps: { turn: { hips: 0.45, chest: 0.12, feet: 0.5 }, stride: [0.75, 1.3], lift: 0.09, quick: 1.15 },
    carriage: { hips: 6, chest: 5, list: 4, sway: 0.014, bob: 0.012, arms: 0, elbow: 0 },
    breath: null,
    shift: null,
    gaze: null,
    late: null,
    swells: [{ bones: /^(belly|rump|flank[LR]|back)$/, much: 0.045, every: 3.6, late: 0.14 }],
    soft: [
      { bones: /^t5$/, hz: 1.8, damp: 0.4, share: 0.25, most: 8 },
      { bones: /^arm(R|L|RR|LL)_[2-7]$/, hz: 2, damp: 0.34, share: 0.25, most: 9 },
      { bones: /^(snout|tip|feel\d+_\d)$/, hz: 3, damp: 0.34, share: 0.4, most: 14 },
    ],
    hurt: { // they dance awkwardly and absurdly, and a blow puts them out of step: the trunk swings the wrong way, the four arms go after it, and the foot is late
      guard: 0, give: 1.4, back: 0.85, damp: 0.7, pain: 1.1, looks: 0, clip: 0.7, knock: { far: 0.045, hz: 0.9, damp: 0.35, tilt: 5 },
      dent: { bones: /^(belly|rump|flank[LR]|back)$/, push: 0.012, girth: 0.06, reach: 0.25, speed: 1.4, hz: 1.9, damp: 0.2, over: true },
      own: [
        { not: /^(head|leg)$/, over: 1.6, does: [{ bones: /^t[345]$/, turn: [0, 8, 6], beats: 1, late: 0.06 }, { bones: /^arm(R|L|RR|LL)_[0-3]$/, turn: [0, 0, 8], side: 'pair', beats: 1, late: 0.05 }] },
        { at: /^head$/, over: 1.6, does: [{ bones: /^t[45]$/, turn: [-9, 0, -7], beats: 1.5, late: 0.05 }, { bones: /^arm(R|L|RR|LL)_[0-3]$/, turn: [-10, 0, 0], late: 0.05 }] },
        { at: /^leg$/, over: 1.6, does: [{ bones: /^t[1-3]$/, turn: [5, 0, -7], late: 0.05 }, { bones: /^arm(R|L|RR|LL)_[0-3]$/, turn: [0, 0, 13], side: 'pair', late: 0.05 }] },
        { over: 1.4, does: [{ bones: /^feel\d+_\d$/, turn: [-9, 0, 0], side: 'own' }] },
      ],
    },
  },
  // Reared on its forelegs, a slow breath drawn through the gills; it does not walk, it heaves itself up the sand.
  martins_beach_horror: {
    ...BEAST,
    rig: { hips: 'root', trunk: ['spine1'], head: 'head', legs: legs('foot*', 'foreleg*', 'foot*') },
    steps: { turn: { hips: 0.3, chest: 0.1, feet: 0.45 }, stride: [0.75, 1.25], lift: 0.06 },
    carriage: { hips: 3, chest: 4, list: 3, sway: 0.012, bob: 0.01, arms: 0, elbow: 0 },
    breath: { every: 3.8, chest: 1.6, shoulders: 0, belly: 0.8, winded: 1 },
    shift: { every: [3, 7], over: 2, far: 0.016, list: 2, turn: 1.6 },
    gaze: { chest: 0.12, yaw: 48, up: 22, down: 42, hz: 1, plumb: /^rope/ },
    waves: [
      { bones: /^spine[2-6]$/, deg: 2.6, every: 4.2, late: 0.15, deeper: 1.1, axes: [1, 0.15] },
      { bones: /^rope[2-6]$/, deg: 4, every: 3, late: 0.15 },
    ],
    swells: [{ bones: /^gill[LR]$/, much: 0.14, every: 3.8, late: 0 }],
    soft: [
      { bones: /^head$/, hz: 1.8, damp: 0.48, share: 0.25, most: 8 },
      { bones: /^jaw$/, hz: 2.6, damp: 0.42, share: 0.3, most: 7 },
      { bones: /^spine[3-6]$/, hz: 1.5, damp: 0.36, share: 0.25, most: 9 },
      { bones: /^rope[2-6]$/, hz: 2.2, damp: 0.3, share: 0.4, most: 15 },
    ],
    hurt: { // the head goes up and the gills stand open; it rocks on its two forelegs, a bend runs away down the length of it, and the rope swings about its jaw
      guard: 0, looks: 0.5,
      own: [
        { over: 1.2, does: [{ bones: /^jaw$/, turn: [14, 0, 0] }, { bones: /^gill[LR]$/, turn: [0, 18, 0], side: 'pair', beats: 1.5 }] },
        { not: /^head$/, over: 1.2, does: [{ bones: /^head$/, turn: [-9, 0, 4], hold: 0.2 }] },
        { over: 1.4, does: [{ bones: /^spine[2-5]$/, turn: [0, 6, 0], beats: 1, late: 0.08 }] },
      ],
    },
  },
  // The father of serpents: a man's trunk reared out of a coil, the head held level while the rest sways; the coil goes the way he goes, and its end comes last.
  yig: {
    ...GIANT,
    rig: { hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck', 'nape'], head: 'head', arms: arms('scap*', 'arm*', 'fore*', 'hand*', [0.6, 0.6]), base: 'coil1' },
    steps: { turn: { hips: 0.12, chest: 0.05, feet: 0.72 }, stride: [0.8, 1.35] },
    carriage: { hips: 6, chest: 6, list: 3, sway: 0.014, bob: 0.006, arms: 9, elbow: 7 },
    breath: { every: 4.4, chest: 1.9, shoulders: 1.5, belly: 0.8, winded: 0.9 },
    shift: null,
    gaze: { chest: 0.16, yaw: 60, up: 34, down: 42, hz: 1.7 },
    lean: { start: 0.42, pace: 5, most: 11 },
    waves: [
      { bones: /^(hips|spine|chest)$/, deg: 1.6, every: 4.8, late: 0.18 },
      { bones: /^coil([2-9]|1\d)$/, deg: 1.3, every: 5, late: 0.09, axes: [1, 0] },
      { bones: /^wing(tip)?[LR]$/, deg: 4, every: 4.4, late: 0.2 },
    ],
    soft: [
      { bones: /^head$/, hz: 2.4, damp: 0.55, share: 0.2, most: 7 },
      { bones: /^hand[LR]$/, hz: 3.2, damp: 0.42, share: 0.38, most: 16 },
      { bones: /^wing(tip)?[LR]$/, hz: 2, damp: 0.34, share: 0.35, most: 14 },
      { bones: /^tongue\d$/, hz: 5, damp: 0.3, share: 0.5, most: 22 },
    ],
    hurt: { // struck, he draws back and rears as a snake does before it strikes, his chin tucked and his wings half out, and the rattle goes
      give: 1.5, pain: 1.35, looks: 0.4, slow: 0.95,
      own: [
        cries(17, 1),
        { not: /^(head|wing|tail)$/, over: 1.3, does: [{ bones: /^(spine|chest)$/, turn: [-9, 0, 0], hold: 0.35 }, { bones: /^(neck|nape)$/, turn: [-14, 0, 0], hold: 0.35, late: 0.04 }, { bones: /^head$/, turn: [27, 0, 0], hold: 0.35, late: 0.06 }] },
        { at: /^head$/, over: 1.3, does: [{ bones: /^(neck|nape)$/, turn: [7, -12, -9], hold: 0.25 }, { bones: /^head$/, turn: [0, 10, 9], beats: 2.5, from: 0.2 }] }, // (his neck goes round on itself, and he shakes his head as a snake does with a bitten one)
        { at: /^wing$/, over: 1.4, does: [{ bones: /^wing[LR]$/, turn: [0, 26, -20], hold: 0.4 }, { bones: /^wingtip[LR]$/, turn: [0, 30, 0], hold: 0.4, late: 0.04 }, { bones: /^(spine|chest)$/, turn: [0, 6, 6], hold: 0.3 }] },
        { at: /^wing$/, over: 1.2, does: [{ bones: /^wing[LR]$/, turn: [0, -12, 22], side: 'far', beats: 2 }] },
        { at: /^tail$/, over: 1.5, does: [{ bones: /^coil([3-9]|1[0-5])$/, turn: [0, 5, 0], beats: 1.5, late: 0.03, side: 'own' }, { bones: /^(hips|spine)$/, turn: [-3, 9, 0], hold: 0.35 }] }, // (the coil is drawn in from it, bend by bend, and he turns to see)
        { over: 1.7, does: [{ bones: /^tail[12]$/, turn: [12, 0, 0], hold: 0.5 }, { bones: /^(tail3|rattle)$/, turn: [0, 11, 0], beats: 9 }] },
        { not: /^wing$/, over: 1.2, does: [{ bones: /^wing[LR]$/, turn: [0, -14, 20], side: 'pair' }, { bones: /^wingtip[LR]$/, turn: [0, -8, 8], side: 'pair', late: 0.08 }] },
      ],
    },
  },
};
