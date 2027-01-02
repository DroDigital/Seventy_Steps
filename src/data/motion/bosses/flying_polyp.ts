/**
 * Only partly material, and borne on a wind of its own: as it goes or comes about it is in the air, lying over into its way with its toes
 * hanging after it; it is let down on them one after another where it means to stand, and heaves on them there. It swells and draws in like
 * a sac, has no eyes, and never seems to look. Its body is one lump of jelly that rolls, heaves and is wrung as a whole (its trunk's bones
 * have the skin between them everywhere alike). Its five toes go their own way (render/models/life/toes.ts): nothing here moves them but
 * its death. How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import type { Motion, MotionStroke } from '../motionTypes';
import { allAtOnce } from '../strokes';

type When = Omit<MotionStroke, 'bones' | 'turn' | 'side' | 'move'>;

/** The ring of its toes, all at once, lifted and spread by `deg`. */
const toes = (deg: number, when: When = {}): readonly MotionStroke[] => [
  { ...when, bones: /^pad0$/, turn: [-deg, 0, 0], side: 'own' },
  { ...when, bones: /^pad[14]$/, turn: [-0.3 * deg, 0, 0.95 * deg], side: 'pair' },
  { ...when, bones: /^pad[23]$/, turn: [0.8 * deg, 0, 0.6 * deg], side: 'pair' },
];

/** A bag of jelly is where a blow sends it in six pictures, and wobbles there. */
const jolted = (...does: readonly MotionStroke[]): readonly MotionStroke[] => allAtOnce(does, 0.03, 0.3);

/** Its mass pressed flat and wide, or (less than nought) drawn up tall and thin. */
const squashed = (by: number, when: When = {}): MotionStroke => ({ ...when, bones: /^(core|mid)$/, turn: [0, 0, 0], size: [by, -by, by] });

