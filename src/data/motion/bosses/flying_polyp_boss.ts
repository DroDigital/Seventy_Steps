/**
 * The greater of the two bodies: a bladder of mouths and blind sacs as tall as a house, only partly material, that hangs in a wind of its own.
 * It weighs nothing and yet there is a great deal of it: it is slow to give and slow to come back, it rolls and heaves as one mass, its top
 * after its foot, and its feelers stream after all of that. They spring out stiff at whatever befalls it. Its milky eyes never seem to look.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import { shaped } from '../motionShapes';
import type { Motion, MotionStroke } from '../motionTypes';
import { allAtOnce, atOnce } from '../strokes';

type When = Omit<MotionStroke, 'bones' | 'turn' | 'side' | 'move'>;

/** All its feelers at once, each out from the body by `deg` at every joint (less than nought: they hang); over early, or the last joints, which come after, are cut off by the end of the clip. */
const feelers = (deg: number, when: When = {}): MotionStroke => ({ late: 0.03, to: 0.72, ...when, bones: /^curl\d+_\d$/, turn: [-deg, 0, 0], side: 'own' });

/** So great a bladder takes eight pictures to go where it is sent. */
const jolted = (...does: readonly MotionStroke[]): readonly MotionStroke[] => allAtOnce(does, 0.07, 0.32);

/** Its mass pressed flat and wide, or (less than nought) drawn up tall and thin. */
const squashed = (by: number, when: When = {}): MotionStroke => ({ ...when, bones: /^(core|mid)$/, turn: [0, 0, 0], size: [by, -by, by] });

/** The feelers that hang by what was struck are laid over it, and those on the other side lifted off. */
const nursed = (when: When = {}): MotionStroke => ({ late: 0.03, from: 0.1, to: 0.8, hold: 0.35, ...when, bones: /^curl\d+_\d$/, turn: [15, 0, 0], toward: true });

/** The sac that was cut is snatched up and curled over the place, its end last. */
const snatched = (k: number): MotionStroke => ({ bones: new RegExp(`^pod[LR]${k}_\\d$`), turn: [0, 0, 27], side: 'struck', to: 0.86, hold: 0.5, late: 0.02 });

