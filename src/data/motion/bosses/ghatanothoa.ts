/**
 * "Gargantuan, tentacled, proboscidian, octopus-eyed, semi-amorphous, plastic": it goes as a slug goes, and the end of its trunk feels
 * the air.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import type { Motion, MotionAdd, MotionHurt, MotionStroke } from '../motionTypes';

const HEAP = /^(mass[12]|crown)$/;
const TOP = /^(mass2|crown)$/;
const FLESH = /^(mass\d|crown|swell[LR]\d)$/;
const TRUNK = /^trunk_\d+$/;
const TRUNK_END = /^trunk_(9|1\d)$/;
const NONE = [0, 0, 0] as const;

type More = Partial<MotionStroke>;

/** The hill of it leant over: the mass that bears its face, and what is heaped on that half as much again, a little after. */
const leans = ([x, y, z]: MotionStroke['turn'], more: More = {}): readonly MotionStroke[] => [
  { ...more, bones: /^mass1$/, turn: [x, y, z], side: 'own' },
  { late: 0.05, ...more, from: (more.from ?? 0) + 0.03, to: (more.to ?? 1) + (more.beats ? 0.03 : 0), bones: TOP, turn: [0.45 * x, 0.45 * y, 0.45 * z], side: 'own' },
];

/** Its lids: down over an eye, or (less than nought) drawn back from it. `whose`: L, M or R, or some of them. */
const lids = (whose: string, deg: number, more: More = {}): readonly MotionStroke[] => [
  { hold: 0.55, ...more, bones: new RegExp(`^lid[${whose}]$`), turn: [deg, 0, 0], side: 'own' },
  { hold: 0.55, ...more, bones: new RegExp(`^low[${whose}]$`), turn: [-0.5 * deg, 0, 0], side: 'own' },
];

/** An eye rolled in its lids: down, and to its left. */
const looks = (whose: string, down: number, left: number, more: More = {}): MotionStroke =>
  ({ hold: 0.5, ...more, bones: new RegExp(`^eye[${whose}]$`), turn: [down, left, 0], side: 'own' });

/** The jelly of it is squeezed flat and wide, and drawn up high and narrow again. */
const slops = (by: number, beats: number, more: More = {}): MotionStroke =>
  ({ ...more, bones: FLESH, turn: NONE, size: [by, -by, by], beats, side: 'own', late: 0.05 });

/** The sixteen arms strewn about him, and how far round each lies from straight ahead, degrees to its left. */
const ARMS: Readonly<Record<string, number>> = {
  rootL1: 12, rootL2: 34, skirtL1: 55, skirtL2: 80, skirtL3: 100, skirtL4: 123, skirtL5: 148, skirtL6: 167,
  rootR1: -11, rootR2: -35, skirtR1: -55, skirtR2: -79, skirtR3: -102, skirtR4: -122, skirtR5: -148, skirtR6: -168,
};

/** Arms of it lifted off the ground, `deg` at each of their joints from `first` to `last`: each the way it lies, over its own root. */
const lifts = (which: (round: number, arm: string) => boolean, deg: number, more: More = {}, first = 1, last = 5): readonly MotionStroke[] =>
  Object.entries(ARMS).filter(([arm, round]) => which(round, arm)).map(([arm, round]) => {
    const [x, z] = [-deg * Math.cos((round * Math.PI) / 180), deg * Math.sin((round * Math.PI) / 180)];
    return { late: 0.01, ...more, bones: new RegExp(`^${arm}_[${first}-${last}]$`), turn: [x, 0, z], side: 'own' };
  });

/** How far one arm lies round him from another, degrees. */
const apart = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);

/**
 * Too vast to be driven: the hill of it is rocked away from the blow and heaves back over it, the jelly shivers outward from the place, and the
 * tentacles beside that shrink. By `feels` the trunk goes to the place: coiled before its face as it is at first it is only put out from there, reared it bows
 * down to whatever side it was struck on. `guards`: how it is laid over its eyes; `flung`: how it goes when it is struck itself.
 * `draws`: how much of its own shrinking a struck limb is let do: more, and the trunk is drawn through the hill of it.
 */
