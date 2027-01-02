/**
 * "A gelatin, a slime, yet it had shapes, a thousand shapes of horror": what comes up in it goes under again, and it is never of one
 * form. It has no feet, no front and no pain; it has weight, and it wants to be over you. All that is seen of it between its blows is
 * the outline of a shimmer, so whatever it does, its bulk does.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import type { Motion, MotionStroke, MotionWave, MotionWince } from '../motionTypes';

const LOBES = /^(bulk|base|fore[LR]|lip|back|side[LR]|top)$/;
const SHAPES = /^(horns|hoof|hand[LR])(Root)?$/; // each with the stalk of jelly it stands on: one turned without the other tears it
const HORNS = /^horns(Root)?$/;
const HOOF = /^hoof(Root)?$/;
const HANDS = /^hand[LR](Root)?$/;

type When = Pick<MotionStroke, 'from' | 'to' | 'hold' | 'beats' | 'side' | 'move' | 'along'>;

/** The bulk of it goes over, and what it lies on stays flat to the floor: jelly shears, it does not tip as a boulder does. */
const over = (turn: MotionStroke['turn'], { move, ...when }: When = {}): MotionStroke[] => [
  { bones: /^bulk$/, turn, move, ...when },
  { bones: /^base$/, turn: [-0.85 * turn[0], -0.3 * turn[1], -0.85 * turn[2]], ...when },
];

/** One slow stirring of a shape and of its stalk: said for each alone, so that the two are at the same place in it. */
const stirred = (shape: string, deg: number, every: number): MotionWave[] =>
  [`^${shape}$`, `^${shape}Root$`].map((name) => ({ bones: new RegExp(name), deg, every, late: 0 }));

/** A hand is whipped in to its own side of the bulk, and the bulk rolls over upon it. */
const snatched = (hand: 'L' | 'R', way: 1 | -1): MotionWince => ({
  at: new RegExp(`^hand${hand}$`), over: 1.2, does: [
    ...over([-6, -18 * way, -12 * way], { to: 0.85, hold: 0.3, side: 'own', move: [0.025 * way, -0.04, 0] }),
    { bones: new RegExp(`^hand${hand}(Root)?$`), turn: [-14, -34 * way, 0], to: 0.75, hold: 0.35, side: 'own' },
    { bones: /^top$/, turn: [0, -16 * way, -14 * way], from: 0.1, hold: 0.25, side: 'own' },
  ],
});

