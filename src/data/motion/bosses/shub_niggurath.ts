/**
 * "An evil cloud-like entity", the letter says, and the name says "the Black Goat of the Woods with a Thousand Young": a thunderhead that
 * breathes, over eight goat's legs that bear a great weight. She boils from below upward; what she means to do the top of her does first, and
 * the legs are found under her when she has arrived. Her mouths bleat, and never in time with each other; and the young turn over in her.
 * How she carries herself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import { many, odd, run } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

type Turn = MotionStroke['turn'];
type More = Partial<MotionStroke>;

/** Which way each of her mouths looks, and each rope and each root hangs out from her: degrees round from ahead, to her left. She has no front. */
const MOUTHS = [0, -5, 40, 101, 131, 187, 252, 293]; // (they are counted from one)
const ROPES = [31, -18, 75, 294];
const ROOTS = [8, 54, 78, 96, 141, 176, 191, 233, 245, 287, 325, 340];

/** What points out from her at `way` is bowed toward the ground by `deg`: a jaw is let down, a rope lowered; less than nought, and it is lifted. */
const bowed = (way: number, deg: number): Turn => {
  const a = (way * Math.PI) / 180;
  return [deg * Math.cos(a), 0, -deg * Math.sin(a)];
};

/** `over` of a stroke's own time, as `more` has it: later by so much of it, and over so much sooner. */
const within = ({ from = 0, to = 1, ...more }: More, later: number, sooner = 1): More => ({ ...more, from: from + later * (to - from), to: from + sooner * (to - from) });

/** One mouth comes open: the jaw falls, the long upper lip is drawn up off it, and the muzzle is lifted as a goat's is that calls. */
const gapes = (k: number, deg: number, more: More = {}): readonly MotionStroke[] => [
  { hold: 0.45, ...more, bones: new RegExp(`^jaw${k}$`), turn: bowed(MOUTHS[k], deg), side: 'own' },
  { hold: 0.45, ...more, bones: new RegExp(`^lip${k}$`), turn: bowed(MOUTHS[k], -0.5 * deg), side: 'own' },
  { hold: 0.35, ...more, bones: new RegExp(`^mouth${k}$`), turn: bowed(MOUTHS[k], -0.45 * deg), side: 'own' },
];

/** And bleats: it shakes all the while, and the beard after it. */
const bleats = (k: number, deg: number, more: More = {}, shakes = 6): readonly MotionStroke[] => [
  ...gapes(k, deg, more),
  { ...within(more, 0.12, 0.92), bones: new RegExp(`^jaw${k}$`), turn: bowed(MOUTHS[k], 0.3 * deg), side: 'own', beats: shakes },
  { ...within(more, 0.16, 0.96), bones: new RegExp(`^chin${k}$`), turn: bowed(MOUTHS[k], 0.5 * deg), side: 'own', beats: shakes },
];

/** What swells low in her goes up through her, lobe after lobe, and out at the top. */
const boils = (much: number, more: More = {}): readonly MotionStroke[] =>
  ['^(belly|lobe(8|9|10|11))$', '^lobe[567]$', '^lobe[1-4]$', '^(top|lobe0)$'].map((bones, k) => ({
    hold: 0.2, ...within(more, 0.15 * k, 0.55 + 0.15 * k), bones: new RegExp(bones), turn: [0, 0, 0] as const, size: [much, 0.7 * much, much] as const, side: 'own' as const,
  }));

/** She leans as weather does: the top of her first, the middle rolled after it, and what stands on the legs last. */
const leans = (x: number, y: number, z: number, more: More = {}): readonly MotionStroke[] => [
  { side: 'own', ...more, bones: /^top$/, turn: [x, y, z] },
  { side: 'own', ...within(more, 0.08), bones: /^mid$/, turn: [0.6 * x, 0.6 * y, 0.6 * z] },
  { side: 'own', ...within(more, 0.16), bones: /^low$/, turn: [0.25 * x, 0.25 * y, 0.25 * z] },
];

/** The horns are only cloud: they are carried after, each length of them later than the one it grows from. */
const streams = (x: number, y: number, z: number, more: More = {}): MotionStroke => ({ side: 'own', late: 0.05, ...within(more, 0, 0.8), bones: /^horn[LR]\d$/, turn: [x, y, z] });

/** A rope is lifted off the ground, its end left hanging. */
const lifts = (k: number, deg: number, aside: number, more: More = {}): readonly MotionStroke[] => {
  const [x, , z] = bowed(ROPES[k], -deg);
  const [u, , w] = bowed(ROPES[k], 0.5 * deg);
  return [
    { side: 'own', ...within(more, 0, 0.9), bones: new RegExp(`^rope${k}_[0-5]$`), turn: [x, aside, z], late: 0.015 },
    { side: 'own', ...within(more, 0.08, 0.9), bones: new RegExp(`^rope${k}_([6-9]|1[01])$`), turn: [u, 1.5 * aside, w], late: 0.015 },
  ];
};