/** The limb that was cut is snatched up and curled over the place, its end last. */
const snatched = (k: number): MotionStroke => ({ bones: new RegExp(`^pod[LR]${k}_\\d$`), turn: [0, 0, 30], side: 'struck', to: 0.86, hold: 0.5, late: 0.02 });

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'base', trunk: ['core', 'mid', 'crown'], limbs: /^pod[LR]\d_\d$/ },
  hover: { far: 0.018, up: 0.014, every: 4.6 },
  borne: { high: 0.075, heaves: 1, toes: /^pad\d$/, lands: /^polyp_stamp$/, stays: /^v_hub$/ }, // ("its five circular toe-pads drop hard onto the stone")
  toes: { bones: /^pad\d$/, under: 0.04, over: 0.135, round: 27 },
  slips: 0.5, // (carried aside whole: thrown about in it as a legged thing is, it was tossed to and fro in a tenth of a second)
  lean: { start: 1.1, pace: 11, most: 18 },
  drive: { back: 0.05, down: 0, pitch: 8, twist: 0 },
  waves: [
    { bones: /^(base|core|mid)$/, deg: 3.8, every: 4.6, late: 0.19 },
    { bones: /^pod[LR]\d_\d$/, deg: 6, every: 3.4, late: 0.18, deeper: 1.18, still: 0.2 },
    { bones: /^siphon$/, deg: 6, every: 3, late: 0 },
  ],
  swells: [{ bones: /^(base|core|mid|siphon)$/, much: 0.11, every: 3.6, late: 0.2 }],
  soft: [
    { bones: /^(mid|siphon)$/, hz: 1.7, damp: 0.32, share: 0.3, most: 9 },
    { bones: /^pod[LR]\d_\d$/, hz: 2, damp: 0.28, share: 0.4, most: 18 },
  ],
  casts: {
    much: 0.9, step: 0,
    blows: {
      // It fills itself with wind, squat and wide; it is wrung thin as that goes out of it, and its own wind throws it back.
      polyp_squall: [
        { at: 0.35, up: -0.02, lean: 6, swell: 0.12 },
        { at: 0.64, ahead: -0.02, up: -0.035, lean: -14, swell: 0.24, shake: 0.5 },
        { at: 0.87, ahead: -0.04, up: -0.03, lean: -20, swell: 0.2, shake: 0.9 },
        { at: 1, ahead: 0.035, up: 0.03, lean: 12, swell: -0.13 },
        { at: 2.12, ahead: -0.075, up: 0.06, lean: -21, tilt: 7, swell: -0.13, shake: 0.5 },
        { at: 2.45, ahead: -0.02, up: -0.02, lean: 12, tilt: -9, swell: 0.12 },
        { at: 2.75, up: 0.01, lean: -4, tilt: 2, swell: -0.04 },
      ],
      // The whistling: it draws itself up off the ground, tall and thin and trembling with the note, comes round with it from side to side, and slumps when the last of it is out.
      polyp_pipe: [
        { at: 0.6, up: -0.04, lean: 11, swell: 0.18 },
        { at: 1, up: 0.07, lean: -13, turn: 14, tilt: 8, swell: -0.14, shake: 1.2 },
        { at: 1.5, up: 0.08, lean: -10, turn: -17, tilt: -11, swell: -0.1, shake: 2 },
        { at: 2, up: 0.07, lean: -13, turn: 14, tilt: 9, swell: -0.15, shake: 1.6 },
        { at: 2.4, up: -0.04, lean: 15, turn: 0, tilt: 0, swell: 0.15 },
        { at: 2.75, up: 0.01, lean: -4, swell: -0.04 },
      ],
    },
  },
  adds: {
    // Its wind lifts it as it is drawn in, and throws it back when it is let go.
    polyp_gust: [
      { from: 1, to: 39, does: [ // (it goes back and down before its own breath, and is a third as thick again with it)
        { bones: /^base$/, turn: [-13, 0, -5], move: [0, 0.045, -0.04], hold: 0.35 },
        { bones: /^mid$/, turn: [-9, 0, 0], from: 0.1, hold: 0.35 },
        squashed(0.2, { from: 0.05, hold: 0.4 }),
        { bones: /^pod[LR]\d_\d$/, turn: [0, 9, 4], side: 'pair', from: 0.08, hold: 0.4, late: 0.03 },
      ] },
      { from: 48, to: 78, does: [
        { bones: /^base$/, turn: [-15, 0, 0], move: [0, 0.05, -0.075], hold: 0.12 },
        { bones: /^(core|mid)$/, turn: [-7, 0, 10], beats: 1.5, late: 0.08 },
        squashed(-0.14, { to: 0.6, hold: 0.1 }),
      ] },
    ],
    // It feels about before it has him, and then hauls, twice, with the whole of its weight.
    polyp_snare: [
      { from: 2, to: 32, does: [{ bones: /^base$/, turn: [-4, 12, 0], beats: 1 }] },
      { from: 44, to: 80, does: [
        { bones: /^base$/, turn: [-10, 0, 0], move: [0, 0.015, -0.055], hold: 0.35 },
        { bones: /^(core|mid)$/, turn: [-4, 7, 5], beats: 2, late: 0.05 },
        { bones: /^pod[LR]\d_\d$/, turn: [0, -7, 5], side: 'pair', beats: 2, late: 0.07 },
      ] },
    ],
    // Its body is flung round after its limbs, and its toes out with it.
    polyp_flail: [
      { from: 0, to: 24, does: [{ bones: /^base$/, turn: [-3, -8, 7], move: [-0.035, 0.02, -0.02] }] },
    ],
    polyp_flail_2: [
      { from: 24, to: 52, does: [
        { bones: /^base$/, turn: [0, -15, 9], move: [-0.03, 0.02, 0], hold: 0.1 },
        { bones: /^(core|mid)$/, turn: [3, 0, -6], beats: 1, late: 0.08 },
      ] },
    ],
    // Its toes close under it as it goes up; it comes down on them flat, and is thrown up off them again a little.
    polyp_stamp: [
      { from: 1, to: 21, does: [{ bones: /^base$/, turn: [0, 0, 0], move: [0, 0.04, 0], hold: 0.4 }] },
      { from: 27, to: 59, does: [
        { bones: /^base$/, turn: [-3, 0, 0], move: [0, 0.04, -0.01], from: 0.12, to: 0.75, hold: 0.1 },
        { bones: /^(core|mid)$/, turn: [4, 0, 5], beats: 1.5, late: 0.06 },
      ] },
    ],
    stagger: [
      { from: 0, to: 34, does: [
        { bones: /^base$/, turn: [-8, 16, 13], move: [0.03, 0.025, -0.05], hold: 0.1 },
        { bones: /^(core|mid)$/, turn: [4, 0, -5], beats: 1.5, late: 0.08 },
      ] },
    ],
    // The wind goes out of it: it shudders, turns about as it comes down, and lies over on its spread toes.
    death: [
      { from: 0, to: 34, does: [{ bones: /^(base|core|mid)$/, turn: [3, 0, 5], beats: 3.5, late: 0.06 }, ...toes(5)] },
      { from: 22, to: 202, does: [
        { bones: /^base$/, turn: [0, 38, 12], move: [0, 0.035, 0], hold: 0.34 }, // (up by as much as the side it lies over on would be under the ground)
        { bones: /^core$/, turn: [7, 0, 17], hold: 0.34, from: 0.02 }, // (there is nothing in it to stand up: it folds over in the middle, and spreads)
        { bones: /^mid$/, turn: [11, 0, 25], hold: 0.34, from: 0.05 },
        { bones: /^core$/, turn: [0, 0, 0], size: [0.28, -0.3, 0.28], hold: 0.36, from: 0.03 },
        ...toes(2, { hold: 0.34 }),
      ] },
    ],
  },
  hurt: { // only partly matter: struck in the mass it is blown away on the blow, squashed low, rings like jelly and rights itself; where a limb is cut it is jerked up off its toes, over on that side and round
    guard: 0, pain: 0.6, give: 1.5, draws: 1.2, knock: { far: 0.095, hz: 0.75, damp: 0.42, tilt: 6, drop: 0.012, spin: 27 },
    dent: { bones: /^(base|core|mid|siphon)$/, push: 0.055, girth: 0.26, reach: 0.45, speed: 2, hz: 1.5, damp: 0.16 },
    shy: [{ bones: /^pod[LR]\d_\d$/, deg: 19, reach: 0.5 }],
    own: [
      { not: /^limb$/, over: 1.7, does: [ // pressed flat where it stands, it springs up out of that past its height, and quakes
        ...jolted(squashed(0.28, { to: 0.34, hold: 0.35 })),
        squashed(-0.2, { from: 0.25, to: 0.6, hold: 0.1 }),
        { bones: /^(base|core|mid)$/, turn: [-5, 10, 8], beats: 2.5, late: 0.07, from: 0.12 },
        { bones: /^siphon$/, turn: [18, 0, 12], beats: 3 },
      ] },
      { at: /^pod[LR]0$/, over: 1.35, does: [ // the two held up before it: it is thrown up off them the way the blow went, standing tall, and then comes down over the cut one
        ...jolted({ bones: /^base$/, turn: [-13, 6, 0], along: true, move: [0, 0.07, -0.04], to: 0.44, hold: 0.3 }, { bones: /^(core|mid)$/, turn: [-5, 0, 0], along: true, to: 0.42, hold: 0.3 }, squashed(-0.14, { to: 0.5, hold: 0.4 })),
        snatched(0),
        { bones: /^base$/, turn: [24, 8, 0], toward: true, move: [0, 0.06, 0.02], from: 0.28, to: 0.98, hold: 0.35 },
        { bones: /^siphon$/, turn: [22, 0, 0], beats: 4, from: 0.1, to: 0.9 },
      ] },
      { at: /^pod[LR]1$/, over: 1.4, does: [ // one that hangs beside it: it is knocked off its toes, slumps down upon that, all out to the side like a full bag, and is hauled up off it by its own wind
        ...jolted({ bones: /^base$/, turn: [-15, 0, 0], along: true, move: [0, 0.055, -0.03], to: 0.36, hold: 0.25 }),
        { bones: /^base$/, turn: [20, 0, 0], toward: true, move: [0, 0.055, 0], from: 0.2, to: 0.96, hold: 0.45 },
        { bones: /^(core|mid)$/, turn: [13, 0, 0], toward: true, from: 0.24, to: 0.94, hold: 0.45 },
        squashed(0.2, { from: 0.2, to: 0.9, hold: 0.45 }),
        snatched(1),
        { bones: /^mid$/, turn: [0, 0, 7], beats: 2.5, from: 0.25, to: 0.95 },
      ] },
      { at: /^pod[LR]2$/, over: 1.5, does: [ // one of the hindmost: it is sent round by it like a top, up off its toes, its limbs flung out after
        ...jolted({ bones: /^base$/, turn: [-9, 66, 0], along: true, move: [0, 0.075, 0], to: 0.9, hold: 0.35 }, { bones: /^(core|mid)$/, turn: [0, 15, 0], from: 0.03, to: 0.94, hold: 0.35 }),
        { bones: /^pod[LR]\d_\d$/, turn: [0, 11, 6], side: 'pair', from: 0.03, to: 0.8, hold: 0.25, late: 0.03 },
        snatched(2),
        { bones: /^base$/, turn: [5, 0, 5], beats: 2, from: 0.35 },
      ] },
      { at: /^pod[LR]3$/, over: 1.4, does: [ // one behind its head: it is jerked up, and doubled up in the middle over that, drawn out long, and shakes that whole side of it
        ...jolted({ bones: /^base$/, turn: [-12, 0, 0], along: true, move: [0, 0.055, -0.02], to: 0.4, hold: 0.25 }, squashed(-0.16, { to: 0.84, hold: 0.5 })),
        { bones: /^(core|mid)$/, turn: [25, 0, 0], toward: true, from: 0.16, to: 0.94, hold: 0.45 },
        snatched(3),
        { bones: /^(core|mid)$/, turn: [0, 9, 0], beats: 4, from: 0.2, to: 0.9 },
      ] },
    ],
  },
  habits: [ // Its wind draws it up on its toes, and lets it down; it pipes; it turns about.
    { every: [1.2, 3], over: 2.7, does: [{ bones: /^base$/, turn: [-3, 0, 4], move: [0, 0.026, 0], hold: 0.25 }] },
    { every: [2.5, 5.5], over: 1.4, does: [{ bones: /^siphon$/, turn: [17, 9, 0], beats: 2.5 }, { bones: /^mid$/, turn: [-7, 0, 0], hold: 0.3 }] },
    { every: [3.5, 7], over: 2.4, does: [{ bones: /^(base|core|mid)$/, turn: [0, 10, 5], beats: 1, late: 0.08 }] },
  ],
};