export const MOTION: Motion = {
  ...MASS,
  rig: {
    hips: 'bulk', trunk: ['top'], limbs: SHAPES, together: [/^horns/, /^hoof/, /^handL/, /^handR/], rides: /^(horns|hoof|hand[LR]|eye\d)/,
    sits: [ // (its model has the end of each standing clear of the bulk by a hand's breadth or two)
      { bones: HORNS, by: [-0.02, -0.06, -0.1] },
      { bones: HOOF, by: [0.02, 0.035, 0.065] },
      { bones: /^handL/, by: [0.025, -0.04, 0.045] },
      { bones: /^handR/, by: [0.03, 0.035, 0.07] },
    ],
  },
  gaze: { chest: 0, yaw: 0, up: 0, down: 0, hz: 1, plumb: /^base$/ }, // (it looks at nothing: this only keeps the foot of it on the floor as the rest leans)
  lean: { start: 0.6, pace: 3.5, most: 11 },
  slips: 0.45, // it is not thrown aside, it pours
  drive: { back: 0.035, down: 0.045, pitch: 11, twist: 0 },
  surges: LOBES,
  sole: { of: LOBES, lobes: 8, high: 0.42, flat: 0.08, rim: 0.16, clears: SHAPES },
  waves: [
    { bones: /^bulk$/, deg: 3.6, every: 4.4, late: 0, axes: [0.8, 1] },
    { bones: /^base$/, deg: -3.2, every: 4.4, late: 0, axes: [0.8, 1] },
    { bones: /^(fore[LR]|back|side[LR]|top|lip)$/, deg: 5, every: 3.6, late: 0.1 },
    ...stirred('horns', 5, 3.2),
    ...stirred('hoof', 7, 4.1),
    ...stirred('handL', 8, 3.7),
    ...stirred('handR', 8, 5),
  ],
  swells: [
    { bones: /^(bulk|base|fore[LR]|lip)$/, much: 0.1, every: 3.8, late: 0.17, still: 0.3 },
    { bones: /^(top|back|side[LR])$/, much: 0.15, every: 3, late: 0.21, tall: -1, still: 0.3 },
  ],
  soft: [
    { bones: /^(fore[LR]|back|side[LR]|top|lip)$/, hz: 1.7, damp: 0.26, share: 0.3, most: 9 },
    { bones: SHAPES, hz: 1.5, damp: 0.3, share: 0.35, most: 12 },
  ],
  casts: {
    much: 1, step: 0,
    blows: {
      unnamable_shriek: [ // it sinks and spreads, is wrung up thin with the whole of its cry in it, shuddering, and falls in again
        { at: 0.5, up: -0.05, lean: 7, nod: 4, swell: 0.16 },
        { at: 0.95, ahead: -0.02, up: 0.03, lean: -13, nod: -6, swell: -0.15, shake: 2.5 },
        { at: 1.3, ahead: 0.02, up: 0.02, lean: 12, tilt: 7, nod: 6, swell: -0.12, shake: 4 },
        { at: 1.7, ahead: 0.03, up: 0.01, lean: 17, tilt: -8, nod: 8, swell: -0.1, shake: 4 },
        { at: 2, ahead: 0.03, up: 0, lean: 13, tilt: 5, nod: 6, swell: -0.07, shake: 3 },
        { at: 2.35, up: -0.07, lean: 3, tilt: 9, nod: 1, swell: 0.17, shake: 0.8 },
        { at: 2.62, up: 0.012, lean: -5, tilt: -6, nod: -2, swell: -0.06 },
        { at: 2.82, up: -0.012, swell: 0.04 },
      ],
      unnamable_boards: [ // it threshes, comes down, and what it came down with goes on through it
        { at: 0.5, up: 0.01, swell: -0.05 },
        { at: 0.9, up: 0.03, swell: -0.1 },
        { at: 1.02, up: -0.02, swell: 0.1, shake: 3 },
        { at: 1.5, aside: 0.02, tilt: 18, swell: -0.07, shake: 2 },
        { at: 2, aside: -0.02, tilt: -16, swell: 0.09, shake: 1.2 },
        { at: 2.45, aside: 0.012, tilt: 9, swell: -0.06 },
        { at: 2.75, tilt: -4, swell: 0.03 },
      ],
      unnamable_maw: [ // a pit: all of it is drawn in and down at the middle, let go a little, and drawn in again
        { at: 0.5, up: 0.012, lean: -8, nod: -4, swell: 0.1 },
        { at: 1, ahead: -0.01, up: -0.035, lean: 6, nod: 3, swell: -0.05, shake: 0.8 },
        { at: 1.35, ahead: -0.03, up: -0.055, lean: -11, tilt: 13, nod: -5, swell: -0.13, shake: 1.6 },
        { at: 1.7, ahead: 0.012, up: -0.03, lean: 13, tilt: -11, nod: 6, swell: 0.12, shake: 0.8 },
        { at: 2, ahead: -0.02, up: -0.045, lean: -12, nod: -6, swell: -0.1, shake: 1.4 },
      ],
    },
  },
  adds: {
    unnamable_shriek: [ // what cries in it is wrung this way and that by its own cry
      { from: 14, to: 48, does: [
        ...over([0, 13, 13], { beats: 2.5 }),
        ...over([9, 0, 0], { beats: 1.5, from: 0.1 }),
        { bones: /^top$/, turn: [16, 20, 16], beats: 2.5, from: 0.08 },
        { bones: /^(fore|side)[LR]$/, turn: [10, 16, 0], side: 'pair', beats: 3 },
      ] },
    ],
    unnamable_maw: [ // and it does not lie quiet as it drinks: it swills round about the pit
      { from: 38, to: 80, does: [
        ...over([11, 0, 0], { beats: 1.5, move: [0, -0.03, 0.02] }),
        ...over([0, 9, 13], { beats: 2, from: 0.08 }),
        { bones: /^top$/, turn: [14, 22, 14], beats: 2, from: 0.12 },
        { bones: /^(fore|side)[LR]$/, turn: [12, 18, 0], side: 'pair', beats: 1.5, from: 0.05 },
      ] },
    ],
    unnamable_lash: [ // it winds itself up behind what it is about to fling, and what it flung takes it round
      { from: 1, to: 36, does: [
        ...over([-5, -22, 10], { hold: 0.42, move: [0, -0.05, -0.02] }),
        { bones: SHAPES, turn: [4, -24, 0], from: 0.1, hold: 0.42 },
        { bones: /^top$/, turn: [0, -24, 10], from: 0.12, hold: 0.36 },
      ] },
      { from: 46, to: 91, does: [
        ...over([7, 24, -8], { hold: 0.1, to: 0.62, move: [0, -0.06, 0.02] }),
        { bones: SHAPES, turn: [0, 26, 0], hold: 0.1, to: 0.5 },
        { bones: /^top$/, turn: [8, 22, -12], from: 0.1, to: 0.8, hold: 0.1 },
        ...over([0, -9, 7], { from: 0.55, hold: 0.1 }),
      ] },
    ],
    unnamable_engulf: [ // once it is over a thing it lies on it with all its weight and works it into the floor
      { from: 42, to: 90, does: [
        ...over([6, 0, 0], { hold: 0.3, to: 0.75, move: [0, -0.055, 0.02] }),
        ...over([0, 7, 8], { beats: 1.5, to: 0.8 }),
        { bones: /^fore[LR]$/, turn: [14, 12, 0], side: 'pair', beats: 1.5, to: 0.8 },
        { bones: /^lip$/, turn: [22, 0, 0], beats: 1.5, from: 0.05, to: 0.85 },
      ] },
    ],
    unnamable_rush: [ // what was behind comes on after what was before, runs up against it, and slops back
      { from: 64, to: 112, does: [
        ...over([10, 0, 0], { to: 0.45, hold: 0.1, move: [0, -0.03, 0.045] }),
        ...over([-9, 0, 0], { from: 0.35, to: 0.85, hold: 0.1, move: [0, 0, -0.03] }),
        ...over([0, 6, 7], { beats: 1.5, from: 0.2 }),
      ] },
    ],
    unnamable_maw_shut: [ // the horns go in, and are tossed up with the whole of it behind them
      { from: 13, to: 63, does: [
        ...over([12, 8, 0], { to: 0.35, hold: 0.1, move: [0, -0.05, 0.03] }),
        ...over([-13, 10, -7], { from: 0.22, to: 0.75, hold: 0.15, move: [0, 0.01, -0.02] }),
        { bones: HORNS, turn: [-24, 0, 0], from: 0.2, to: 0.72, hold: 0.15 },
        { bones: /^top$/, turn: [-16, 10, 0], from: 0.3, to: 0.8, hold: 0.1 },
        ...over([4, -5, 6], { from: 0.6, hold: 0.1 }),
      ] },
    ],
    arrive: [ // it is there already; it only gathers itself, and one eye after another finds you
      { from: 0, to: 108, does: [
        ...over([0, 0, 0], { to: 0.4, hold: 0.2, move: [0, -0.07, 0] }),
        ...over([9, 0, 0], { from: 0.28, to: 0.95, hold: 0.35, move: [0, -0.01, 0.04] }),
        ...over([0, 9, 9], { beats: 1.5, from: 0.05 }),
        { bones: /^top$/, turn: [8, 26, 0], beats: 1.5, from: 0.15 },
        { bones: /^fore[LR]$/, turn: [-9, 14, 0], side: 'pair', beats: 2, from: 0.1 },
        { bones: /^side[LR]$/, turn: [0, 20, 0], side: 'pair', beats: 1, from: 0.2 },
      ] },
    ],
    phase: [ // it goes through a dozen shapes at once, and settles for none
      { from: 0, to: 95, does: [
        ...over([-9, 0, 0], { from: 0.08, to: 0.6, hold: 0.3, move: [0, 0, -0.02] }),
        ...over([0, 16, 13], { beats: 2.5, from: 0.05, to: 0.9 }),
        ...over([13, 0, 0], { from: 0.52, to: 0.95, hold: 0.15, move: [0, -0.06, 0.03] }),
        { bones: HORNS, turn: [-24, 12, 0], beats: 1.5, from: 0.3, to: 0.75 },
        { bones: /^(top|back)$/, turn: [14, 26, 12], beats: 2, from: 0.12 },
        { bones: /^(fore|side)[LR]$/, turn: [14, 18, 12], side: 'pair', beats: 2.5 },
        { bones: HANDS, turn: [18, 26, 0], beats: 1.5, from: 0.15 },
        { bones: HOOF, turn: [-22, -20, 0], beats: 1.5, from: 0.25 },
      ] },
    ],
    stagger: [
      { from: 2, to: 34, does: [
        ...over([-6, 10, 12], { beats: 1.5 }),
        { bones: SHAPES, turn: [16, 10, 0], beats: 2 },
      ] },
    ],
    death: [ // each shape of it goes for something, and there is nothing there; then there is no shape in it
      { from: 0, to: 52, does: [
        ...over([-8, 14, 14], { beats: 2.5 }),
        { bones: HORNS, turn: [-26, 14, 0], beats: 1, from: 0, to: 0.5 },
        { bones: HOOF, turn: [26, 18, 0], beats: 1.5, from: 0.2, to: 0.7 },
        { bones: HANDS, turn: [14, 34, 0], beats: 1.5, from: 0.42, to: 0.98 },
        { bones: /^top$/, turn: [18, 30, 14], beats: 1.5 },
      ] },
    ],
  },
  hurt: { // "a gelatin, a slime, yet it had shapes": the blade goes into it as into a bog, the ring of it runs out to the far side, and it has closed over the place; the horns, the hoof and the hands near there are drawn under
    guard: 0, give: 1.3, pain: 0.7, draws: 0, damp: 0.7, shrinks: [{ bones: SHAPES, by: 0.6 }],
    knock: { far: 0.055, hz: 1.2, damp: 0.45, tilt: 7 },
    dent: { bones: /^(bulk|base|fore[LR]|lip|back|side[LR]|top|eye\d)$/, push: 0.12, girth: 0.12, ball: 0.42, reach: 0.36, speed: 1.7, hz: 1.3, damp: 0.2 },
    shy: [{ bones: SHAPES, deg: 32, reach: 0.8 }],
    own: [
      { at: /^bulk$/, over: 1.25, does: [ // it gives, and then it comes over the place and shuts on it
        ...over([0, 0, 0], { to: 0.6, hold: 0.2, move: [0, -0.05, 0] }),
        ...over([0, 6, -11], { from: 0.3, hold: 0.2, move: [0.03, 0, 0] }),
        { bones: /^top$/, turn: [0, 14, -24], from: 0.3, hold: 0.2 },
      ] },
      { at: /^mass$/, not: /^(bulk|eyes|eyesFore)$/, over: 1.15, does: [ // what of it was towards the blade is snatched up off that, and slapped down again
        ...over([-11, 0, 0], { along: true, to: 0.5, hold: 0.2, move: [0, 0.012, -0.04] }),
        ...over([13, 0, 0], { along: true, from: 0.42, hold: 0.15, move: [0, -0.045, 0.03] }),
        { bones: /^lip$/, turn: [-9, 0, 0], to: 0.55, hold: 0.25 },
        { bones: /^fore[LR]$/, turn: [-12, 16, 0], side: 'pair', to: 0.6, hold: 0.2 },
      ] },
      { at: /^eyes$/, over: 1.1, does: [ // an eye is rolled under and the lobe that bore it wrung away
        ...over([4, -16, 13], { hold: 0.3, move: [-0.03, -0.035, 0] }),
        { bones: /^(top|side[LR])$/, turn: [12, -16, 14], hold: 0.35 },
      ] },
      { at: /^eyesFore$/, over: 1.05, does: [ // the fore of it is wrung shut about them, and sinks
        ...over([15, -9, 7], { hold: 0.35, move: [0, -0.06, -0.03] }),
        { bones: /^fore[LR]$/, turn: [30, -18, 0], side: 'pair', hold: 0.35 },
        { bones: /^lip$/, turn: [-16, 0, 0], hold: 0.35 },
      ] },
      { at: /^horns$/, over: 1, does: [ // and that it does as a bull does: down, and tossed
        ...over([11, 0, 0], { to: 0.42, hold: 0.1, move: [0, -0.03, 0.02] }),
        ...over([-15, 9, 0], { from: 0.3, to: 0.95, hold: 0.15 }),
        { bones: HORNS, turn: [16, 0, 0], to: 0.4, hold: 0.1 },
        { bones: HORNS, turn: [-30, 12, 0], from: 0.32, hold: 0.15 },
      ] },
      { at: /^hoof$/, over: 0.95, does: [ // its hind part bucks, and the hoof lets fly
        ...over([13, 0, 0], { beats: 1.5, move: [0, -0.025, 0.02] }),
        { bones: HOOF, turn: [38, 0, 0], beats: 1.5 },
      ] },
      snatched('L', 1),
      snatched('R', -1),
      { at: /^roots$/, over: 1.05, does: [ // the stalk of a thing is cut through: it sinks away under it, and what stood on it rocks
        ...over([-10, 12, 0], { along: true, to: 0.55, hold: 0.25, move: [0, -0.06, -0.02] }),
        ...over([0, 0, 11], { beats: 1.5, from: 0.25 }),
        { bones: SHAPES, turn: [-22, 0, 0], hold: 0.35, side: 'own' },
      ] },
    ],
  },
  habits: [ // It slumps on one side and the rest of it runs down after; it looms, and thinks better of it; a hand and a hoof go round in it like things in a pot; the lip of it feels ahead.
    { every: [2.5, 5], over: 2.6, does: [...over([0, 5, 10], { hold: 0.2, move: [-0.035, -0.035, 0] }), { bones: /^top$/, turn: [0, 12, 24], from: 0.12, hold: 0.2 }] },
    { every: [4, 8], over: 2.4, does: [...over([9, 0, 0], { hold: 0.3, move: [0, 0.01, 0.03] }), { bones: /^fore[LR]$/, turn: [-14, 16, 0], side: 'pair', from: 0.1 }, { bones: /^lip$/, turn: [20, 0, 0], from: 0.2, hold: 0.35 }] },
    { every: [3, 6], over: 3.2, does: [{ bones: HANDS, turn: [-12, 46, 0], hold: 0.2 }, { bones: HOOF, turn: [10, -34, 0], from: 0.2, hold: 0.2 }] },
    { every: [5, 9], over: 1.8, does: [...over([0, 13, 0], { beats: 1 }), { bones: /^(top|back)$/, turn: [8, 26, 0], beats: 1, from: 0.12 }, { bones: /^side[LR]$/, turn: [0, 20, 10], beats: 1, from: 0.06 }] },
  ],
  later: [ // Once it has shown its eyes it does not lie down again: it boils.
    {
      from: 1,
      swells: [
        { bones: /^(bulk|base|fore[LR]|lip)$/, much: 0.125, every: 2.7, late: 0.17, still: 0.3 },
        { bones: /^(top|back|side[LR])$/, much: 0.19, every: 2.1, late: 0.21, tall: -1, still: 0.3 },
      ],
    },
  ],
};