/** The roots that hang all round her are swung out (less than nought: in, under her), as a skirt is. */
const splays = (deg: number, more: More = {}): readonly MotionStroke[] =>
  ROOTS.map((way, k) => ({ side: 'own' as const, ...more, bones: new RegExp(`^hang${k}[abc]$`), turn: bowed(way, -deg), late: 0.05 }));

/** The young turn over in her: the belly is pushed out from within, here and then there, and the bag of it rolls. */
const turnsOver = (much: number, more: More = {}): readonly MotionStroke[] => [
  { side: 'own', ...more, bones: /^young[024]$/, turn: [40, 60, 0], size: [much, much, much], beats: 1.5 },
  { side: 'own', ...within(more, 0.1), bones: /^young[13]$/, turn: [-40, -60, 0], size: [much, much, much], beats: 1.5 },
  { side: 'own', ...more, bones: /^belly$/, turn: [4, 0, 9], beats: 1.5 },
  { side: 'own', ...within(more, 0.08), bones: /^womb$/, turn: [-6, 0, 12], beats: 1.5 },
];

export const MOTION: Motion = {
  ...MASS,
  lies: /^rope\d/,
  rig: { hips: 'low', trunk: ['mid', 'top'], legs: many('hoof#', 'leg_#a', 'hoof_#', run(8, 1), odd, 'leg_#c'), limbs: /^(rope\d_\d+|hang\d+[abc])$/, rides: /^mouth\d$/ },
  steps: { turn: { hips: 0.12, chest: 0.05, feet: 0.4 }, stride: [0.75, 1.3] },
  carriage: { hips: 2.5, chest: 3, list: 3, sway: 0.016, bob: 0.012, arms: 0, elbow: 0 },
  lean: { start: 0.5, pace: 4, most: 8 }, // (the top leans first, and the legs are found under it)
  waves: [
    { bones: /^(low|mid|top)$/, deg: 1.3, every: 3.4, late: 0.18 },
    { bones: /^horn[LR]\d$/, deg: 2.2, every: 2.6, late: 0.12, deeper: 1.15 },
    { bones: /^rope\d_\d+$/, deg: 1.8, every: 2.4, late: 0.08, deeper: 1.05, still: 0.3 },
    { bones: /^hang\d+[abc]$/, deg: 2.2, every: 2.1, late: 0.12, still: 0.3 },
    { bones: /^bank\d[a-d]$/, deg: 2.2, every: 2.8, late: 0.18 },
  ],
  swells: [
    { bones: /^(low|mid|top|belly|womb)$/, much: 0.04, every: 2.6, late: 0.13 },
    { bones: /^lobe\d+$/, much: 0.07, every: 2.6, late: 0.3 },
  ],
  soft: [
    { bones: /^rope\d_([1-9]|1[01])$/, hz: 2.4, damp: 0.32, share: 0.28, most: 9 },
    { bones: /^horn[LR][1-4]$/, hz: 0.9, damp: 0.3, share: 0.3, most: 8 },
    { bones: /^hang\d+[abc]$/, hz: 1.1, damp: 0.25, share: 0.3, most: 10 },
    { bones: /^(belly|womb)$/, hz: 0.7, damp: 0.22, share: 0.3, most: 7 },
  ],
  habits: [
    { every: [0.6, 1.8], over: 1, does: [...bleats(1, 26, { to: 0.6 }), ...bleats(2, 24, { from: 0.35 })] }, // one bleats, quite ordinary, and another answers it, further round
    { every: [1.2, 2.6], over: 1, does: [...bleats(7, 26, { to: 0.6 }), ...bleats(4, 24, { from: 0.25, to: 0.8 }), ...bleats(6, 22, { from: 0.45 })] },
    { every: [1.5, 3], over: 1, does: [...bleats(3, 24, { to: 0.65 }), ...bleats(5, 24, { from: 0.35 })] },
    { every: [1, 2.4], over: 2, does: [...boils(0.24), ...leans(-5, 7, 8, { from: 0.35 }), streams(0, 0, 9, { from: 0.45 })] }, // she boils: it goes up through her, and out at the top
    { every: [1.6, 3.2], over: 1.5, does: [...turnsOver(0.7), { bones: /^low$/, turn: [0, 0, 2], move: [0.012, -0.012, 0], side: 'own', beats: 1 }] }, // the thousand turn over
    { every: [2, 4], over: 1.5, does: [...lifts(1, 6, 3, { hold: 0.35 })] }, // a rope of hers feels about for who is there
  ],
};