/** Its great mouth is knocked to, and then it cries out. */
const CRIES: readonly MotionStroke[] = [shaped({ gape: 0.4 }, { to: 0.22, hold: 0.1 }), shaped({ gape: -1 }, { from: 0.16, to: 0.9, hold: 0.45 })];

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'base', trunk: ['core', 'mid', 'crown'], limbs: /^pod[LR]\d_\d$/ },
  hover: { far: 0.018, up: 0.022, every: 3.8 },
  borne: { high: 0.05, low: 0.018, heaves: 0.8, clear: 0.04, stays: /^v_hub$/ }, // (it "lands nowhere": it sinks as it stops, swings on its wind, and hangs low)
  slips: 0.6, // (borne aside whole, not thrown about in it)
  lean: { start: 1, pace: 30, most: 17 }, // (all of it lies over into where it is borne, at a walk too: it has no feet to show that by)
  drive: { back: 0.045, down: 0, pitch: 8, twist: 0 },
  waves: [
    { bones: /^(base|core|mid|crown)$/, deg: 3.6, every: 3.8, late: 0.18 },
    { bones: /^pod[LR]\d_\d$/, deg: 5, every: 3, late: 0.17, deeper: 1.15, still: 0.2 },
    { bones: /^curl\d+_\d$/, deg: 3.2, every: 2.8, late: 0.12, deeper: 1.05, still: 0.3 },
    { bones: /^siphon$/, deg: 6, every: 2.8, late: 0 },
  ],
  swells: [{ bones: /^(base|core|mid|crown)$/, much: 0.1, every: 3.4, late: 0.24 }],
  soft: [
    { bones: /^(mid|crown|siphon)$/, hz: 1.7, damp: 0.32, share: 0.3, most: 8 },
    { bones: /^(pod[LR]\d|curl\d+)_\d$/, hz: 2.2, damp: 0.3, share: 0.32, most: 13 },
  ],
  casts: {
    much: 0.9, step: 0, coils: true,
    blows: {
      // It sinks and spreads, and then draws all the air about it in: up, back and tight, comes round with the whirl of it, and trembles the more the more it holds.
      polyp_gale: [
        { at: 0.5, up: -0.045, lean: 11, swell: 0.16 },
        { at: 1, up: 0, lean: -10, swell: 0.03, shake: 0.5 },
        { at: 1.5, up: 0.035, lean: -17, swell: -0.07, shake: 1.4 },
        { at: 2, up: 0.05, lean: -22, swell: -0.12, shake: 2.2 },
        { at: 2.6, up: 0.02, lean: -10, swell: -0.04, shake: 1.2 },
      ],
      // The whistling of all its throats: it fills, throws itself into the note, is wrung from side to side by it, and slumps when it is out.
      polyp_whistle: [
        { at: 0.55, up: -0.04, lean: -9, swell: 0.13 },
        { at: 0.85, up: -0.05, lean: -19, swell: 0.18, shake: 0.7 },
        { at: 1, up: 0.03, lean: 17, swell: -0.06 },
        { at: 1.5, up: 0.06, lean: -10, swell: -0.1, shake: 2 },
        { at: 2, up: 0.05, lean: 9, swell: -0.09, shake: 1.6 },
        { at: 2.5, up: -0.045, lean: 15, swell: 0.13 },
        { at: 2.8, up: 0.01, lean: -4, swell: -0.03 },
      ],
    },
  },
  adds: {
    // Its own wind throws it back.
    polyp_wind: [
      { from: 1, to: 38, does: [ // (back and down before it, as thick as it can be, its mouth shut on it and its feelers drawn in)
        { bones: /^base$/, turn: [-14, 0, -5], move: [0, 0.03, -0.045], hold: 0.35 },
        { bones: /^mid$/, turn: [-9, 0, 0], from: 0.08, hold: 0.35 },
        squashed(0.17, { from: 0.05, hold: 0.4 }),
        shaped({ gape: 0.6 }, { from: 0.05, hold: 0.5 }),
        feelers(-7, { from: 0.05, to: 0.92, hold: 0.4, late: 0.02 }),
      ] },
      { from: 47, to: 84, does: [
        { bones: /^base$/, turn: [-15, 0, 6], move: [0, 0.045, -0.07], hold: 0.1 },
        squashed(-0.13, { to: 0.6, hold: 0.1 }),
        { bones: /^(core|mid|crown)$/, turn: [-4, 0, 5], beats: 1.5, late: 0.07 },
        feelers(11, { hold: 0.15 }),
      ] },
    ],
    // It feels about before it has him, and hauls with the whole of its mass, twice.
    polyp_grip: [
      { from: 3, to: 35, does: [{ bones: /^base$/, turn: [-3, 11, 4], beats: 1 }] },
      { from: 46, to: 88, does: [
        { bones: /^base$/, turn: [-11, 0, 0], move: [0, 0.015, -0.05], hold: 0.3 },
        { bones: /^(core|mid|crown)$/, turn: [-3, 6, 4], beats: 2, late: 0.05 },
        { bones: /^pod[LR]\d_\d$/, turn: [0, -6, 4], side: 'pair', beats: 2, late: 0.06 },
      ] },
    ],
    // All of it goes round with its limbs, and on after them.
    polyp_lash: [
      { from: 2, to: 38, does: [{ bones: /^base$/, turn: [-4, -12, 7], move: [-0.02, 0.03, -0.02], hold: 0.2 }] },
      { from: 48, to: 93, does: [
        { bones: /^base$/, turn: [3, 12, -9], move: [0.03, 0.01, 0.01], hold: 0.1 },
        { bones: /^(core|mid|crown)$/, turn: [2, 0, 5], beats: 1.5, late: 0.07 },
      ] },
    ],
    // It shudders tight about what is coming out of it, and is thrown up by that.
    polyp_burst: [
      { from: 3, to: 37, does: [{ bones: /^(base|core|mid|crown)$/, turn: [2, 0, 3], beats: 3, late: 0.04 }] },
      { from: 41, to: 86, does: [
        { bones: /^base$/, turn: [-6, 0, 6], move: [0, 0.045, -0.015], hold: 0.1 },
        { bones: /^(core|mid|crown)$/, turn: [4, 3, 5], beats: 1.5, late: 0.07 },
        feelers(4, { hold: 0.15 }),
      ] },
    ],
    polyp_gale_burst: [
      { from: 16, to: 66, does: [
        { bones: /^base$/, turn: [-17, 0, 9], move: [0, 0.055, -0.07], hold: 0.08 },
        { bones: /^(core|mid|crown)$/, turn: [-5, 5, 8], beats: 1.5, late: 0.07 },
        squashed(-0.15, { to: 0.5, hold: 0.1 }),
        squashed(0.13, { from: 0.42, hold: 0.15 }),
        feelers(13, { hold: 0.15 }),
      ] },
    ],
    // (what the two casts above cannot give it: the whirl of the air it draws, and the note that wrings it from side to side)
    polyp_gale: [
      { from: 10, to: 72, does: [{ bones: /^base$/, turn: [0, 13, 6], beats: 1.5, hold: 0.4 }, { bones: /^(core|mid|crown)$/, turn: [0, 5, 3], beats: 1.5, hold: 0.4, late: 0.05 }, feelers(-9, { hold: 0.4 }), shaped({ gape: -1 }, { from: 0.1, to: 0.96, hold: 0.6 })] },
    ],
    polyp_whistle: [
      { from: 2, to: 41, does: [feelers(-9, { to: 0.94, hold: 0.4, late: 0.02 }), shaped({ gape: 0.7 }, { hold: 0.55 })] }, // (its mouth shut, and its feelers wrapped about it: and then all of that is thrown open)
      { from: 38, to: 98, does: [{ bones: /^base$/, turn: [0, 15, 9], beats: 2 }, { bones: /^(core|mid|crown)$/, turn: [0, 5, 4], beats: 2, late: 0.05 }, feelers(12, { hold: 0.3 })] },
    ],
    stagger: [
      { from: 0, to: 34, does: [
        { bones: /^base$/, turn: [-9, 12, 14], move: [0.03, 0.04, -0.045], hold: 0.1 },
        { bones: /^(core|mid|crown)$/, turn: [4, 0, -5], beats: 1.5, late: 0.08 },
        feelers(5, { hold: 0.15 }),
      ] },
    ],
    // It lies over into where it is about to be, before it is gone from where it was. Down on its foot with all that mass above it, it gives, and rolls about on that until it has its balance.
    arrive: [
      { from: 146, to: 186, does: [{ bones: /^(base|core|mid|crown)$/, turn: [2, 3, 4], beats: 1, late: 0.06 }, feelers(4, { hold: 0.2 })] },
      { from: 158, to: 204, does: [{ bones: /^base$/, turn: [0, 0, -10], move: [-0.015, 0, 0], hold: 0.3 }] },
      { from: 298, to: 320, does: [{ bones: /^base$/, turn: [3, 0, 0], move: [0, -0.02, 0], hold: 0.05 }] },
      { from: 301, to: 380, does: [{ bones: /^(base|core|mid|crown)$/, turn: [2, 2, 5], beats: 2, late: 0.06 }, feelers(4, { to: 0.6, hold: 0.1 })] },
    ],
    // What is to come out of it shakes it; and with its new throats and eyes open it rears.
    phase: [
      { from: 4, to: 36, does: [{ bones: /^(base|core|mid|crown)$/, turn: [2, 0, 3], beats: 3.5, late: 0.04 }] },
      { from: 48, to: 89, does: [
        { bones: /^base$/, turn: [-12, 0, 0], move: [0, 0.03, -0.02], hold: 0.15 },
        { bones: /^(core|mid|crown)$/, turn: [0, 6, 5], beats: 1.5, late: 0.06 },
        feelers(5, { hold: 0.2 }),
      ] },
    ],
    // The wind goes out of it: it shudders, sinks, and rolls over on its side as a bladder does that is let go.
    death: [
      { from: 0, to: 36, does: [{ bones: /^(base|core|mid|crown)$/, turn: [3, 0, 4], beats: 3.5, late: 0.05 }, feelers(5, { hold: 0.2 })] },
      { from: 20, to: 200, does: [
        { bones: /^base$/, turn: [4, 26, 15], move: [0, 0.035, 0], hold: 0.34 }, // (up by as much as the side it rolls on to would be under the ground)
        { bones: /^(mid|crown)$/, turn: [8, 0, 15], hold: 0.34, late: 0.02 },
        squashed(0.16, { from: 0.04, hold: 0.36 }),
        shaped({ gape: 0.9 }, { from: 0.06, hold: 0.36 }), // (its mouth falls to)
        feelers(-6, { from: 0.07, to: 1, hold: 0.36 }), // (and the last of it to come down is its feelers)
      ] },
    ],
  },
  hurt: { // struck in the mass it is driven off, squashed and wrung, quakes all through, and every feeler springs out; where a limb is cut it is jerked up and over away from that, and the limbs by it are drawn in
    guard: 0, pain: 0.6, give: 1.6, draws: 1.2, knock: { far: 0.085, hz: 0.75, damp: 0.42, tilt: 7, drop: 0.005, spin: 26 },
    dent: { bones: /^(base|core|mid|crown)$/, push: 0.055, girth: 0.26, reach: 0.36, speed: 1.8, hz: 1.5, damp: 0.16 },
    shy: [{ bones: /^pod[LR]\d_\d$/, deg: 18, reach: 0.4 }, { bones: /^curl\d+_\d$/, deg: 9, reach: 0.35 }],
    own: [
      { over: 1.1, does: [{ bones: /^siphon$/, turn: [17, 0, 10], beats: 2 }] },
      { not: /^limb$/, over: 1.5, does: [ // pressed in flat, it springs up out of that past its height and quakes all through, and every feeler is out stiff
        ...jolted(squashed(0.24, { to: 0.34, hold: 0.35 }), feelers(12, { to: 0.5, hold: 0.3, late: 0 })),
        squashed(-0.17, { from: 0.26, to: 0.62, hold: 0.1 }),
        { bones: /^(core|mid|crown)$/, turn: [-5, 6, 7], beats: 2.5, late: 0.08, from: 0.1 },
        ...CRIES,
      ] },
      { at: /^pod[LR][01]$/, over: 1.2, does: [ // the sacs it holds up before it: it is thrown up off them the way the blow went, its mouth wide, standing tall, and then comes down over the cut one
        ...jolted({ bones: /^base$/, turn: [-16, 6, 0], along: true, move: [0, 0.055, -0.045], to: 0.44, hold: 0.3 }, { bones: /^(core|mid)$/, turn: [-6, 0, 0], along: true, to: 0.42, hold: 0.3 }, squashed(-0.1, { to: 0.5, hold: 0.4 })),
        snatched(0), snatched(1),
        { bones: /^base$/, turn: [24, 7, 0], toward: true, move: [0, 0.03, 0.02], from: 0.28, to: 1, hold: 0.35 },
        nursed({ from: 0.36, to: 0.9 }),
        ...CRIES,
      ] },
      { at: /^pod[LR][23]$/, over: 1.25, does: [ // those that hang at its flanks: it slumps down upon the cut one, all out to that side like a bag half full, and is hauled up off it by its own wind
        ...jolted({ bones: /^base$/, turn: [21, 0, 0], toward: true, move: [0, 0.03, 0], to: 0.88, hold: 0.5 }, { bones: /^(core|mid|crown)$/, turn: [9, 0, 0], toward: true, to: 0.84, hold: 0.5 }, squashed(0.15, { to: 0.8, hold: 0.45 })),
        snatched(2), snatched(3),
        nursed(),
        { bones: /^(mid|crown)$/, turn: [0, 0, 5], beats: 2.5, from: 0.25, to: 0.95 },
        shaped({ gape: 0.5 }, { to: 0.8, hold: 0.5 }),
      ] },
      { at: /^pod[LR][46]$/, over: 1.35, does: [ // the hindmost: it is sent round by it, slowly, as a moored balloon is, its feelers flung out by the going round
        ...atOnce({ bones: /^base$/, turn: [-5, 50, 0], move: [0, 0.055, 0], to: 0.94, hold: 0.25 }, 0.16, 0.36),
        ...atOnce({ bones: /^(core|mid|crown)$/, turn: [0, 11, 0], from: 0.05, hold: 0.25 }, 0.18, 0.36),
        snatched(4), snatched(6),
        feelers(13, { from: 0.06, to: 0.8, hold: 0.3 }),
        { bones: /^base$/, turn: [4, 0, 6], beats: 2, from: 0.3 },
        ...CRIES,
      ] },
      { at: /^pod[LR]5$/, over: 1.3, does: [ // those behind its top: it is jerked up, and doubled up in the middle over that, drawn out long, and shakes it
        ...jolted({ bones: /^base$/, turn: [-12, 0, 0], along: true, move: [0, 0.035, -0.02], to: 0.4, hold: 0.25 }, squashed(-0.13, { to: 0.84, hold: 0.5 })),
        { bones: /^(core|mid|crown)$/, turn: [18, 0, 0], toward: true, from: 0.16, to: 0.94, hold: 0.45 },
        snatched(5),
        { bones: /^(core|mid|crown)$/, turn: [0, 7, 0], beats: 3.5, from: 0.2, to: 0.9 },
        feelers(9, { hold: 0.35 }),
      ] },
    ],
  },
  habits: [ // Its wind lifts it and lets it down; one throat after another gapes; it rolls about; limbs and feelers open and close.
    { every: [1.2, 3], over: 2.4, does: [{ bones: /^base$/, turn: [-3, 0, 4], move: [0, 0.045, 0], hold: 0.25 }] },
    { every: [2.5, 5.5], over: 1.4, does: [{ bones: /^siphon$/, turn: [17, 9, 0], beats: 2.5 }, { bones: /^(mid|crown)$/, turn: [-5, 0, 0], hold: 0.3 }] },
    { every: [3.5, 7], over: 2.4, does: [{ bones: /^(base|core|mid|crown)$/, turn: [0, 8, 5], beats: 1, late: 0.1 }, { bones: /^base$/, turn: [0, 0, 0], move: [0, 0.02, 0], hold: 0.3 }] },
    { every: [3.5, 7.5], over: 1.8, does: [{ bones: /^pod[LR]\d_\d$/, turn: [0, 0, -12], side: 'pair', hold: 0.25, late: 0.05 }, feelers(4, { hold: 0.25 })] },
  ],
};
