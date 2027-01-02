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

/** One mouth comes open: the jaw falls, the long upper lip is drawn up off it, and the muzzle is put out and down at who is there (who looks up into it: lifted, it would hide its throat). */
const gapes = (k: number, deg: number, more: More = {}): readonly MotionStroke[] => [
  { hold: 0.45, ...more, bones: new RegExp(`^jaw${k}$`), turn: bowed(MOUTHS[k], deg), side: 'own' },
  { hold: 0.45, ...more, bones: new RegExp(`^lip${k}$`), turn: bowed(MOUTHS[k], -0.5 * deg), side: 'own' },
  { hold: 0.35, ...more, bones: new RegExp(`^mouth${k}$`), turn: bowed(MOUTHS[k], 0.3 * deg), side: 'own' },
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

/** All of her goes up (or down) on the eight legs, by `up` of her height, and tips by `deg` as a goat does that rears: her whole outline is another. */
const rears = (up: number, deg: number, more: More = {}): readonly MotionStroke[] => [
  { side: 'own', ...more, bones: /^low$/, turn: [-0.5 * deg, 0, 0], move: [0, up, -0.0025 * deg] },
  ...leans(-deg, 0, 0, within(more, 0.05)), streams(-0.25 * deg, 0, 0, within(more, 0.1)),
];

/** The four ropes are thrown up off the ground before her and to either side, like the forelegs of one that stands up. */
const reaches = (deg: number, more: More = {}): readonly MotionStroke[] => [1, 0, 2, 3].flatMap((k, n) => lifts(k, deg, 0, within(more, 0.05 * n)));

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

/** And what is above them is stirred by it: one lump of her is pushed out as the next sinks in, to and fro. */
const churns = (much: number, beats: number, more: More = {}): readonly MotionStroke[] => [
  { side: 'own', ...more, bones: /^lobe(1|4|7|8|11)$/, turn: [0, 6, 7], size: [much, 0.6 * much, much], beats },
  { side: 'own', ...more, bones: /^lobe(0|2|3|5|6|9|10)$/, turn: [0, -6, -7], size: [-much, -0.6 * much, -much], beats },
];

export const MOTION: Motion = {
  ...MASS,
  lies: /^rope\d/,
  rig: { hips: 'low', trunk: ['mid', 'top'], legs: many('hoof#', 'leg_#a', 'hoof_#', run(8, 1), odd, 'leg_#c'), limbs: /^(rope\d_\d+|hang\d+[abc])$/, rides: /^mouth\d$/ },
  steps: { turn: { hips: 0.12, chest: 0.05, feet: 0.7 }, stride: [0.75, 1.3] },
  carriage: { hips: 2.5, chest: 2.5, list: 2.5, sway: 0.012, bob: 0.01, arms: 0, elbow: 0 },
  lean: { start: 0.5, pace: 4, most: 8 }, // (the top leans first, and the legs are found under it)
  waves: [
    { bones: /^(low|mid|top)$/, deg: 1.3, every: 3.4, late: 0.18 },
    { bones: /^horn[LR]\d$/, deg: 1.5, every: 2.6, late: 0.12, deeper: 1.15 },
    { bones: /^rope\d_\d+$/, deg: 1.8, every: 2.4, late: 0.08, deeper: 1.05, still: 0.3 },
    { bones: /^hang\d+[abc]$/, deg: 2.2, every: 2.1, late: 0.12, still: 0.3 },
    { bones: /^bank\d[a-d]$/, deg: 2.2, every: 2.8, late: 0.18 },
  ],
  swells: [
    { bones: /^(low|mid|top|belly|womb)$/, much: 0.04, every: 2.6, late: 0.13 },
    { bones: /^lobe\d+$/, much: 0.07, every: 2.6, late: 0.3 },
  ],
  soft: [
    { bones: /^rope\d_([1-9]|1[01])$/, hz: 2.4, damp: 0.32, share: 0.28, most: 9 }, // (with none they stand out from her as she turns, and are swept round)
    { bones: /^horn[LR][1-4]$/, hz: 0.9, damp: 0.3, share: 0.3, most: 8 },
    { bones: /^hang\d+[abc]$/, hz: 1.1, damp: 0.25, share: 0.3, most: 10 },
    { bones: /^(belly|womb)$/, hz: 0.7, damp: 0.22, share: 0.3, most: 7 },
  ],
  wheels: 2, // eight legs under her, and all of them go
  slips: 1.3,
  aside: [
    { bones: /^rope[01]_[1-6]$/, turn: [0, -8, 0], side: 'struck', from: 0.1, late: 0.03, hold: 0.35 }, // (her ropes lie where they lay, and are hauled in after her last of all)
    { bones: /^(mid|top)$/, turn: [0, 0, 6], side: 'struck', to: 0.6 }, { bones: /^(mid|top)$/, turn: [0, 0, -5], side: 'struck', from: 0.5 },
    ...splays(9, { from: 0.3, to: 0.95, hold: 0.25 }), ...boils(0.16, { from: 0.35, to: 1 })], // (all that hangs on her goes on as she stops)
  adds: {
    walk: [{ from: 0, to: 138, round: true, does: [ // it rolls from one side of her to the other as the legs are found under it, and every lump of her comes after
      { bones: /^top$/, turn: [0, 0, 3.5], side: 'own', beats: 1 },
      { bones: /^mid$/, turn: [0, 2, 2.5], side: 'own', beats: 1, from: 0.1, to: 1.1 },
      { bones: /^horn[LR]\d$/, turn: [0, 0, 1.6], side: 'own', beats: 1, from: 0.25, to: 1.25 },
      { bones: /^(belly|womb)$/, turn: [0, 0, 5], side: 'own', beats: 1, from: 0.35, to: 1.35 },
      { bones: /^lobe(1|4|7|8)$/, turn: [0, 0, 5], size: [0.07, -0.05, 0.07], side: 'own', beats: 2, from: 0.15, to: 1.15 },
      { bones: /^lobe(2|5|6|9|10|11)$/, turn: [0, 0, -5], size: [0.07, -0.05, 0.07], side: 'own', beats: 2, from: 0.4, to: 1.4 },
    ] }],
    shub_ropes: [
      { from: 0, to: 60, does: [...boils(0.18, { to: 0.9 }), ...bleats(1, 20, { from: 0.1, to: 0.8 }, 5)] },
      { from: 132, to: 175, does: [...leans(0, 7, 5, { hold: 0.1 }), streams(0, 4, 4, { from: 0.1, hold: 0.1 }), { bones: /^lobe/, turn: [0, 9, 0], side: 'own', beats: 1, from: 0.05 }] }, // the whole cloud is dragged round after what it flung, and comes back
    ],
    shub_stampede: [
      { from: 4, to: 74, does: [...leans(-10, 0, 0, { hold: 0.3 }), streams(-3, 0, 0, { from: 0.06 }), ...boils(0.2, { from: 0.1 }), ...gapes(1, 20, { from: 0.3, to: 0.95 }), { bones: /^low$/, turn: [0, 0, 0], move: [0, -0.02, -0.02], side: 'own', hold: 0.3 }] }, // she rears up and back before she comes, as a goat does
      { from: 151, to: 208, does: [...leans(9, 0, 5, { hold: 0.1, to: 0.8 }), { bones: /^lobe[1-9]/, turn: [8, 0, 0], size: [0.1, -0.08, 0.1], side: 'own', beats: 2 }, ...bleats(2, 20, { from: 0.1, to: 0.7 }), ...bleats(7, 20, { from: 0.35 })] }, // and what she is made of runs on over her legs when they have stopped
    ],
    shub_birth: [
      { from: 2, to: 50, does: [...turnsOver(0.7), { bones: /^low$/, turn: [0, 0, 6], move: [0, -0.02, 0], side: 'own', beats: 1.5 }, ...rears(-0.06, 9, { from: 0.1, hold: 0.45 }), ...reaches(6, { from: 0.3, hold: 0.3 }), ...gapes(1, 24, { from: 0.25 }), ...gapes(7, 24, { from: 0.35 })] }, // she bears down on what she gives
      { from: 64, to: 91, does: [...rears(0.04, -8, { hold: 0.25 }), ...leans(0, 0, 4, { hold: 0.1 }), { bones: /^(belly|womb)$/, turn: [0, 0, 10], side: 'own', beats: 1.5 }] },
    ],
    summon: [
      { from: 0, to: 32, does: [...bleats(2, 24, { to: 0.8 }, 3), ...bleats(7, 24, { from: 0.15 }, 3), ...splays(14), ...leans(-7, 0, 0, { hold: 0.3 }), ...boils(0.18), { bones: /^low$/, turn: [0, 0, 0], move: [0, 0.03, 0], side: 'own', hold: 0.3, from: 0.2 }] },
      { from: 50, to: 73, does: [...bleats(1, 24, {}, 3), ...leans(0, -5, -6, { hold: 0.1 }), { bones: /^lobe/, turn: [0, 0, 0], size: [0.08, 0.08, 0.08], side: 'own', beats: 2 }] },
    ],
    shub_musk: [
      { from: 0, to: 38, does: [...rears(0.06, 13, { hold: 0.45 }), ...reaches(8, { from: 0.1, hold: 0.4 }), ...boils(0.24), ...splays(12, { from: 0.2 }), ...[1, 2, 7].flatMap((k) => gapes(k, 18, { from: 0.3 }))] }, // all of her is the bellows of it
      { from: 56, to: 92, does: [{ bones: /^(lobe\d+|mid|top)$/, turn: [0, 0, 0], size: [-0.08, -0.04, -0.08], side: 'own', hold: 0.2 }, ...rears(-0.055, -12, { hold: 0.25 }), ...leans(0, 4, -6, { hold: 0.2 })] },
    ],
    shub_roots: [
      { from: 4, to: 60, does: [...splays(14, { from: 0.2 }), ...turnsOver(0.5), { bones: /^low$/, turn: [0, 0, 0], move: [0, -0.03, 0], side: 'own', hold: 0.4, from: 0.2 }, ...leans(0, 8, 0, { beats: 1 })] }, // she sets herself down over what she drives into the ground
      { from: 78, to: 112, does: [...boils(0.14), ...leans(-4, 0, -5, { from: 0.1, hold: 0.1 }), ...splays(-9, { beats: 1 })] },
    ],
    shub_hoof: [
      { from: 4, to: 68, does: [...leans(-5, 5, 6, { hold: 0.4 }), streams(0, 0, 4, { from: 0.1 }), ...bleats(2, 24, { from: 0.15, to: 0.85 }, 5), { bones: /^(belly|womb)$/, turn: [0, 0, 8], side: 'own', hold: 0.4, from: 0.1 }] }, // the weight of her goes off the one leg, and the heap of her after it
      { from: 92, to: 126, does: [...boils(0.12, { to: 0.9 }), { bones: /^lobe/, turn: [6, 0, 0], side: 'own', beats: 2 }, ...splays(8, { beats: 1.5 }), ...bleats(1, 22, { from: 0.15 }, 4)] }, // and the stamp goes up through her
    ],
    shub_bleat: [
      { from: 0, to: 22, does: [...boils(0.18), ...rears(0.035, 14, { hold: 0.3 })] }, // every head of her is thrown back for it at once
      { from: 18, to: 72, loose: true, does: [...rears(-0.03, -7, { hold: 0.4 }), { bones: /^(mid|top)$/, turn: [0, 9, 0], side: 'own', beats: 2, hold: 0.5 }] }, // and bowed down as it goes out of them, to this side of her and to that
      { from: 65, to: 88, does: [...bleats(7, 22, { to: 0.7 }, 3), ...bleats(2, 22, { from: 0.25 }, 3), ...leans(4, 0, -5, { hold: 0.1 })] }, // (some of them have not done when the others have)
    ],
    shub_young: [
      { from: 2, to: 60, does: [...turnsOver(1), { bones: /^low$/, turn: [0, 0, 8], move: [0.035, -0.03, 0], side: 'own', beats: 2 }, { bones: /^(mid|top)$/, turn: [0, 0, -9], side: 'own', beats: 2, from: 0.06 }, ...churns(0.16, 2), ...gapes(1, 22, { from: 0.4 })] }, // one after another they go down through her
      { from: 78, to: 114, does: [...rears(0.045, 12, { hold: 0.25 }), ...leans(0, 0, 6, { hold: 0.1 }), ...splays(9, { beats: 1.5 }), ...bleats(2, 22, {}, 4)] }, // rid of them she stands up
    ],
    shub_womb: [
      { from: 0, to: 27, does: [...churns(0.14, 1), ...splays(-14, { hold: 0.2 }), ...gapes(1, 24, { from: 0.2, hold: 0.2 }), ...rears(-0.06, -10, { hold: 0.3 })] }, // (what hangs from her is drawn in under her before anything else is)
      { from: 26, to: 88, loose: true, does: [...rears(0.05, 13, { hold: 0.6 }), ...reaches(9, { hold: 0.55 }), { bones: /^rope[0-3]_[1-9]$/, turn: [0, 4, 0], side: 'own', beats: 3 }] }, // and she stands open over it, her ropes up and beckoning, as long as the wood is drawn in
    ], // (what hangs from her is drawn in under her before anything else is)
    shub_womb_burst: [
      { from: 0, to: 29, does: [...turnsOver(0.9), { bones: /^lobe/, turn: [0, 0, 0], size: [-0.12, -0.05, -0.12], side: 'own', hold: 0.2 }, ...rears(-0.075, -15, { hold: 0.4 })] }, // it all goes down into the womb of her, and she bows down over that
      { from: 44, to: 88, does: [...boils(0.18), ...rears(0.06, 13, { to: 0.7, hold: 0.25 }), ...reaches(9, { to: 0.75, hold: 0.25 }), ...leans(0, 0, 6, { from: 0.3, hold: 0.1 }), { bones: /^(belly|womb)$/, turn: [8, 0, 10], side: 'own', beats: 1.5 }] },
    ],
    stagger: [{ from: 0, to: 34, does: [...leans(-6, 0, 9, { hold: 0.25 }), streams(0, 0, -4, { hold: 0.2 }), ...[1, 2, 7].flatMap((k) => gapes(k, 24, { from: 0.05, to: 0.8 })), ...splays(12)] }],
    speak: [{ from: 0, to: 120, does: [ // the words come out of one mouth and then another, and all of her is the chest of it
      { bones: /^top$/, turn: [-4, 3, 4], side: 'own', beats: 2 },
      { bones: /^mid$/, turn: [-3, 2, 3], side: 'own', beats: 2, from: 0.06 },
      { bones: /^lobe[1-7]$/, turn: [0, 0, 0], size: [0.1, 0.08, 0.1], side: 'own', beats: 4, from: 0.04 },
      { bones: /^horn[LR]\d$/, turn: [0, 0, 2.5], side: 'own', beats: 2, from: 0.12 },
      { bones: /^lip\d$/, turn: [-8, 0, 0], side: 'own', beats: 6 },
    ] }],
    arrive: [
      { from: 8, to: 130, does: [...leans(5, 7, 9, { beats: 1 }), ...boils(0.24, { from: 0.1 }), streams(0, 0, 4, { beats: 1, from: 0.1 })] }, // "the dark over the trees leans", before the first hoof of it is down
      { from: 140, to: 200, does: [{ bones: /^lobe/, turn: [5, 0, 0], size: [0.14, -0.1, 0.14], side: 'own', beats: 2 }, ...splays(14, { beats: 1.5 }), ...turnsOver(0.6), ...leans(6, 0, 0, { beats: 1 })] }, // what came down goes on through her
      { from: 196, to: 300, does: [...bleats(1, 28, { to: 0.5 }, 7), ...bleats(7, 28, { from: 0.18, to: 0.65 }, 7), ...bleats(2, 28, { from: 0.32, to: 0.8 }, 7), ...bleats(6, 26, { from: 0.42, to: 0.9 }, 7), ...bleats(4, 26, { from: 0.5 }, 7), ...leans(-6, -8, 7, { beats: 1 }), ...boils(0.22)] }, // and her name is cried, by all the mouths she has
      { from: 290, to: 370, does: [...leans(-6, 9, -6, { hold: 0.2 }), streams(0, 0, -4, { from: 0.1 }), ...turnsOver(0.6), { bones: /^low$/, turn: [0, 0, 0], move: [0, 0.018, 0], side: 'own', hold: 0.3 }] },
    ],
    phase: [
      { from: 0, to: 62, does: [ // all of them cry out, and one after another they stop
        ...bleats(1, 26, { to: 0.5 }, 4), ...bleats(6, 26, { to: 0.6 }, 5), ...bleats(2, 26, { to: 0.72 }, 6), ...bleats(4, 26, { to: 0.8 }, 6), ...bleats(7, 26, { to: 0.98 }, 8), ...leans(-7, 0, 6, { hold: 0.2 }), ...boils(0.2),
      ] },
      { from: 62, to: 134, does: [...turnsOver(1.1, { beats: 3 }), { bones: /^low$/, turn: [0, 2, 4], move: [0.014, 0, 0], side: 'own', beats: 3 }, ...churns(0.2, 3), ...splays(8, { beats: 3 })] }, // and in the quiet the thousand turn over all at once
      { from: 134, to: 155, does: [{ bones: /^lobe/, turn: [0, 0, 0], size: [0.12, -0.1, 0.12], side: 'own', beats: 1 }, ...splays(14, { hold: 0.1 })] },
    ],
    death: [
      { from: 0, to: 58, does: [...bleats(1, 30, { to: 0.7 }, 5), ...bleats(7, 28, { from: 0.1, to: 0.85 }, 5), ...bleats(2, 28, { from: 0.25 }, 5), ...leans(0, 8, 11, { beats: 1 })] },
      { from: 40, to: 240, does: [ // what held her up goes out of her, lobe by lobe, and the horns of her are cloud again, and lie down
        { bones: /^lobe[0-4]$/, turn: [0, 0, 0], size: [-0.28, -0.3, -0.28], side: 'own', hold: 0.8 },
        { bones: /^lobe([5-9]|1[01])$/, turn: [0, 0, 0], size: [0.12, -0.3, 0.12], side: 'own', hold: 0.8, from: 0.02 },
        { bones: /^hornL\d$/, turn: [3, 0, -7], side: 'own', hold: 0.8, late: 0.01 },
        { bones: /^hornR\d$/, turn: [5, 0, 5], side: 'own', hold: 0.8, from: 0.03, late: 0.01 },
      ] },
    ],
  },
  casts: {
    much: 1, step: 0,
    poses: {
      // The breath is drawn in from the ground up; it goes out by all her mouths, and she sinks as it goes.
      cry: [
        { at: 0.75, up: 0.02, lean: -7, swell: 0.15 },
        { at: 1, up: 0.02, lean: -5, swell: 0.15, shake: 0.6 },
        { at: 1.3, up: -0.02, lean: 6, tilt: 3, swell: 0, shake: 1.8 },
        { at: 2, up: -0.045, lean: 8, tilt: -3, swell: -0.09, shake: 1.6 },
        { at: 2.4, up: -0.03, lean: 3, swell: -0.02 },
      ],
    },
    blows: {
      shub_birth: [{ at: 0.4, up: 0.008, lean: -3, swell: 0.05 }, { at: 0.85, up: -0.03, lean: 4, swell: 0.02, shake: 0.8 }, { at: 1, up: -0.05, lean: 5, swell: -0.02, shake: 1.4 }, { at: 2.2, up: -0.02, lean: 1, swell: -0.03 }, { at: 2.6, up: 0.01, lean: -3, swell: 0.04 }], // it is borne down, and she is the lighter for it
      summon: [{ at: 0.35, up: -0.025, lean: 4, swell: 0.02 }, { at: 0.9, up: 0.025, lean: -8, turn: 6, swell: 0.1 }, { at: 2, up: 0.02, lean: -7, turn: -6, swell: 0.05, shake: 1.6 }, { at: 2.5, up: -0.015, lean: 3, swell: -0.02 }], // she stands up to call them
      shub_musk: [{ at: 0.9, up: 0.02, lean: -6, swell: 0.14 }, { at: 1, up: 0.02, lean: -5, swell: 0.13, shake: 0.6 }, { at: 2.2, up: -0.03, lean: 4, tilt: 4, swell: -0.07 }, { at: 2.6, up: -0.02, lean: 2, tilt: 0, swell: -0.04 }], // squeezed out of her as out of a bladder
      shub_roots: [{ at: 0.5, up: 0.012, lean: -4, swell: 0.05 }, { at: 0.9, up: -0.04, lean: 3, swell: 0, shake: 1 }, { at: 1, up: -0.055, lean: 4, swell: -0.03, shake: 2 }, { at: 2.3, up: -0.035, lean: 2, shake: 0.6 }, { at: 2.7, up: -0.01, swell: 0.03 }],
      shub_young: [{ at: 0.3, up: 0.01, swell: 0.05 }, { at: 0.8, up: -0.03, tilt: 4, swell: 0.02, shake: 1 }, { at: 1, up: -0.045, tilt: -3, swell: -0.03, shake: 1.6 }, { at: 2.3, up: 0.012, tilt: 2, swell: -0.03 }], // (four, and four times she gives)
      shub_womb: [{ at: 0.7, up: 0.02, lean: -6, swell: 0.1 }, { at: 1, up: 0.03, lean: -8, turn: 7, tilt: 3, swell: 0.2, shake: 0.5 }, { at: 1.35, up: -0.04, lean: 4, turn: -8, tilt: -5, swell: -0.06, shake: 0.8 }, { at: 1.7, up: 0.025, lean: -7, turn: 7, tilt: 4, swell: 0.18, shake: 0.6 }, { at: 2, up: -0.03, lean: 4, turn: -5, tilt: 0, swell: 0, shake: 1 }], // she draws, and draws again: the breath of the wood goes in
    },
  },
  hurt: { // a cloud has nothing to hurt: it opens about the blade and boils up from there. But under it is a goat's leg, and in it is a mother
    guard: 0, pain: 0.8, give: 1.2, clip: 0.25, slow: 0.65,
    knock: { far: 0.01, hz: 0.8, damp: 0.35, tilt: 3 },
    dent: { bones: /^(low|mid|top|belly|womb|lobe\d+|bank\d[a-d])$/, push: 0.05, girth: 0.16, reach: 0.22, speed: 1, hz: 1.2, damp: 0.22 },
    shy: [{ bones: /^hang\d+[abc]$/, deg: 8, reach: 0.2 }],
    light: [{ at: /^(horns|vapour|ropes|roots)$/, share: 0.25 }],
    own: [
      { at: /^cloud$/, over: 1, does: [...leans(-5, 0, 0, { toward: true, to: 0.7, hold: 0.45 }), ...boils(0.25, { from: 0.14 })] }, // it gives, and from under the place the whole of her boils up
      { at: /^vapour$/, over: 1, does: [ // there was nothing there: it shuts again behind the blade
        { bones: /^bank\d[a-d]$/, turn: [0, 24, 0], hold: 0.4 },
        { bones: /^lobe[0-7]$/, turn: [0, 0, 0], size: [-0.45, -0.3, -0.45], side: 'own', to: 0.45, hold: 0.3 },
        { bones: /^lobe[0-7]$/, turn: [0, 0, 0], size: [0.24, 0.2, 0.24], side: 'own', from: 0.4 }, ...leans(7, 0, 0, { along: true, to: 0.5, hold: 0.2 }), ...leans(-7, 0, 0, { along: true, from: 0.4, hold: 0.2 }),
      ] },
      { at: /^horns$/, over: 1, does: [{ bones: /^horn[LR]\d$/, turn: [-18, 0, 0], along: true, side: 'own', hold: 0.35, late: 0.05, to: 0.8 }, { bones: /^(mid|top)$/, turn: [-9, 9, 0], along: true, hold: 0.4, late: 0.04 }, ...boils(0.14, { from: 0.1 })] }, // they are torn aside as smoke is, and curl up again
      { at: /^mouths$/, over: 0.95, does: [ // that side of her cries out at once; the others take it up after
        { bones: /^mid$/, turn: [-3, 4, 0], along: true, hold: 0.4 },
        { bones: /^top$/, turn: [-5, 7, 0], along: true, hold: 0.4 },
        ...bleats(1, 34, { to: 0.75, hold: 0.55 }), ...bleats(7, 30, { from: 0.16, to: 0.85 }), ...bleats(2, 30, { from: 0.28, to: 0.92 }), ...bleats(3, 30, { from: 0.36 }), ...bleats(6, 30, { from: 0.4 }), ...bleats(4, 30, { from: 0.48 }), ...bleats(5, 30, { from: 0.44 }),
      ] },
      { at: /^belly$/, over: 1.05, does: [ // the bag of it is swung away under her, and she is heaved up off it on all her legs
        { bones: /^belly$/, turn: [18, 0, 0], along: true, hold: 0.3, to: 0.6 },
        { bones: /^womb$/, turn: [12, 0, 0], along: true, hold: 0.25, from: 0.06, to: 0.7 },
        { bones: /^low$/, turn: [0, 0, 0], move: [0, 0.065, -0.02], side: 'own', hold: 0.45 },
        ...leans(10, 0, 0, { toward: true, from: 0.06, hold: 0.4 }),
        ...turnsOver(0.8, { from: 0.1 }),
      ] },
      { at: /^womb$/, over: 1.2, does: [ // "the All-Mother": she goes down over it, and her roots and her ropes close about it
        { bones: /^low$/, turn: [0, 0, 0], move: [0, -0.05, 0], side: 'own', hold: 0.55 },
        ...splays(-10, { hold: 0.5, from: 0.05 }),
        ...bleats(1, 34, { from: 0.1 }, 8), ...bleats(2, 32, { from: 0.14 }, 8), ...bleats(7, 32, { from: 0.06 }, 8),
        { bones: /^(rope1_\d+)$/, turn: [0, 7, 0], side: 'own', hold: 0.45, from: 0.1 }, { bones: /^rope0_\d+$/, turn: [0, -7, 0], side: 'own', hold: 0.45, from: 0.14 },
      ] },
      { at: /^ropes$/, over: 1, does: [{ bones: /^rope\d_([3-9]|1[01])$/, turn: [0, 9, 0], hold: 0.4, late: 0.02, to: 0.75 }, ...leans(0, 0, 4, { side: 'far', hold: 0.3 })] }, // it writhes; she does not care
      { at: /^roots$/, over: 0.9, does: [...splays(17, { beats: 2 })] }, // they knock together as boughs do
      { at: /^leg_\d$/, over: 0.95, does: [ // the leg gives, and the weight of her comes down on that side
        { bones: /^lobe/, turn: [0, 0, 0], size: [-0.16, 0.1, -0.16], side: 'own', beats: 2, to: 0.26 }, // (a shudder first, through all of her)
        { bones: /^low$/, turn: [9, 0, 0], move: [0, -0.055, 0.035], side: 'own', toward: true, hold: 0.45 },
        ...splays(16, { hold: 0.5 }),
        { bones: /^(mid|top)$/, turn: [9, 0, 0], side: 'own', toward: true, hold: 0.4, from: 0.08 },
        { bones: /^lobe/, turn: [0, 0, 0], size: [0.1, -0.08, 0.1], side: 'own', beats: 2, from: 0.2 },
        ...gapes(1, 26, { from: 0.04, to: 0.7 }), ...gapes(2, 24, { from: 0.14, to: 0.8 }), ...gapes(7, 24, { from: 0.1, to: 0.78 }),
      ] },
      { at: /^hoof_\d$/, over: 0.95, does: [ // the hoof rings: she comes down hard on all the others, and it goes up through her and out at the top
        { bones: /^(mid|top)$/, turn: [-11, 0, 0], side: 'own', toward: true, hold: 0.4, to: 0.8 }, // she shies from it as a goat does, the whole heap of her leant away over the far legs...
        { bones: /^(top|belly)$/, turn: [-5, 0, 0], move: [0, 0.03, -0.015], side: 'own', toward: true, hold: 0.3, to: 0.55 }, // (not the trunk of her: her ropes hang from it, and would be jerked up off the ground and thrown down)
        { bones: /^low$/, turn: [-4, 0, 0], move: [0, 0.02, -0.03], side: 'own', toward: true, to: 0.7, hold: 0.35 }, { bones: /^low$/, turn: [0, 0, 0], move: [0, -0.045, 0], side: 'own', from: 0.55, hold: 0.1 }, // ...and comes down hard on them again
        ...boils(0.11, { from: 0.4 }),
        ...bleats(2, 28, { from: 0.1, to: 0.7 }, 4),
      ] },
    ],
  },
  later: [{ from: 1, swells: [ // the cloud has come down: she breathes deeper, and quicker, and it is all about you
    { bones: /^(low|mid|top|belly|womb)$/, much: 0.055, every: 2.1, late: 0.13 },
    { bones: /^lobe\d+$/, much: 0.1, every: 2.1, late: 0.3 },
  ] }],
  habits: [
    { every: [0.6, 1.8], over: 1, until: 1, does: [...bleats(1, 26, { to: 0.6 }), ...bleats(2, 24, { from: 0.35 })] }, // one bleats, quite ordinary, and another answers it, further round
    { every: [1.2, 2.6], over: 1, until: 1, does: [...bleats(7, 26, { to: 0.6 }), ...bleats(4, 24, { from: 0.25, to: 0.8 }), ...bleats(6, 22, { from: 0.45 })] },
    { every: [0.8, 2], over: 1.4, from: 1, does: [...gapes(1, 26, { to: 0.7, hold: 0.6 }), ...gapes(7, 26, { from: 0.15, to: 0.85, hold: 0.6 }), ...gapes(2, 26, { from: 0.3, hold: 0.6 }), ...gapes(5, 26, { from: 0.2, hold: 0.6 })] }, // (when the cloud has come down they have stopped: they only open, one after another, and nothing is heard)
    { every: [0.8, 2], over: 1.5, from: 1, does: [...turnsOver(1.1, { beats: 2 }), ...churns(0.14, 2)] }, // and the young in her are never quiet now
    { every: [1, 2.4], over: 1.6, does: [1, 5, 3].flatMap((k) => [ // and one chews, as any goat will
      { bones: new RegExp(`^jaw${k}$`), turn: bowed(MOUTHS[k], -28), side: 'own' as const, hold: 0.75 },
      { bones: new RegExp(`^(jaw|chin)${k}$`), turn: [0, 9, 0] as const, side: 'own' as const, beats: 6 },
      { bones: new RegExp(`^jaw${k}$`), turn: bowed(MOUTHS[k], 6), side: 'own' as const, beats: 6, from: 0.04 },
    ]) },
    { every: [1, 2.4], over: 2, does: [...boils(0.24), ...leans(-5, 7, 8, { from: 0.35 }), streams(0, 0, 5, { from: 0.45 })] }, // she boils: it goes up through her, and out at the top
    { every: [1.6, 3.2], over: 1.5, until: 1, does: [...turnsOver(0.7), { bones: /^low$/, turn: [0, 0, 2], move: [0.012, -0.012, 0], side: 'own', beats: 1 }] }, // the thousand turn over
    { every: [2, 4], over: 1.5, does: [...lifts(1, 6, 3, { hold: 0.35 })] }, // a rope of hers feels about for who is there
  ],
};