const struck = (draws: number, feels: readonly MotionStroke[], guards: readonly MotionStroke[], flung: readonly MotionStroke[]): MotionHurt => ({
  guard: 0, pain: 0.8, give: 1.6, draws, slow: 0.62, clip: 0.6,
  dent: { bones: /^(body|mass\d|crown|swell[LR]\d|face)$/, push: 0.024, girth: 0.1, reach: 0.24, speed: 0.8, hz: 1.5, damp: 0.13, size: 0.6 },
  shy: [{ bones: /^(root|skirt)[LR]\d_[1-7]$/, deg: 8, reach: 0.2 }],
  own: [
    { at: /^(mass|body)$/, over: 1.35, does: [
      ...leans([-10, 0, 0], { along: true, to: 0.6, hold: 0.35 }),
      ...leans([6, 0, 0], { along: true, from: 0.42, to: 1.1, hold: 0.25 }),
      slops(0.13, 2, { from: 0.05 }),
      ...feels,
    ] },
    { at: /^face$/, over: 1.35, does: [ // all its eyes are screwed shut, and the hill of its brow comes down over them
      ...lids('LMR', 34, { to: 0.8, hold: 0.7 }),
      ...leans([-9, 0, 0], { along: true, to: 0.4, hold: 0.2 }),
      ...leans([9, 0, 0], { from: 0.2, to: 1.05, hold: 0.45 }), // and it bows them down out of the way
      ...guards,
    ] },
    ...['L', 'M', 'R'].map((eye, i) => ({ at: new RegExp(`^eye${eye}$`), over: 1.4, does: [ // the one is shut hard on it; the others start open, and roll round to that side
      ...lids(eye, 42, { to: 0.95, hold: 0.8 }),
      ...lids('LMR'.replace(eye, ''), -26, { from: 0.03, to: 0.85, hold: 0.6 }),
      looks('LMR'.replace(eye, ''), 6, 16 * (1 - i), { from: 0.1, to: 0.85 }),
      ...leans([-4, -7 * (1 - i), 9 * (1 - i)], { to: 0.85, hold: 0.45 }),
      ...guards,
    ] })),
    // (The hill and what it bears are of its trunk too, as regions go: they answer above.)
    { at: /^trunk$/, not: /^(mass|body|face|eye[LMR])$/, over: 1.2, does: [ // that it feels: it is flung up out of the way, the mouth of it gapes, and all three eyes start open
      ...flung,
      { bones: /^lip$/, turn: NONE, size: [0.45, 0.1, 0.45], to: 0.7, hold: 0.5, side: 'own' },
      ...lids('LMR', -30, { to: 0.7 }),
      ...leans([-7, 0, 0], { along: true, to: 0.7, hold: 0.4 }),
    ] },
    // One of so many: that is snatched up off the ground and rolled in on itself like a burnt leaf, those on both sides of it start up after it, and the hill goes over away from there.
    ...Object.entries(ARMS).map(([arm, round]) => ({ at: new RegExp(`^${arm}$`), over: 0.66, does: [
      ...lifts((_, one) => one === arm, 20, { to: 0.85, hold: 0.55 }, 1, 3),
      ...lifts((_, one) => one === arm, 10, { to: 0.9, hold: 0.5, late: 0.02 }, 4, 7),
      ...lifts((other, one) => one !== arm && apart(other, round) < 30, 7, { from: 0.06, to: 0.6, hold: 0.2 }, 1, 6),
      ...leans([-11, 0, 0], { toward: true, hold: 0.25 }),
      slops(0.08, 1.5, { from: 0.05 }),
      looks('LMR', 9, Math.abs(round) < 110 ? round * 0.16 : 0, { from: 0.08, to: 0.8 }),
    ] })),
  ],
});

/** The trunk bent, a little at each joint. */
const bends = (turn: MotionStroke['turn'], more: More = {}): MotionStroke => ({ late: 0.008, ...more, bones: TRUNK, turn, side: 'own' });

/** It fills itself, or (less than nought) lets that go. */
const fills = (by: number, more: More = {}): MotionStroke => ({ late: 0.03, ...more, bones: FLESH, turn: NONE, size: [by, 0.8 * by, by], side: 'own' });

