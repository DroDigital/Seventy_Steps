/**
 * Bigger than a barn, on two dozen legs that are never all at once: the bulk rides over them, and the trunks go their own ways.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import { many, run } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion, MotionAdd, MotionWince } from '../motionTypes';

const EGG = /^(belly|waist|chest|crown)$/;
const [HIGH, LOW] = [/^trunk(L[024]|R[135])_[1-5]$/, /^trunk(L[135]|R[024])_[1-5]$/]; // of the trunks along each flank, those of the upper row and of the lower

/** Its trunks, and how far each points ahead of it (1) or behind (-1), and not out to its side. */
const TRUNKS: Readonly<Record<string, number>> = { L0: 0.87, L1: 0.4, L2: 0.1, L3: -0.3, L4: -0.5, L5: -0.92, R0: 0.84, R1: 0.48, R2: 0.2, R3: -0.3, R4: -0.5, R5: -0.9 };

/** The trunk that was struck is snatched up and in to it and rolled up from its tip, as an elephant's is, and let out again slowly. */
const rolledUp = ([trunk, ahead]: readonly [string, number]): MotionWince => {
  const [all, end] = [new RegExp(`^trunk${trunk}_[1-6]$`), new RegExp(`^trunk${trunk}_[4-7]$`)];
  const up = (deg: number): [number, number, number] => [-deg * ahead, 0, deg * Math.sqrt(1 - ahead * ahead)];
  return { at: new RegExp(`^trunk${trunk}$`), over: 1.5, does: [
    { bones: all, turn: up(8), to: 0.42, hold: 0.45 },
    { bones: all, turn: up(8), from: 0.12, hold: 0.3, late: 0.015 },
    { bones: end, turn: up(16), to: 0.45, hold: 0.45, late: 0.008 },
    { bones: end, turn: up(20), from: 0.14, hold: 0.35, late: 0.02 },
  ] };
};

/** The whole of it come down on its legs: they give, it slops over them and back, and the trunks are flung down after it and up again. */
const LANDED: MotionAdd['does'] = [
  { bones: /^hips$/, side: 'own', turn: [2, 0, 0], move: [0, -0.034, 0.006], to: 0.7, hold: 0.15 },
  { bones: EGG, side: 'own', turn: [2.8, 0, 1], late: 0.05, to: 0.6, hold: 0.15 },
  { bones: EGG, side: 'own', turn: [-1.8, 0, -1], from: 0.42, late: 0.05, to: 0.95, hold: 0.15 },
  { bones: /^trunk[LR]\d_[1-5]$/, side: 'pair', turn: [0, 0, -9], late: 0.03, to: 0.6 },
  { bones: /^trunk[LR]\d_[1-5]$/, side: 'pair', turn: [0, 0, 6], from: 0.4, late: 0.03, to: 0.88 },
];

