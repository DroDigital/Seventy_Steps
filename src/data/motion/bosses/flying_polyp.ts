/**
 * Only partly material, and borne on a wind of its own: it hangs with its toes trailing, swells and draws in like a sac, lies over into its
 * way, and never quite stands. It has no eyes, and never seems to look. Its body is one lump of jelly that rolls, heaves and is wrung as a
 * whole (its trunk's bones have the skin between them everywhere alike); its five toes are what shows whether it is lifted or let down.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import type { Motion, MotionStroke } from '../motionTypes';

type When = Omit<MotionStroke, 'bones' | 'turn' | 'side' | 'move'>;

/** The ring of the soles of its toes, all at once, lifted and spread by `deg` (they never hang: they are discs, and would come out of the toes they lie in). */
const toes = (deg: number, when: When = {}): readonly MotionStroke[] => [
  { ...when, bones: /^pad0$/, turn: [-deg, 0, 0], side: 'own' },
  { ...when, bones: /^pad[14]$/, turn: [-0.3 * deg, 0, 0.95 * deg], side: 'pair' },
  { ...when, bones: /^pad[23]$/, turn: [0.8 * deg, 0, 0.6 * deg], side: 'pair' },
];

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'base', trunk: ['core', 'mid', 'crown'], limbs: /^pod[LR]\d_\d$/ },
  hover: { far: 0.018, up: 0.014, every: 4.6 },
  slips: 0.5, // (carried aside whole: thrown about in it as a legged thing is, it was tossed to and fro in a tenth of a second)
  lean: { start: 1.1, pace: 11, most: 18 },
  drive: { back: 0.05, down: 0, pitch: 8, twist: 0 },
  waves: [
    { bones: /^(base|core|mid)$/, deg: 2.8, every: 5, late: 0.19 },
    { bones: /^pad\d$/, deg: 5, every: 2.9, late: 0, axes: [0.5, 1], still: 0.3 },
    { bones: /^pod[LR]\d_\d$/, deg: 6, every: 3.4, late: 0.18, deeper: 1.18, still: 0.2 },
    { bones: /^siphon$/, deg: 6, every: 3, late: 0 },
  ],
  swells: [{ bones: /^(base|core|mid|siphon|pad\d)$/, much: 0.07, every: 3.6, late: 0.14 }],
  soft: [
    { bones: /^(mid|siphon)$/, hz: 1.7, damp: 0.32, share: 0.3, most: 9 },
    { bones: /^pad\d$/, hz: 1.9, damp: 0.26, share: 0.3, most: 9 },
    { bones: /^pod[LR]\d_\d$/, hz: 2, damp: 0.28, share: 0.4, most: 18 },
  ],
  casts: {
    much: 0.9, step: 0,
    blows: {
      // It fills itself with wind, squat and wide; it is wrung thin as that goes out of it, and its own wind throws it back.
      polyp_squall: [
        { at: 0.35, up: -0.012, lean: 3, swell: 0.07 },
        { at: 0.64, ahead: -0.01, up: -0.02, lean: -9, swell: 0.13, shake: 0.5 },
        { at: 0.87, ahead: -0.022, up: -0.012, lean: -11, swell: 0.02, shake: 0.8 },
        { at: 1, ahead: 0.02, up: 0.012, lean: 5, swell: -0.08 },
        { at: 2.12, ahead: -0.055, up: 0.04, lean: -14, tilt: 4, swell: -0.09, shake: 0.5 },
        { at: 2.45, ahead: -0.02, up: -0.015, lean: 7, tilt: -5, swell: 0.07 },
        { at: 2.75, up: 0.008, lean: -2, tilt: 1, swell: -0.02 },
      ],
      // The whistling: it draws itself up off the ground, tall and thin and trembling with the note, comes round with it from side to side, and slumps when the last of it is out.
      polyp_pipe: [
        { at: 0.6, up: -0.025, lean: 6, swell: 0.09 },
        { at: 1, up: 0.05, lean: -9, turn: 9, tilt: 5, swell: -0.1, shake: 1.2 },
        { at: 1.5, up: 0.06, lean: -7, turn: -10, tilt: -6, swell: -0.07, shake: 2 },
        { at: 2, up: 0.05, lean: -9, turn: 8, tilt: 5, swell: -0.11, shake: 1.6 },
        { at: 2.4, up: -0.025, lean: 9, turn: 0, tilt: 0, swell: 0.08 },
        { at: 2.75, up: 0.006, lean: -2, swell: -0.02 },
      ],
    },
  },
  adds: {
    // Its wind lifts it as it is drawn in, and throws it back when it is let go.
    polyp_gust: [
      { from: 4, to: 36, does: toes(4) },
      { from: 48, to: 78, does: [
        { bones: /^base$/, turn: [-9, 0, 0], move: [0, 0.03, -0.055], hold: 0.12 },
        { bones: /^(core|mid)$/, turn: [-5, 0, 7], beats: 1, late: 0.08 },
        ...toes(7, { beats: 1.5 }),
      ] },
    ],
    // It feels about before it has him, and then hauls, twice, with the whole of its weight.
    polyp_snare: [
      { from: 2, to: 32, does: [{ bones: /^base$/, turn: [-4, 12, 0], beats: 1 }, ...toes(4)] },
      { from: 44, to: 80, does: [
        { bones: /^base$/, turn: [-10, 0, 0], move: [0, 0.015, -0.055], hold: 0.35 },
        { bones: /^(core|mid)$/, turn: [-4, 7, 5], beats: 2, late: 0.05 },
        { bones: /^pod[LR]\d_\d$/, turn: [0, -7, 5], side: 'pair', beats: 2, late: 0.07 },
        ...toes(6, { hold: 0.4 }),
      ] },
    ],
    // Its body is flung round after its limbs, and its toes out with it.
    polyp_flail: [
      { from: 0, to: 24, does: [{ bones: /^base$/, turn: [-3, -8, 7], move: [-0.035, 0.02, -0.02] }, ...toes(4)] },
    ],
    polyp_flail_2: [
      { from: 24, to: 52, does: [
        { bones: /^base$/, turn: [0, -15, 9], move: [-0.03, 0.02, 0], hold: 0.1 },
        { bones: /^(core|mid)$/, turn: [3, 0, -6], beats: 1, late: 0.08 },
        ...toes(7, { beats: 1 }),
      ] },
    ],
    // Its toes close under it as it goes up; it comes down on them flat, and is thrown up off them again a little.
    polyp_stamp: [
      { from: 1, to: 21, does: [{ bones: /^base$/, turn: [0, 0, 0], move: [0, 0.04, 0], hold: 0.4 }, ...toes(5)] },
      { from: 27, to: 59, does: [
        { bones: /^base$/, turn: [-3, 0, 0], move: [0, 0.04, -0.01], from: 0.12, to: 0.75, hold: 0.1 },
        { bones: /^(core|mid)$/, turn: [4, 0, 5], beats: 1.5, late: 0.06 },
        ...toes(8, { to: 0.4, hold: 0.2 }),
        ...toes(4, { from: 0.2, to: 0.85, hold: 0.1 }),
      ] },
    ],
    stagger: [
      { from: 0, to: 34, does: [
        { bones: /^base$/, turn: [-8, 16, 13], move: [0.03, 0.025, -0.05], hold: 0.1 },
        { bones: /^(core|mid)$/, turn: [4, 0, -5], beats: 1.5, late: 0.08 },
        ...toes(3, { beats: 1.5 }),
      ] },
    ],
    // The wind goes out of it: it shudders, turns about as it comes down, and lies over on its spread toes.
    death: [
      { from: 0, to: 34, does: [{ bones: /^(base|core|mid)$/, turn: [3, 0, 5], beats: 3.5, late: 0.06 }, ...toes(5)] },
      { from: 22, to: 202, does: [
        { bones: /^base$/, turn: [0, 34, 12], move: [0, 0.035, 0], hold: 0.34 }, // (up by as much as the side it lies over on would be under the ground)
        { bones: /^(core|mid)$/, turn: [3, 0, 5], hold: 0.34, late: 0.03 },
        ...toes(2, { hold: 0.34 }),
      ] },
    ],
  },
  hurt: { // only partly matter: struck in the mass it is blown away on the blow, squashed low, rings like jelly and rights itself; where a limb is cut it is jerked up off its toes, over on that side and round
    guard: 0, pain: 0.6, give: 1.5, draws: 1.2, knock: { far: 0.095, hz: 0.75, damp: 0.42, tilt: 6, drop: 0.012, spin: 27 },
    dent: { bones: /^(base|core|mid|siphon|pad\d)$/, push: 0.055, girth: 0.26, reach: 0.45, speed: 2, hz: 1.5, damp: 0.16 },
    shy: [{ bones: /^pod[LR]\d_\d$/, deg: 19, reach: 0.5 }],
    own: [
      { not: /^limb$/, over: 1.7, does: [
        { bones: /^(base|core|mid)$/, turn: [-4, 9, 6], beats: 2, late: 0.07, hold: 0.1 },
        { bones: /^siphon$/, turn: [14, 0, 9], beats: 3 },
        ...toes(8, { to: 0.35, hold: 0.2 }),
        ...toes(4, { from: 0.25, beats: 2 }),
      ] },
      { at: /^limb$/, over: 1.35, does: [ // (jerked up the way it was driven, it then goes down over the limb that was cut, wherever round it that hangs, and rocks on that side as it rights itself)
        { bones: /^base$/, turn: [-7, 27, 0], along: true, move: [0, 0.05, -0.02], hold: 0.15, to: 0.42 },
        { bones: /^base$/, turn: [17, 9, 0], toward: true, move: [0, 0.055, 0.02], hold: 0.2, from: 0.24, to: 0.94 },
        { bones: /^(core|mid)$/, turn: [5, 3, 0], toward: true, hold: 0.2, from: 0.3, to: 1 },
        { bones: /^base$/, turn: [5, 0, 3], toward: true, beats: 1.5, from: 0.5 },
        ...toes(5, { hold: 0.3, from: 0.03, to: 0.8 }),
      ] },
    ],
  },
  habits: [ // Its wind lifts it, and lets it down; it pipes; it turns about; its toes feel for the ground.
    { every: [1.2, 3], over: 2.7, does: [{ bones: /^base$/, turn: [-3, 0, 4], move: [0, 0.055, 0], hold: 0.25 }, ...toes(5, { hold: 0.25, from: 0.05 })] },
    { every: [2.5, 5.5], over: 1.4, does: [{ bones: /^siphon$/, turn: [17, 9, 0], beats: 2.5 }, { bones: /^mid$/, turn: [-7, 0, 0], hold: 0.3 }] },
    { every: [3.5, 7], over: 2.4, does: [{ bones: /^(base|core|mid)$/, turn: [0, 10, 5], beats: 1, late: 0.08 }] },
  ],
};