/** After a blow: all of it slumps ahead, slops over its skirt and comes up again, the trunk last. */
const spent = (from: number, to: number, side = 1): MotionAdd => ({ from, to, does: [
  ...leans([7.5, 0, 5 * side], { to: 0.6, hold: 0.3 }),
  ...leans([-5, 0, -3 * side], { from: 0.45, to: 0.92 }),
  slops(0.13, 1.5, { to: 0.85 }),
  bends([-3, 0.6 * side, 0], { to: 0.6, hold: 0.35 }), // (borne up as the hill goes down)
  bends([1.5, 0, -0.6], { from: 0.42, to: 1 }), // (and let down again before it is over its eyes)
] });

/** It waddles: the weight is thrown over to one side and to the other, and the trunk swings after it. */
const waddles = (to: number, much: number, hangs = 0): readonly MotionAdd[] => [{ from: 0, to, round: true, does: [
  ...leans([0, 0, 4 * much], { from: 0.07, to: 1.07, beats: 1, late: 0.045 }),
  ...leans([0, 3 * much, 0], { from: 0.82, to: 1.82, beats: 1, late: 0.045 }),
  ...leans([2 * much, 0, 0], { from: 0.3, to: 1.3, beats: 2, late: 0.045 }),
  bends([0, 0.7 * much, 0.6 * much], { from: 0.25, to: 1.25, beats: 1, late: 0.012 }),
  bends([0, 0, -hangs]),
] }];

/** Lava: it fills itself, and wrings that down into the rock, the mouth of its trunk held to it. */
const wrings = (trunk: MotionStroke['turn']): readonly MotionAdd[] => [
  { from: 0, to: 30, does: [fills(0.2, { to: 0.9, hold: 0.4 }), ...leans([-12, 0, 0], { to: 0.88, hold: 0.35 }), bends([-0.2, -2.2, 0], { to: 0.8 })] },
  { from: 24, to: 63, does: [...leans([11, 0, 0], { hold: 0.55, to: 0.88 }), ...leans([0, 10, 0], { beats: 2, to: 0.9 }), fills(-0.1, { hold: 0.5 }), bends(trunk, { hold: 0.5, to: 0.85 })] },
  spent(82, 127, -1),
];