export const MOTION: Motion = {
  ...MASS,
  rig: {
    hips: 'hips', trunk: ['belly', 'waist', 'chest'], head: 'face',
    legs: many('sole#', 'thigh#', 'sole#', run(20), (k) => (k <= 6 || (k >= 12 && k <= 15) ? 1 : -1)), // (the outer ring is counted round from in front by its left, and so is the inner one)
    limbs: /^((trunk|maw)[LR]\d(_\d)?|rope\d_\d)$/,
  },
  steps: { turn: { hips: 0.12, chest: 0.04, feet: 0.4 }, stride: [0.75, 1.3] },
  carriage: { hips: 2, chest: 2, list: 4.4, sway: 0.022, bob: 0.015, arms: 0, elbow: 0 },
  lean: { start: 0.22, pace: 2, most: 6 },
  gaze: { chest: 0.3, yaw: 40, up: 8, down: 20, hz: 2.2 }, // (2027-01-02: its face goes before it as it comes round, and did not: it was half a second in coming)
  waves: [{ bones: /^(belly|waist|chest)$/, deg: 3.2, every: 3.6, late: 0.14, axes: [0.75, 1] }],
  swells: [{ bones: EGG, much: 0.045, every: 2.7, late: 0.18 }],
  soft: [
    { bones: EGG, hz: 1.7, damp: 0.24, share: 0.22, most: 5 },
    { bones: /^trunk[LR]\d_[2-7]$/, hz: 2, damp: 0.3, share: 0.34, most: 11 },
  ],
  adds: {
    // Its bulk is slung to its right with them before the ropes go, and rolls after them to its left when they have gone by.
    dunwich_ropes: [
      { from: 2, to: 52, does: [
        { bones: /^hips$/, side: 'own', turn: [-2, -6, 4], move: [-0.03, -0.022, -0.012] },
        { bones: EGG, side: 'own', turn: [-1.2, -2.8, 2], late: 0.06 },
      ] },
      { from: 56, to: 102, does: [
        { bones: /^hips$/, side: 'own', turn: [2, 6, -4], move: [0.032, -0.02, 0.012], to: 0.9 },
        { bones: EGG, side: 'own', turn: [1.5, 3, -2.2], late: 0.05, to: 0.85 },
      ] },
    ],
    // Its foremost legs have the whole of it to lift: it leans back off them, and comes down on them with a shudder.
    dunwich_tread: [
      { from: 2, to: 47, does: [
        { bones: /^hips$/, side: 'own', turn: [-8, 0, 0], move: [0, 0.02, -0.04] },
        { bones: EGG, side: 'own', turn: [-3, 0, 0], late: 0.05 },
        { bones: /^trunk[LR]\d_[1-5]$/, side: 'pair', turn: [0, 9, 4], late: 0.02, hold: 0.4 }, // (and every trunk is laid back out of the way of them)
        { bones: /^jaw$/, side: 'own', turn: [14, 0, 0], from: 0.2, hold: 0.4 },
      ] },
      { from: 50, to: 67, does: [{ bones: EGG, side: 'own', turn: [3, 0, 0], late: 0.06, to: 0.8 }] },
    ],
    dunwich_crash: [
      { from: 98, to: 153, does: LANDED },
      // As long as it bears down on you its trunks and its ropes stream and lash, and every mouth on them works.
      { from: 54, to: 110, loose: true, does: [
        { bones: /^trunkL\d_[1-6]$/, turn: [7, 0, 5], side: 'own', beats: 3.5, late: 0.035, hold: 0.7 }, { bones: /^trunkR\d_[1-6]$/, turn: [7, 0, -5], side: 'own', beats: 3.5, from: 0.06, late: 0.035, hold: 0.7 },
        { bones: /^maw[LR]\d$/, turn: [14, 0, 0], side: 'own', beats: 5, hold: 0.7 }, { bones: /^jaw$/, turn: [7, 0, 0], beats: 3, hold: 0.7 },
        { bones: /^rope\d*[02468]_[1-3]$/, turn: [13, 0, 8], side: 'own', beats: 4, late: 0.05, hold: 0.7 }, { bones: /^rope\d*[13579]_[1-3]$/, turn: [-12, 0, 9], side: 'own', beats: 3.5, late: 0.05, hold: 0.7 },
      ] },
    ],
    dunwich_furrow: [{ from: 45, to: 97, does: LANDED }],
    // The breath for it blows it up and back; it is cried out with all of it, and every trunk stands out from it.
    dunwich_cry: [
      { from: 0, to: 30, does: [
        { bones: /^hips$/, side: 'own', turn: [-4, 0, 0], move: [0, 0.018, -0.016] },
        { bones: EGG, side: 'own', turn: [-2.6, 0, 0], late: 0.05 },
        { bones: LOW, side: 'pair', turn: [0, -4, -10], late: 0.03 }, { bones: HIGH, side: 'pair', turn: [0, -8, -6], late: 0.03 }, // (they all hang, drawn in about it...)
      ] },
      { from: 24, to: 76, does: [
        { bones: /^hips$/, side: 'own', turn: [5, 0, 0], move: [0, -0.03, 0.03], hold: 0.4 },
        { bones: EGG, side: 'own', turn: [2.4, 0, 0], late: 0.03, hold: 0.4 },
        { bones: EGG, side: 'own', turn: [0, 1.4, 1], beats: 5, hold: 0.5 },
        { bones: HIGH, side: 'pair', turn: [0, 0, 11], late: 0.02, hold: 0.45 }, // (...and go up on end with it, a crown of mouths about the face)
        { bones: LOW, side: 'pair', turn: [0, 0, 7], late: 0.03, hold: 0.45 },
      ] },
    ],
    // The reek is squeezed out of it as out of a bladder: down on its legs, and up with a heave.
    dunwich_foetor: [
      { from: 0, to: 42, does: [
        { bones: /^hips$/, side: 'own', turn: [4, 0, 0], move: [0, -0.075, 0.01] },
        { bones: EGG, side: 'own', turn: [3, 0, 0], late: 0.05 },
        { bones: /^trunk[LR]\d_[1-5]$/, side: 'pair', turn: [0, -8, -11], late: 0.02, hold: 0.4 }, // (its trunks wrapped round it, pressing)
        shaped({ gather: 0.7 }, { hold: 0.4 }),
      ] },
      { from: 34, to: 94, does: [
        { bones: /^hips$/, side: 'own', turn: [-5, 0, 0], move: [0, 0.022, -0.014], to: 0.8 },
        { bones: EGG, side: 'own', turn: [-2.6, 0, 0], late: 0.04, to: 0.8 },
        { bones: EGG, side: 'own', turn: [0, 1.2, 1.6], beats: 4, hold: 0.4 },
        { bones: /^trunk[LR]\d_[1-5]$/, side: 'pair', turn: [0, 7, 12], late: 0.03, to: 0.85 },
      ] },
    ],
    // It gathers itself back on its hind legs, goes at him, and is some time coming to a stand, all of it still going.
    dunwich_rush: [
      { from: 2, to: 48, does: [
        { bones: /^hips$/, side: 'own', turn: [-3, 0, 0], move: [0, -0.016, -0.02] },
        { bones: EGG, side: 'own', turn: [-2, 0, 0], late: 0.05 },
      ] },
      { from: 56, to: 97, does: [
        { bones: /^hips$/, side: 'own', turn: [2, 0, 0], move: [0, -0.026, 0.012], to: 0.75 },
        { bones: EGG, side: 'own', turn: [1.6, 0, 0], late: 0.05, to: 0.7 },
        { bones: EGG, side: 'own', turn: [-1.4, 0, 0], from: 0.55, late: 0.05, to: 0.95 },
      ] },
    ],
    // It leans out after what its mouths are put to, and hauls it in with its bulk.
    dunwich_suck: [
      { from: 2, to: 50, does: [
        { bones: /^hips$/, side: 'own', turn: [4, 0, 0], move: [0, -0.024, 0.026] },
        { bones: EGG, side: 'own', turn: [2, 0, 0], late: 0.05 },
      ] },
      { from: 52, to: 100, does: [
        { bones: /^hips$/, side: 'own', turn: [-6, 0, 0], move: [0, -0.01, -0.034], to: 0.9 },
        { bones: EGG, side: 'own', turn: [-2.4, 0, 0], late: 0.05, to: 0.9 },
        { bones: EGG, side: 'own', turn: [1.6, 0, 0], beats: 3, hold: 0.4 },
      ] },
    ],
    // What it says is wrung out of all of it.
    speak: [
      { from: 0, to: 34, does: [{ bones: EGG, side: 'own', turn: [-1.6, 1, 0], late: 0.06 }, { bones: /^hips$/, side: 'own', turn: [0, 0, 0], move: [0, 0.014, -0.006] }] },
      { from: 26, to: 60, does: [{ bones: EGG, side: 'own', turn: [1.8, -1, 0], late: 0.06, to: 0.85 }, { bones: /^hips$/, side: 'own', turn: [0, 0, 0], move: [0, -0.014, 0.008], to: 0.9 }] },
    ],
    // Its legs go under it, and all of it slumps after, the trunks last.
    stagger: [
      { from: 0, to: 26, does: [{ bones: /^trunk[LR]\d_[1-5]$/, side: 'pair', turn: [0, 0, 6], late: 0.04, hold: 0 }, { bones: /^(chest|crown)$/, side: 'own', turn: [-3, 0, 0] }] }, // (they are all thrown up first)
      { from: 10, to: 34, does: [{ bones: EGG, side: 'own', turn: [4, 0, 1.5], to: 0.85, late: 0.05 }, { bones: /^trunk[LR]\d_[1-5]$/, side: 'pair', turn: [0, -5, -9], late: 0.05, to: 0.8 }] },
    ],
  },
  hurt: {
    guard: 0, slow: 0.75, back: 0.75, give: 2, pain: 1.5, draws: 1.6, looks: 0.8, knock: { far: 0.03, hz: 1.9, damp: 0.3, tilt: 5, drop: 0.02 },
    dent: { bones: /^(belly|hips|waist|chest|crown)$/, push: 0.03, girth: 0.13, reach: 0.2, speed: 1.1, hz: 1.7, damp: 0.13, size: 0.45 },
    shy: [{ bones: /^(trunk|maw)[LR]\d/, deg: 10, reach: 0.55 }, { bones: /^rope\d_\d$/, deg: 18, reach: 0.45 }],
    own: [
      ...Object.entries(TRUNKS).map(rolledUp),
      { at: /^body$/, over: 1.3, does: [
        { bones: /^hips$/, turn: [0, 0, 0], move: [0, -0.034, 0], to: 0.5, hold: 0.15 },
        { bones: /^hips$/, turn: [0, 0, 0], move: [0, 0.014, 0], from: 0.36, to: 0.95, beats: 1, hold: 0.1 },
        { bones: /^jaw$/, turn: [18, 0, 0], from: 0.03, to: 0.8, hold: 0.45 },
        { bones: /^brow$/, turn: [9, 0, 0], to: 0.8, hold: 0.45 },
        { bones: LOW, turn: [0, 0, -7], side: 'pair', to: 0.6, late: 0.02 },
        { bones: HIGH, turn: [0, 0, 8], side: 'pair', from: 0.06, late: 0.025 },
        shaped({ spread: 0.5 }, { to: 0.42, hold: 0.15 }), // (so much jelly: it is driven out flat, and drawn up out of that)
        shaped({ gather: 0.6 }, { from: 0.34, to: 0.9, hold: 0.15 }),
      ] },
      { at: /^face$/, over: 1.4, does: [
        { bones: /^jaw$/, turn: [24, 0, 0], to: 0.8, hold: 0.55 },
        { bones: /^brow$/, turn: [14, 0, 0], to: 0.85, hold: 0.6 },
        { bones: /^(chest|crown)$/, turn: [-6, 0, 0], to: 0.5, hold: 0.3 },
        { bones: /^(chest|crown)$/, turn: [3, 0, 0], from: 0.35 },
        { bones: HIGH, turn: [0, -10, 9], side: 'pair', from: 0.03, to: 0.8, hold: 0.45, late: 0.015 },
      ] },
      // Two dozen legs, and it is not one to it which is cut. One of the foremost: it rears back off it with its face to the sky, and that side's foremost trunk is flung up.
      { at: /^leg(L[012]|R[01])$/, over: 1, does: [
        { bones: /^hips$/, turn: [-9, 0, 0], move: [0, 0.012, -0.05], to: 0.75, hold: 0.35 }, { bones: EGG, turn: [-4, 0, -1.5], late: 0.03, to: 0.8, hold: 0.35 },
        { bones: /^jaw$/, turn: [20, 0, 0], to: 0.8, hold: 0.45 }, { bones: /^trunk[LR][01]_[1-5]$/, turn: [-9, 0, 9], from: 0.03, hold: 0.4, late: 0.015 }, { bones: /^trunk[LR][2-5]_[1-5]$/, turn: [0, 0, -7], side: 'pair', from: 0.05, late: 0.02 },
      ] },
      // One at its side: the barn of it goes over on that side, the trunks there are put down to hold it, and those of the other side thrown up against its weight.
      { at: /^leg(R[47]|L[58])$/, over: 1.05, does: [
        { bones: /^hips$/, turn: [0, 0, -9], move: [0.03, -0.05, 0], to: 0.72, hold: 0.35 }, { bones: EGG, turn: [0, 0, -4], late: 0.03, to: 0.75, hold: 0.3 }, { bones: EGG, turn: [0, 0, 2.5], from: 0.6, late: 0.03 },
        { bones: /^trunk[LR]\d_[1-5]$/, turn: [0, 0, -12], from: 0.02, to: 0.85, hold: 0.45, late: 0.012 }, { bones: /^trunk[LR]\d_[1-5]$/, turn: [0, 0, 11], side: 'far', from: 0.04, to: 0.9, hold: 0.4, late: 0.015 },
      ] },
      // One of the hindmost: it sits down on it like a cow, all the trunks slung forward.
      { at: /^leg(L9|L10|R8)$/, over: 1.05, does: [
        { bones: /^hips$/, turn: [-7, 4, -3], move: [0, -0.06, -0.03], to: 0.75, hold: 0.35 }, { bones: EGG, turn: [3, 3, 0], from: 0.05, late: 0.04, to: 0.85, hold: 0.3 },
        { bones: /^trunk[LR]\d_[1-5]$/, turn: [0, -11, 0], side: 'pair', from: 0.03, to: 0.9, hold: 0.4, late: 0.015 }, { bones: /^face$/, turn: [0, 12, 0], from: 0.1, hold: 0.45 },
      ] },
      // And one of those under the middle of it: all of it comes down flat over the place like a hen on an egg, and the trunks go in under it to feel what is there.
      { at: /^leg(L[3467]|R[2356])$/, over: 1.05, does: [
        { bones: /^hips$/, turn: [0, 0, 0], move: [0, -0.085, 0], to: 0.75, hold: 0.4 }, { bones: EGG, turn: [4, 0, 0], toward: true, to: 0.8, hold: 0.35, late: 0.03 }, shaped({ spread: 0.55 }, { to: 0.7, hold: 0.35 }),
        { bones: LOW, turn: [0, -3, -14], side: 'pair', from: 0.06, hold: 0.45, late: 0.015 }, { bones: HIGH, turn: [0, 0, 5], side: 'pair', from: 0.06, late: 0.025 }, { bones: /^jaw$/, turn: [12, 0, 0], from: 0.1, to: 0.8, hold: 0.4 },
      ] },
      { at: /^trunk[LR]/, over: 1.4, does: [
        { bones: EGG, turn: [0, 0, 3.4], to: 0.7, late: 0.03 },
        { bones: /^hips$/, turn: [0, 0, 0], move: [-0.02, -0.01, 0], to: 0.7 },
        { bones: /^jaw$/, turn: [14, 0, 0], from: 0.06, to: 0.7, hold: 0.4 },
      ] },
      { at: /^ropes$/, over: 1, does: [
        { bones: EGG, turn: [0, 2.4, 1.8], beats: 3.5, hold: 0 },
        { bones: /^rope\d_\d$/, turn: [9, 0, 14], side: 'pair', beats: 1.5, late: 0.03 },
        { bones: /^brow$/, turn: [8, 0, 0], hold: 0.4 },
      ] },
    ],
  },
  habits: [ // The trunks of one side go up together; half a face works its mouth; the barn of it is heaved over on its other legs.
    { every: [2.5, 5.5], over: 1.8, does: [{ bones: /^trunk[LR]\d_[1-5]$/, turn: [-2, 0, 7], late: 0.03 }] },
    { every: [4, 8], over: 1.7, does: [{ bones: /^jaw$/, turn: [13, 0, 0], hold: 0.3 }, { bones: /^jaw$/, turn: [6, 0, 0], beats: 3 }, { bones: /^brow$/, turn: [7, 0, 0], hold: 0.5 }, { bones: /^face$/, turn: [0, 9, 7], beats: 1 }] },
    { every: [5, 10], over: 2.2, does: [{ bones: /^(belly|waist|chest)$/, turn: [0, 3, 5], beats: 1, late: 0.1 }] },
  ],
  // As it is brought lower it puffs harder, and no trunk of it is quiet.
  later: [
    {
      from: 1, swells: [{ bones: EGG, much: 0.052, every: 2.1, late: 0.18 }],
      waves: [{ bones: /^(belly|waist|chest)$/, deg: 3.8, every: 3, late: 0.14, axes: [0.75, 1] }, { bones: /^trunk[LR]\d_[1-6]$/, deg: 2.2, every: 2.6, late: 0.13 }],
    },
    {
      from: 2, swells: [{ bones: EGG, much: 0.06, every: 1.5, late: 0.18 }],
      waves: [{ bones: /^(belly|waist|chest)$/, deg: 4.4, every: 2.4, late: 0.14, axes: [0.75, 1] }, { bones: /^trunk[LR]\d_[1-6]$/, deg: 3.6, every: 1.8, late: 0.13 }],
    },
  ],
};
