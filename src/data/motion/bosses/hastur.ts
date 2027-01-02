/**
 * Tatters, and a pallid mask, and no one in them: it goes over the ground without touching it, and the hem comes after.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import { ARM, arms, FORE } from '../motionRigs';
import type { Motion, MotionSoft, MotionStroke } from '../motionTypes';

const HOOD = /^hood$/;

/** The mantle's twelve folds, the ten short tatters over them and the fourteen long rags of the train, by how far round him each hangs (degrees from straight ahead to his left). */
const FOLDS = Array.from({ length: 12 }, (_, k): [string, number] => [`c${String(k).padStart(2, '0')}`, 15 + 30 * k]);
const TIERS = Array.from({ length: 10 }, (_, k): [string, number] => [`t${String(k).padStart(2, '0')}`, 42 + (276 / 9) * k]);

const RAGS = Array.from({ length: 14 }, (_, k): [string, number] => [`s${String(k).padStart(2, '0')}`, 27 + (306 / 13) * k]);

/** The `joint` of each of them swung out from him (less than nought: in, where there is no one), so many degrees, one a little after another round him. */
const out = (cloth: readonly [string, number][], joint: string, deg: number, { from = 0, to = 1, ...more }: Partial<MotionStroke> = {}, run = 0): MotionStroke[] =>
  cloth.map(([name, round], k) => {
    const a = (round * Math.PI) / 180;
    const later = run * Math.min(k, cloth.length - 1 - k);
    return { bones: new RegExp(`^${name}${joint}$`), turn: [-deg * Math.cos(a), 0, deg * Math.sin(a)], side: 'own', ...more, from: from + later, to: Math.min(1, to + later) };
  });

/** As it speaks the held out hand is raised and offered, and the cowl is inclined to each phrase. */
const TELLS: readonly MotionStroke[] = [
  { bones: /^armR$/, turn: [-11, 0, 0], beats: 1, side: 'own' },
  { bones: /^foreR$/, turn: [-14, 8, 0], beats: 1, side: 'own', from: 0.05 },
  { bones: /^palmR$/, turn: [-14, 0, 0], beats: 2, side: 'own' },
  { bones: HOOD, turn: [4, 0, 0], beats: 2, side: 'own' },
  { bones: HOOD, turn: [0, 7, 4], beats: 1, side: 'own' },
];

/** The mantle falls in on the nothing that wears it. */
const CAVES = (much: number, more: Partial<MotionStroke> = {}): MotionStroke[] => [...out(FOLDS, '0', -5 * much, more), ...out(FOLDS, '1', 8 * much, more)];
/** And a wind fills it from inside. */
const FILLS = (much: number, more: Partial<MotionStroke> = {}): MotionStroke[] => [...out(FOLDS, '0', 7 * much, more, 0.012), ...out(FOLDS, '1', -9 * much, more, 0.012), ...out(FOLDS, '2', 4 * much, more, 0.012)];

/** There is no one in it. The mantle caves in where it was struck and billows out again, a wind goes down the tatters, and the cowl comes round to the place by itself */
const HURT: NonNullable<Motion['hurt']> = {
  guard: 0, pain: 0.3, give: 1.2, looks: 0.9, dwells: 0.8, slow: 1.2, clip: 0.5, back: 0.7, knock: { far: 0.07, hz: 0.8, damp: 0.55, tilt: 4.5 },
  dent: { bones: /^(c\d\d\d|t\d\d0|s\d\d0|chest)$/, push: 0.075, girth: 0.17, reach: 0.22, speed: 1.4, hz: 0.9, damp: 0.33 },
  own: [
    { at: /^mantle$/, over: 0.72, does: [ // it caves in all round, and then a wind fills it from inside; the cowl is bowed to look
      ...CAVES(3.8, { to: 0.32, hold: 0.3 }),
      ...FILLS(1.9, { from: 0.2, hold: 0.2 }),
      { bones: /^arm[LR]$/, turn: [-6, 0, 26], side: 'pair', from: 0.22, hold: 0.2 }, // (and both the sleeves of it)
      { bones: /^fore[LR]$/, turn: [-12, 10, 0], side: 'pair', from: 0.27, hold: 0.15 },
      { bones: HOOD, turn: [15, 0, 0], to: 0.75, hold: 0.45 },
    ] },
    { at: /^hood$/, over: 0.95, does: [ // it is knocked round on nothing, hangs over, and turns back by itself
      { bones: HOOD, turn: [-20, 0, 0], along: true, to: 0.7, hold: 0.25 },
      { bones: HOOD, turn: [0, 32, 17], hold: 0.42, from: 0.03 },
      { bones: /^(peak|nape)$/, turn: [-12, 0, 0], beats: 1, from: 0.02, to: 0.8 },
    ] },
    { at: /^hem$/, over: 0.62, does: [ // the hem is swept from under it, flaps, and is let down
      { bones: /^c\d\d2$/, turn: [16, 0, 0], along: true, beats: 1.5, late: 0.05 },
      ...out(FOLDS, '1', 9, { hold: 0.2 }, 0.015),
    ] },
    { at: /^tatters$/, over: 0.85, does: [ // a shiver runs out along the rags to their ends
      { bones: /^s\d\d[1-6]$/, turn: [10, 0, 0], along: true, beats: 2, late: 0.05, to: 0.7, side: 'struck' },
      { bones: /^s\d\d[1-6]$/, turn: [0, 0, 6], beats: 2, late: 0.05, to: 0.7, side: 'struck' },
    ] },
    { at: /^tiers$/, over: 0.75, does: [ // the short tatters go up like a struck bird's feathers, and settle one after another
      ...out(TIERS, '0', 30, { to: 0.7, hold: 0.15 }, 0.025),
      ...out(TIERS, '[12]', 14, { from: 0.05, to: 0.8, beats: 1.5 }, 0.025),
    ] },
    { at: /^sleeve/, over: 0.85, does: [{ bones: /^arm[LR]$/, turn: [-14, 0, 40], hold: 0.2 }, { bones: /^fore[LR]$/, turn: [-26, 18, 0], hold: 0.2, late: 0.08 }, { bones: /^palm[LR]$/, turn: [24, 0, 0], beats: 1.5, from: 0.1 }] }, // (an empty sleeve goes up as one does on a line)
    { at: /^hand/, over: 0.8, does: [ // the fingers close, one after another, and the hand is drawn up into its sleeve
      { bones: /^fore[LR]$/, turn: [-30, 0, 0], hold: 0.35 },
      { bones: /^palm[LR]$/, turn: [-22, 0, 14], hold: 0.35, from: 0.04 },
      ...[0, 1, 2, 3, 4].map((k): MotionStroke => ({ bones: new RegExp(`^f${k}[ab][LR]$`), turn: [-30, 0, 0], from: 0.05 + 0.04 * k, to: 0.8 + 0.04 * k, hold: 0.4 })),
    ] },
  ],
};