const ADDS: Motion['adds'] = {
  walk: waddles(222, 1, 0.35), // (what of it hangs before its face is let down out of its eyes as it goes)
  'walk@1': waddles(222, 1),
  turn: [{ from: 0, to: 216, round: true, does: [...leans([1.5, 0, 4], { beats: 2 }), bends([0, 0.6, 0], { beats: 1, late: 0.012 })] }],
  run: waddles(150, 1.2, 0.35),
  'run@1': waddles(150, 1.2),
  // Stare: it draws itself up slowly while the lids sink; then not a thing of it moves; and it sinks down out of that.
  ghatan_stare: [
    { from: 0, to: 38, does: [...leans([-9.5, 0, 0], { hold: 0.35, to: 0.85 }), fills(0.12, { hold: 0.35, to: 0.85 })] },
    { from: 6, to: 92, loose: true, does: [ // (what hangs before its eyes is laid aside from them, every arm is stretched out stiff, and the three of them come on at you)
      bends([-1.2, -3.2, 0], { to: 0.95, hold: 0.5 }), ...lifts(() => true, 5, { from: 0.1, hold: 0.5 }, 1, 3), ...lids('LMR', -30, { from: 0.3, to: 0.85, hold: 0.7 }), ...leans([9, 0, 0], { from: 0.34, to: 0.95, hold: 0.45 }),
    ] },
    spent(76, 108),
  ],
  // Tremor: heaved up on the one side, then on the other, and dropped: the jelly of it goes on down, and up.
  ghatan_tremor: [
    { from: 0, to: 40, does: [...leans([-4, 0, -13], { to: 0.55 }), ...leans([-4, 0, 13], { from: 0.4, to: 0.95 }), fills(0.1, { to: 0.9, hold: 0.4 }), bends([-1.2, -1.6, 0], { to: 0.88, hold: 0.4 })] },
    { from: 2, to: 70, loose: true, does: [...lifts((round) => round > 0, 13, { to: 0.62, hold: 0.25 }), ...lifts((round) => round < 0, 13, { from: 0.36, hold: 0.3 })] }, // (the arms of that side are torn up off the rock with it, and then those of the other)
    { from: 36, to: 63, does: [slops(0.18, 1, { to: 0.9 }), ...leans([9.5, 0, 0], { to: 0.85 }), bends([2.5, 0, 0], { to: 0.6 })] },
    spent(82, 122),
  ],
  ghatan_lava: wrings([0, 0, -3]),
  'ghatan_lava@1': wrings([2, 0, 0]),
  // Rise: it hauls at its arms, first of the one side, then of the other, and thrusts them down with all of it bowed over them.
  ghatan_rise: [
    { from: 0, to: 26, does: [...leans([-9.5, 0, 7.5], { to: 0.6 }), ...leans([-7.5, 0, -7.5], { from: 0.35, to: 0.9 })] },
    { from: 22, to: 63, does: [...leans([11.5, 0, 0], { to: 0.88, hold: 0.55 }), ...leans([5, 0, 0], { beats: 3, from: 0.3, to: 0.92, late: 0.03 }), bends([3.5, 0, 0], { to: 0.88, hold: 0.5 })] },
    spent(82, 123),
  ],
  // Vents: wound round to the one side, and slammed down out of that, the trunk cracked like a whip.
  ghatan_vents: [
    { from: 0, to: 28, does: [...leans([-7.5, 11.5, -5.5], { to: 0.88, hold: 0.35 }), bends([-2.5, 1.5, 0], { to: 0.85, hold: 0.3 })] },
    { from: 25, to: 63, does: [...leans([11.5, -5.5, 2], { to: 0.8, hold: 0.25 }), slops(0.17, 1.5, { from: 0.05, to: 0.9 }), bends([4, 0, 0], { to: 0.5, hold: 0.2 })] },
    spent(82, 121, -1),
  ],
  ghatan_tentacles: [spent(126, 158)],
  ghatan_crush: [spent(116, 158, -1)],
  ghatan_roar: [spent(75, 102)],
  stagger: [{ from: 0, to: 34, does: [...leans([-13.5, 7.5, 9.5], { to: 0.5, hold: 0.2 }), ...leans([9.5, -4, -7.5], { from: 0.32, to: 0.85 }), slops(0.17, 1.5, { from: 0.3, to: 0.85 })] }],
  // Risen, it settles its weight, first over the one side of its skirt and then the other, and its trunk goes round to find who is there.
  arrive: [
    { from: 200, to: 330, does: [...leans([-5.5, 0, 5.5], { to: 0.5 }), ...leans([5.5, 0, -5.5], { from: 0.4, to: 0.85 }), slops(0.1, 2, { to: 0.9 })] },
    { from: 312, to: 468, does: [
      ...leans([0, 4, 7.5], { beats: 1, to: 0.85, late: 0.05 }),
      ...leans([-5.5, 0, 0], { from: 0.35, to: 0.86 }),
      slops(0.11, 2, { to: 0.88 }),
      bends([-0.8, -1.5, -0.8], { to: 0.82, hold: 0.4 }),
      { bones: TRUNK_END, turn: [0, 4, 0], beats: 2, side: 'own', from: 0.1, to: 0.8, late: 0.01 },
      looks('L', 4, 14, { from: 0.3, to: 0.6 }), looks('R', 4, -14, { from: 0.42, to: 0.72 }), looks('M', 8, 9, { from: 0.55, to: 0.9 }),
    ] },
  ],
  // What held it up goes out of it: it runs down over its skirt, and quivers a while.
  death: [
    { from: 8, to: 260, does: [{ bones: TOP, turn: [7, 0, -4], side: 'own', hold: 0.88, late: 0.01 }] },
    { from: 40, to: 130, does: [slops(0.14, 2.5, { to: 0.9 })] },
  ],
};

