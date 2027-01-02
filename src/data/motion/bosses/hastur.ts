/**
 * Tatters, and a pallid mask, and no one in them: it goes over the ground without touching it, and the hem comes after.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import { ARM, arms, FORE } from '../motionRigs';
import type { Motion, MotionSoft, MotionStroke } from '../motionTypes';
import { allAtOnce } from '../strokes';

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

const ROBE = /^chest$/;
/** Cloth with nothing in it is no sooner touched than it has gone in; what fills it again is a wind, and that takes its time. */
const struck = (...does: readonly MotionStroke[]): readonly MotionStroke[] => allAtOnce(does, 0.06, 0.34);

/** There is no one in it. The mantle caves in where it was struck and billows out again, a wind goes down the tatters, and the cowl comes round to the place by itself */
const HURT: NonNullable<Motion['hurt']> = {
  guard: 0, pain: 0.3, give: 1.2, looks: 0.9, dwells: 0.8, slow: 1.2, clip: 0.5, back: 0.7, knock: { far: 0.07, hz: 0.8, damp: 0.55, tilt: 4.5 },
  dent: { bones: /^(c\d\d\d|t\d\d0|s\d\d0|chest)$/, push: 0.075, girth: 0.17, reach: 0.22, speed: 1.4, hz: 0.9, damp: 0.33 },
  own: [
    { at: /^mantle$/, over: 1, does: [ // all of it folds in the middle round the place, as an empty coat does over an arm; and then a wind fills it from inside
      ...struck(
        { bones: ROBE, turn: [19, 0, 0], move: [0, -0.04, -0.09], along: true, to: 0.6, hold: 0.4 },
        ...CAVES(4.2, { to: 0.4, hold: 0.4 }),
        { bones: HOOD, turn: [21, 0, 0], along: true, to: 0.66, hold: 0.4 },
        { bones: /^arm[LR]$/, turn: [-26, 0, 6], side: 'pair', to: 0.5, hold: 0.4 }, // (the sleeves of it flung ahead)
      ),
      ...FILLS(2.3, { from: 0.38, to: 0.96, hold: 0.1 }),
      { bones: ROBE, turn: [-7, 0, 0], move: [0, 0.02, 0], from: 0.44, hold: 0.2 },
      { bones: /^arm[LR]$/, turn: [-4, 0, 30], side: 'pair', from: 0.44, hold: 0.15 },
      { bones: /^fore[LR]$/, turn: [-14, 10, 0], side: 'pair', from: 0.48, hold: 0.15 },
    ] },
    { at: /^hood$/, over: 1, does: [ // the cowl is knocked round on nothing, hangs over on his shoulder, and turns back by itself
      ...struck(
        { bones: HOOD, turn: [-24, 0, 0], along: true, to: 0.6, hold: 0.35 },
        { bones: HOOD, turn: [0, 44, 27], hold: 0.45 },
        { bones: ROBE, turn: [-6, 8, 5], to: 0.8, hold: 0.35 },
      ),
      { bones: /^(peak|nape)$/, turn: [-18, 0, 0], beats: 1.5, from: 0.02, to: 0.8 },
    ] },
    { at: /^hem$/, over: 0.9, does: [ // the hem is swept from under him, and he goes over the other way on nothing, like a bell that is pulled; it flaps, and is let down
      ...struck(
        { bones: ROBE, turn: [-13, 0, 0], move: [0, 0.03, 0.03], along: true, to: 0.7, hold: 0.35 },
        ...out(FOLDS, '1', 22, { to: 0.66, hold: 0.3 }),
        { bones: HOOD, turn: [13, 0, 0], to: 0.8, hold: 0.45 },
      ),
      { bones: /^c\d\d2$/, turn: [24, 0, 0], along: true, beats: 2, late: 0.05 },
      { bones: /^s\d\d[1-3]$/, turn: [12, 0, 0], along: true, beats: 1, late: 0.06, from: 0.05 },
    ] },
    { at: /^tatters$/, over: 1, does: [ // it is driven out along the rags to their ends, once, as a whip is, and they come down one joint after another
      ...[1, 2, 3, 4, 5, 6].map((k): MotionStroke => ({ bones: new RegExp(`^s\\d\\d${k}$`), turn: [10, 0, 3], along: true, side: 'struck', from: 0.035 * (k - 1), to: 0.3 + 0.08 * k, hold: 0 })),
      ...struck(
        { bones: ROBE, turn: [0, -14, 6], to: 0.7, hold: 0.3 },
        { bones: HOOD, turn: [7, 30, 0], from: 0.05, to: 0.95, hold: 0.45 },
      ),
    ] },
    { at: /^tiers$/, over: 0.95, does: [ // the short tatters go up all about his shoulders like a struck bird's feathers, he shrinks down in the midst of them, and they settle one after another
      ...struck(...out(TIERS, '0', 46, { to: 0.62, hold: 0.25 }, 0.02)),
      ...out(TIERS, '[12]', 24, { from: 0.03, to: 0.9, beats: 2 }, 0.02),
      ...struck(
        { bones: ROBE, turn: [6, 0, 0], move: [0, -0.07, 0], to: 0.72, hold: 0.35 },
        { bones: HOOD, turn: [-13, 0, 0], to: 0.7, hold: 0.35 },
      ),
    ] },
    { at: /^sleeve/, over: 1, does: [ // an empty sleeve is blown up over his head as one is on a line, and the robe is hauled round after it
      ...struck(
        { bones: /^arm[LR]$/, turn: [-24, 0, 66], to: 0.8, hold: 0.3 },
        { bones: ROBE, turn: [0, 15, -9], to: 0.8, hold: 0.35 },
        { bones: HOOD, turn: [0, 15, 0], to: 0.9, hold: 0.45 },
      ),
      { bones: /^fore[LR]$/, turn: [-34, 24, 0], hold: 0.2, from: 0.04, to: 0.9 },
      { bones: /^palm[LR]$/, turn: [34, 0, 0], beats: 2, from: 0.06 },
    ] },
    { at: /^hand/, over: 1, does: [ // the hand is snatched in to his breast, its fingers shut one after another, and all of him is closed about it
      ...struck(
        { bones: /^arm[LR]$/, turn: [-16, 0, -18], to: 0.86, hold: 0.5 },
        { bones: /^fore[LR]$/, turn: [-50, -14, 0], to: 0.86, hold: 0.5 },
        { bones: /^palm[LR]$/, turn: [-30, 0, 16], to: 0.84, hold: 0.5 },
        { bones: ROBE, turn: [8, -12, 6], move: [0, -0.02, -0.03], to: 0.84, hold: 0.45 },
        { bones: HOOD, turn: [17, 15, 6], to: 0.9, hold: 0.5 },
      ),
      ...[0, 1, 2, 3, 4].map((k): MotionStroke => ({ bones: new RegExp(`^f${k}[ab][LR]$`), turn: [-38, 0, 0], from: 0.05 + 0.04 * k, to: 0.8 + 0.04 * k, hold: 0.4 })),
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
  // (how he is hoisted, and his cowl: the robe itself is turned and bowed in `adds`, for he has no trunk)
  casts: { much: 1, step: 0, blows: {
    hastur_sign: [ // it is not shown at once: he turns the breast he wears it on away, bowed over it; then all the height of him is put up behind it, and comes over
      { at: 0.55, ahead: -0.03, up: -0.03, nod: 15, cock: -8 },
      { at: 0.85, up: 0.03, nod: -6 },
      { at: 1, ahead: 0.01, up: 0.045, nod: 0 },
      { at: 2, ahead: 0.07, up: 0.02, nod: 4, cock: 9 },
      { at: 2.5, ahead: 0.02, nod: 6 },
    ],
    hastur_carcosa: [ // he calls it up, and is drawn out after it as smoke is up a flue, swaying
      { at: 0.3, up: -0.05, nod: 15 },
      { at: 0.6, up: 0.02, nod: -4 },
      { at: 0.85, up: 0.055, nod: -9 },
      { at: 1, up: 0.075, nod: -10 },
      { at: 2, up: 0.07, nod: -8 },
      { at: 2.5, up: -0.01, nod: 7 }, // (and bows after it, as far as his hem has room before him)
    ],
    hastur_mask: [ // his face is turned off you over his shoulder, as an actor's is; and it is another that comes round
      { at: 0.55, ahead: -0.02, up: -0.02, nod: 11, cock: 10 },
      { at: 0.85, nod: 7 },
      { at: 1, ahead: 0.045, up: 0.02, nod: -4, cock: -10 },
      { at: 2, ahead: 0.045, up: 0.02, nod: -3, cock: -14 },
      { at: 2.5, ahead: 0.01, cock: -6 },
    ],
  } },
  adds: {
    speak: [{ from: 0, to: 144, round: true, does: TELLS }],
    'speak@1': [{ from: 0, to: 144, round: true, does: TELLS }],
    'speak@2': [{ from: 0, to: 144, round: true, does: TELLS }],
    // (all of him is hung from the one place: what the trunk of a man does in a gesture the whole robe does here, and the train comes after it)
    hastur_sign: [
      { from: 2, to: 36, does: [{ bones: ROBE, turn: [8, -30, 6], side: 'own', hold: 0.4 }, ...CAVES(1.6, { hold: 0.3 })] },
      { from: 66, to: 112, does: [{ bones: ROBE, turn: [3, 14, -3], side: 'own', hold: 0.3 }] }, // (and no further over: the hem before him went into the ground)
    ],
    hastur_carcosa: [
      { from: 2, to: 34, does: [{ bones: ROBE, turn: [13, 0, 0], side: 'own', hold: 0.3 }, ...CAVES(2, { hold: 0.3 })] },
      { from: 24, to: 68, does: [{ bones: ROBE, turn: [-10, 0, 0], side: 'own', hold: 0.5 }, { bones: ROBE, turn: [0, 14, 7], side: 'own', beats: 1 }, ...FILLS(1.5, { hold: 0.4 })] },
      { from: 74, to: 130, does: [{ bones: ROBE, turn: [5, 0, 0], side: 'own', hold: 0.35 }, { bones: ROBE, turn: [0, -9, 0], side: 'own', beats: 1 }] },
    ],
    hastur_mask: [
      { from: 2, to: 37, does: [{ bones: ROBE, turn: [5, 48, 5], side: 'own', hold: 0.35 }, { bones: HOOD, turn: [6, 22, 0], side: 'own', from: 0.04, hold: 0.35 }] },
      { from: 43, to: 68, does: [{ bones: ROBE, turn: [5, -16, -4], side: 'own', hold: 0.3 }] },
    ],
    death: [{ from: 14, to: 400, does: [ // what held it up goes out of it from the top: the cowl sinks, the sleeves go slack, and the folds fall in
      { bones: HOOD, turn: [42, 0, 16], hold: 0.86 },
      { bones: ROBE, turn: [13, 9, 7], hold: 0.82, from: 0.03 },
      { bones: ARM, turn: [14, 0, -10], side: 'pair', hold: 0.86, from: 0.02 },
      { bones: FORE, turn: [18, 0, 0], side: 'pair', hold: 0.84, from: 0.03 },
      ...CAVES(3.6, { hold: 0.84, from: 0.04 }),
      ...out(TIERS, '0', -16, { hold: 0.84, from: 0.03 }, 0.004),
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