const LOOSE: readonly MotionSoft[] = [
  { bones: /^hood$/, hz: 1.9, damp: 0.46, share: 0.28, most: 8 },
  { bones: /^palm[LR]$/, hz: 2.6, damp: 0.4, share: 0.36, most: 14 },
  { bones: /^f\d[ab][LR]$/, hz: 3.4, damp: 0.36, share: 0.4, most: 15 },
];

/**
 * The rags, once they are spread out in the air about him: each is a streamer, left behind as he comes round, and its end the longest.
 * Low down, where they trail, the floor has them, and they swing the less the nearer it is (`open`: as he strides out of the King's shape they were thrown down into it).
 */
const STREAMS: readonly MotionSoft[] = [
  { bones: /^s\d\d[1-3]$/, hz: 0.9, damp: 0.5, share: 0.3, most: 9, open: 0.5 },
  { bones: /^s\d\d[4-6]$/, hz: 0.7, damp: 0.42, share: 0.4, most: 14, open: 0.5 },
];

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'chest', trunk: [], head: 'hood', arms: arms(null, 'arm*', 'fore*', 'palm*', [0.4, 0.4]) },
  lean: { start: 0.5, pace: 6.5, most: 12 },
  hover: { far: 0.007, up: 0.011, every: 5 },
  gaze: { chest: 0, yaw: 44, up: 10, down: 15, hz: 0.95 }, // (bowed further, the cowl shuts over the dark that looks out of it)
  trails: { bones: /^(c\d\d3|s\d\d[4-7])$/ }, // (the train it draws over the ground)
  lies: /^s\d\d[5-7]$/, // (and none of it goes through that: flung round him as he slips aside, its rags were driven a sixth of his height into it)
  waves: [
    { bones: /^s\d\d[1-7]$/, deg: 1.1, every: 3.6, late: 0.12, deeper: 1.12, still: 0.4 },
    { bones: /^c\d\d[12]$/, deg: 1, every: 5.2, late: 0.2 },
  ],
  late: { head: 1.6, fore: 1.6, hand: 2.8, digits: 4 },
  soft: LOOSE,
  adds: {
    speak: [{ from: 0, to: 144, round: true, does: TELLS }],
    'speak@1': [{ from: 0, to: 144, round: true, does: TELLS }],
    'speak@2': [{ from: 0, to: 144, round: true, does: TELLS }],
    death: [{ from: 14, to: 400, does: [ // what held it up goes out of it from the top: the cowl sinks, the sleeves go slack, and the folds fall in
      { bones: HOOD, turn: [24, 0, 10], hold: 0.86 },
      { bones: ARM, turn: [8, 0, -8], side: 'pair', hold: 0.86, from: 0.02 },
      ...CAVES(1.8, { hold: 0.86, from: 0.03 }),
    ] }],
  },
  hurt: HURT,
  later: [{ from: 2, soft: [...LOOSE, ...STREAMS], hurt: { ...HURT, clip: 0.95, shy: [{ bones: /^s\d\d[1-6]$/, deg: 7, after: 'foe', reach: 0.5 }] } }], // (spread out, the rags about a wound reach for whoever gave it)
  holds: [{ thing: 'sign', by: ['palmL', 'palmR'], near: 0.08 }], // the Sign, worn at the breast, held out on a palm, and at the last carried on it
  habits: [ // The cowl comes round by itself; an empty sleeve is lifted as by a wind; the wind goes round under the train, and one rag after another is lifted.
    { every: [3, 6.5], over: 2.4, does: [{ bones: /^hood$/, turn: [2, 18, 7], hold: 0.5 }] },
    { every: [4, 8], over: 2.2, does: [{ bones: ARM, turn: [-12, 0, 22] }, { bones: FORE, turn: [-18, 10, 0], from: 0.06 }, { bones: /^palm[LR]$/, turn: [-14, 0, 0], from: 0.12 }] },
    { every: [4, 8], over: 2.4, does: out(RAGS, '[3-6]', 4.5, { to: 0.6, hold: 0.1, late: 0.05 }, 0.05) },
  ],
};