/** Coiled before its face. */
const COILED = struck(
  0.4,
  [{ bones: TRUNK, turn: [0, -1.6, -0.9], side: 'own', from: 0.12, to: 0.85, hold: 0.4, late: 0.008 }],
  [{ bones: TRUNK, turn: [-0.7, 0, 1], side: 'own', from: 0.06, to: 0.9, hold: 0.5, late: 0.006 }],
  [{ bones: TRUNK, turn: [-1.6, -2.6, -5.5], side: 'own', to: 0.62, hold: 0.25, late: 0.006 }, { bones: TRUNK, turn: [-0.8, -1.8, -2.2], side: 'own', from: 0.35, to: 0.95, late: 0.006 }, { bones: TRUNK_END, turn: [0, 4, 3], side: 'own', beats: 2.5, from: 0.1, to: 0.8, late: 0.01 }],
);

/** Reared over it. */
const REARED = struck(
  0.5,
  [{ bones: TRUNK, turn: [3.4, 0, 0], toward: true, from: 0.12, to: 0.9, hold: 0.45, late: 0.008 }, { bones: TRUNK_END, turn: [0, 5, 0], beats: 1.5, side: 'own', from: 0.35, to: 0.85, late: 0.01 }],
  [{ bones: TRUNK, turn: [3.6, 0, 0], from: 0.05, to: 0.95, hold: 0.55, late: 0.008 }],
  [{ bones: TRUNK, turn: [1.2, 0, 0], along: true, to: 0.8, hold: 0.4, late: 0.008 }, { bones: TRUNK_END, turn: [0, 4, 4], side: 'own', beats: 2.5, from: 0.08, to: 0.9, late: 0.01 }],
);

export const MOTION: Motion = {
  ...MASS,
  rig: { hips: 'body', trunk: ['mass0', 'mass1', 'mass2'], limbs: /^(trunk_\d+|(root|skirt)[LR]\d_\d)$/ },
  strewn: /^(root|skirt)[LR]\d_\d$/,
  upheld: { bones: /^(trunk_\d+|lip)$/, clear: 0.07 }, // (clear of the arms that lie under it)
  sole: { of: /^(body|mass0)$/, lobes: 10, high: 0.3, far: 0.3, lift: 0.4 },
  surges: /^(body|mass\d|crown|swell[LR]\d|(root|skirt)[LR]\d_\d)$/,
  lean: { start: 0.24, pace: 2.6, most: 7 },
  waves: [
    { bones: HEAP, deg: 3.2, every: 2.4, late: 0.16, axes: [1, 0.7] },
    { bones: /^trunk_\d+$/, deg: 2.2, every: 2.4, late: 0.07, deeper: 1.05, still: 0.3 },
    { bones: /^root[LR]\d_[1-7]$/, deg: 2.2, every: 2.8, late: 0.12, axes: [1, 0.2], still: 0.4 },
    { bones: /^skirt[LR]\d_[1-7]$/, deg: 1.8, every: 3, late: 0.12, axes: [1, 0.2], still: 0.4 },
  ],
  swells: [{ bones: FLESH, much: 0.09, every: 2, late: 0.16 }],
  soft: [
    { bones: TOP, hz: 1.8, damp: 0.36, share: 0.22, most: 6 },
    { bones: /^trunk_([3-9]|1\d)$/, hz: 2.4, damp: 0.34, share: 0.2, most: 8 },
  ],
  wheels: 1.6, // the whole ring of his arms is taken up and strewn again as he comes round
  adds: ADDS,
  hurt: COILED,
  later: [{ from: 1, hurt: REARED }],
  habits: [ // The end of the trunk is raised and feels the air; the jelly of it is heaved over; each eye looks about for itself.
    { every: [3, 6], over: 2.2, does: [{ bones: TRUNK, turn: [-2.4, 0, 0], late: 0.02 }, { bones: TRUNK_END, turn: [0, 5, 0], beats: 1.5, late: 0.03 }] },
    { every: [5, 10], over: 2.2, does: [{ bones: HEAP, turn: [0, 2.5, 3], beats: 1, late: 0.12 }, slops(0.05, 1.5)] },
    { every: [3, 7], over: 1.1, does: [looks('L', 5, 15), ...lids('L', -12)] },
    { every: [3, 7], over: 1.1, does: [looks('R', 5, -15), ...lids('R', -12)] },
    { every: [4, 9], over: 1.3, does: [looks('M', 8, 10), ...lids('M', -12)] },
  ],
};
