/**
 * A congeries of bubbles that rolls: the lip of it goes the way it goes, the skirts run back along it, and what it puts out comes after.
 * (This is the greater of the two bodies: vaster than a subway train. Its foot lies where it lies, and the hill that stands on it heaves,
 * sags and slides about over it, slowly, and the top of it last.)
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import { putOut, shaped } from '../motionShapes';
import type { Motion, MotionStroke, MotionWince } from '../motionTypes';

/** The hill of it is heaved over its foot: the bulk first, what stands on that after, and the top of it last. (Most of it is the bulk's: the eyes of its shoulders lie in the bulk's skin, and would come out of it.) */
const heaved = (x: number, y: number, z: number, more: Partial<MotionStroke> = {}): readonly MotionStroke[] => {
  const { from = 0, to = 1 } = more;
  return [
    { ...more, bones: /^core$/, turn: [0.8 * x, 0.8 * y, 0.8 * z] },
    { ...more, bones: /^chest$/, turn: [0.1 * x, 0.1 * y, 0.1 * z], from: from + 0.05 * (to - from) },
    { ...more, bones: /^crown$/, turn: [0.25 * x, 0.25 * y, 0.25 * z], from: from + 0.12 * (to - from) },
  ];
};

/**
 * A feeler that was cut is rolled in to the body by all its joints (`x`, `y`, `z`). It is a bud of that side of it: the side comes up under
 * the place like a boil, and holds the root of it; and the hill goes as `goes` has it, by where that is.
 */
const rolledIn = (n: string, [x, y, z]: MotionStroke['turn'], goes: readonly MotionStroke[], over = 1.3): MotionWince => ({
  at: new RegExp(`^pod[LR]${n}$`), over,
  does: [
    { bones: new RegExp(`^pod[LR]${n}_\\d$`), turn: [x, y, z], hold: 0.35, late: 0.02 },
    { bones: /^flank(L|R|FL|FR)$/, turn: [0, 10, -4], size: [0.24, 0.16, 0.24], to: 0.88, hold: 0.6 },
    ...goes,
  ],
});

export const MOTION: Motion = {
  ...MASS,
  rig: { hips: 'core', trunk: ['chest'], head: 'crown', limbs: /^pod[LR]\d_\d$/, rides: /^eye\d+$/ }, // (what it leans, sinks and is thrown by is the hill of it: the foot under that stays on the floor)
  surges: /^(belly|core|chest|crown|crest[LR]|flank(L|R|FL|FR)|skirt[FBLR])$/,
  sole: { of: /^(root|belly|core|flank(L|R|FL|FR)|skirt[FBLR])$/, lobes: 8, high: 0.3 },
  waves: [
    { bones: /^(core|chest|crown)$/, deg: 1.9, every: 5.6, late: 0.2 },
    { bones: /^crest[LR]$/, deg: 2.8, every: 4.8, late: 0 },
    { bones: /^pod[LR]\d_\d$/, deg: 3.6, every: 4, late: 0.15, deeper: 1.1, still: 0.2 },
  ],
  swells: [{ bones: /^(belly|core|chest|crown|crest[LR]|flank(L|R|FL|FR)|skirt[FBLR])$/, much: 0.075, every: 4.6, late: 0.17 }],
  lean: { start: -0.8, pace: 6, most: 13 }, // (its foot goes first, and the hill of it is left behind, and comes after, and rides on over it as it stops)
  soft: [
    { bones: /^core$/, hz: 0.8, damp: 0.16, share: 0.26, most: 6 }, // (the hill swings on over its foot when that has stopped)
    { bones: /^(chest|crown|crest[LR])$/, hz: 1.4, damp: 0.24, share: 0.12, most: 3 }, // (no more: the eyes on them would stand out of the skin about them)
    { bones: /^pod[LR]\d_[1-5]$/, hz: 1.9, damp: 0.28, share: 0.3, most: 12 },
  ],
  adds: {
    shoggoth_pseudopods: [
      { from: 0, to: 44, does: heaved(-11, 22, 0, { side: 'own', hold: 0.1 }) }, // it draws back from under them...
      { from: 50, to: 94, does: heaved(12, -28, 14, { side: 'own', hold: 0.05 }) }, // ...and is dragged round after what it flung
    ],
    shoggoth_engulf: [
      { from: 0, to: 40, does: heaved(-10, 0, 0, { side: 'own', hold: 0.2 }) },
      { from: 48, to: 92, does: [ // it shuts upon what it had, and swallows
        ...heaved(18, 0, 0, { side: 'own', hold: 0.2 }),
        { bones: /^flankF[LR]$/, turn: [0, -16, 0], side: 'pair', hold: 0.2, from: 0.06 },
        { bones: /^flank(L|R|FL|FR)$/, turn: [0, 0, 10], side: 'pair', from: 0.4, beats: 2 },
      ] },
    ],
    shoggoth_crush: [
      { from: 2, to: 50, does: heaved(0, 14, 14, { side: 'own', beats: 1.5 }) }, // it sways as it goes up, too high to stand
      { from: 64, to: 108, does: [{ bones: /^(chest|crown)$/, turn: [6, 0, 4], beats: 2, side: 'own', late: 0.06 }, { bones: /^flank(L|R|FL|FR)$/, turn: [0, 0, 10], side: 'pair', beats: 2.5 }] }, // and quakes from having come down
    ],
    shoggoth_eyes: [
      { from: 0, to: 40, does: [ // the eyes of it go all ways, and it heaves with them, until they are all on you
        { bones: /^eye\d*[02468]$/, turn: [14, 40, 0], side: 'own', beats: 1.5 },
        { bones: /^eye\d*[13579]$/, turn: [-14, -40, 0], side: 'own', beats: 1.5, from: 0.06 },
        ...heaved(-6, 0, 10, { side: 'own', beats: 1 }),
      ] },
      { from: 50, to: 90, does: heaved(-4, 14, -14, { side: 'own', beats: 1 }) },
    ],
    shoggoth_maw: [
      { from: 28, to: 77, does: [ // it gulps, and each gulp goes through it
        ...heaved(12, 0, 0, { side: 'own', beats: 2 }),
        { bones: /^flankFL$/, turn: [0, -13, 9], side: 'own', beats: 2, from: 0.04 }, // (not the one over the mouth, which has eyes in it)
        { bones: /^flank[LR]$/, turn: [0, -10, 13], side: 'pair', beats: 2, from: 0.1 },
      ] },
    ],
    shoggoth_train: [
      { from: 8, to: 62, does: heaved(0, 10, 13, { side: 'own', beats: 1 }) }, // it rocks on itself before it goes
      // As long as it comes on, everything on it that is not the train boils: its limbs are flung about, its flanks run in waves, its eyes swell and go.
      { from: 56, to: 130, loose: true, does: [
        { bones: /^podL\d_[0-5]$/, turn: [9, 0, 7], side: 'own', beats: 4.5, late: 0.03, hold: 0.7 }, { bones: /^podR\d_[0-5]$/, turn: [8, 0, -8], side: 'own', beats: 4, late: 0.03, hold: 0.7 },
        { bones: /^(flankFL|flankR|crestL)$/, turn: [0, 6, 7], size: [0.1, 0.08, 0.1], side: 'own', beats: 4, hold: 0.7 }, { bones: /^(flankFR|flankL|crestR)$/, turn: [0, -6, -7], size: [0.1, 0.08, 0.1], side: 'own', beats: 4, from: 0.07, hold: 0.7 },
        { bones: /^eye\d*[0369]$/, turn: [0, 0, 0], size: [0.3, 0.3, 0.3], side: 'own', beats: 5, hold: 0.7 }, { bones: /^eye\d*[147]$/, turn: [0, 0, 0], size: [0.3, 0.3, 0.3], side: 'own', beats: 4, from: 0.06, hold: 0.7 },
        { bones: /^eye\d*[258]$/, turn: [0, 0, 0], size: [0.3, 0.3, 0.3], side: 'own', beats: 4.5, from: 0.12, hold: 0.7 }, { bones: /^mawLip[UD]$/, turn: [7, 0, 0], side: 'own', beats: 3.5, hold: 0.7 },
      ] },
      { from: 68, to: 160, loose: true, does: [{ bones: /^mawThroat$/, turn: [0, 0, 0], size: [-0.93, -0.93, -0.93], side: 'own', hold: 0.75 }] }, // (its throat is drawn in behind the lip: run so far open, it came out through the roof of the mouth)
      { from: 118, to: 158, does: [{ bones: /^core$/, turn: [-9, 0, 0], side: 'own', hold: 0.2 }] }, // (it holds itself back to stop, or the front of it would go into the floor)
      { from: 146, to: 173, does: [{ bones: /^core$/, turn: [0, -10, 11], side: 'own', beats: 1 }, { bones: /^flank(L|R|FL|FR)$/, turn: [0, 0, 10], side: 'pair', beats: 2.5 }] },
    ],
    shoggoth_tekeli: [
      { from: 10, to: 78, does: [ // it works at the notes: rocked from side to side by them, and its flanks pumped like a bellows
        ...heaved(0, 10, 18, { side: 'own', beats: 2 }),
        { bones: /^flank[LR]$/, turn: [0, 12, 14], side: 'pair', beats: 4 },
      ] },
    ],
    shoggoth_ripple: [
      { from: 4, to: 40, does: heaved(-4, 10, 12, { side: 'own', beats: 1 }) },
      { from: 42, to: 89, does: [ // what it sent out along the floor goes through it as well
        { bones: /^flank(L|R|FL|FR)$/, turn: [0, 0, 13], side: 'pair', beats: 3 },
        { bones: /^(chest|crown)$/, turn: [6, 0, 6], side: 'own', beats: 2, late: 0.06 },
        { bones: /^crest[LR]$/, turn: [0, 0, 7], side: 'pair', beats: 3, from: 0.08 },
      ] },
    ],
    shoggoth_maw_burst: [{ from: 30, to: 79, does: [...heaved(12, 14, 0, { side: 'own', beats: 1.5 }), { bones: /^flankF[LR]$/, turn: [0, -12, 8], side: 'pair', beats: 2.5 }] }], // it chews on it
    stagger: [{ from: 6, to: 34, does: [...heaved(0, 14, 20, { side: 'own', beats: 1 }), { bones: /^flank[LR]$/, turn: [0, 0, 14], side: 'pair', beats: 1.5 }] }],
    phase: [
      { from: 4, to: 58, does: heaved(6, 12, 14, { side: 'own', beats: 1 }) }, // it sinks into itself, first upon the one side and then upon the other
      { from: 60, to: 122, does: [...heaved(0, 16, 14, { side: 'own', beats: 1.5 }), { bones: /^flank[LR]$/, turn: [0, 0, 12], side: 'pair', beats: 3 }] }, // it sways as it towers, and what is new in it pushes out its sides
    ],
    arrive: [
      { from: 40, to: 104, does: [...heaved(0, 12, 14, { side: 'own', beats: 1.5 }), { bones: /^flank[LR]$/, turn: [0, 0, 12], side: 'pair', beats: 3 }] }, // it wells up out of what lay there, unevenly
      { from: 100, to: 164, does: heaved(-6, 14, 14, { side: 'own', beats: 1 }) },
      { from: 160, to: 256, does: heaved(0, -18, 12, { side: 'own', beats: 1.5 }) }, // it casts about it for what is there
      { from: 256, to: 324, does: [...heaved(0, 12, 16, { side: 'own', beats: 2 }), { bones: /^flank[LR]$/, turn: [0, 12, 14], side: 'pair', beats: 4 }] }, // (its cry, as in the fight)
    ],
    death: [
      { from: 0, to: 26, does: [shaped({ maw: 0.6, mouths: 0.8 }, { hold: 0.35 }), { bones: /^mawThroat$/, turn: [0, 0, 0], size: [-0.6, -0.6, -0.6], side: 'own', hold: 0.5 }, ...heaved(-9, 0, 0, { side: 'own', hold: 0.2 }), { bones: /^eye\d+$/, turn: [0, 0, 0], size: [0.35, 0.35, 0.35], side: 'own', hold: 0.3 }] }, // (every mouth it has is open, and every eye, as the blow goes home)
      { from: 2, to: 40, does: heaved(0, 12, 16, { side: 'own', beats: 1 }) },
      { from: 50, to: 79, does: [{ bones: /^flank(L|R|FL|FR)$/, turn: [0, 0, 7], side: 'pair', beats: 2 }] }, // (what is left of it quakes, and lies)
    ],
  },
  hurt: { // nothing in it to break, and the size of a house: the blade sinks in, the ring runs out round it and is long about it, and the eyes on the way ride over it
    guard: 0, give: 1.4, draws: 1.25, pain: 0.9, clip: 0.35, slow: 0.75,
    knock: { far: 0.02, hz: 0.9, damp: 0.35, tilt: 8 },
    dent: { bones: /^(belly|core|chest|crown|crest[LR]|flank(L|R|FL|FR)|skirt[FBLR])$/, lies: /^skirt[FBLR]$/, push: 0.52, girth: 0.16, ball: 0.6, reach: 0.28, speed: 4, hz: 1.8, damp: 0.16, out: 0.12 },
    shrinks: [{ bones: /^pod[LR]\d_\d$/, by: 0.55, starts: 0.75 }], // (what was a bud in its side starts out of it as it is cut; a feeler that was out is drawn in)
    shy: [{ bones: /^pod[LR]\d_\d$/, deg: 13, reach: 0.4 }, { bones: /^eye\d+$/, deg: 35, after: 'foe', reach: 0.8 }],
    own: [
      { at: /^mass$/, not: /^(maw|eyes)$/, over: 1.3, does: [ // the side of it that was cut is heaved up over the place, and that lap of its foot drawn in
        { bones: /^flank(L|R|FL|FR)$/, turn: [0, 12, 9], hold: 0.2 },
        { bones: /^flank(L|R|FL|FR)$/, turn: [0, 0, 9], side: 'far', from: 0.12, beats: 2 },
        { bones: /^skirt[LR]$/, turn: [0, 18, 0], hold: 0.25, from: 0.04 },
        shaped({ pustules: 0.6, mouths: 0.8 }, { from: 0.06, to: 0.7, hold: 0.1 }), // (it boils up, and all the mouths in it cry out)
      ] },
      { at: /^maw$/, over: 1.35, does: [ // the top of it comes down over the mouth, and the sides are drawn in to it
        ...heaved(33, 0, 0, { side: 'own', hold: 0.35 }),
        { bones: /^flankF[LR]$/, turn: [0, -15, 0], side: 'pair', hold: 0.35, from: 0.05 },
        shaped({ maw: 0.95 }, { to: 0.34, hold: 0.4 }), // (cut, it gapes; and it is shut under that; and it has to gape once more)
        shaped({ maw: 0.45 }, { from: 0.55, to: 0.95, hold: 0.1 }),
      ] },
      { at: /^eyes$/, over: 1.25, does: [ // it snatches back at once from the blade, and the top of it is wrung away
        { bones: /^core$/, turn: [-15, 0, 0], side: 'own', along: true, to: 0.36 },
        ...heaved(-10, -32, 20, { hold: 0.3 }),
        { bones: /^core$/, turn: [0, 0, 4], beats: 3, from: 0.15 },
        ...putOut(), // (and the eyes in it go out, and form again)
      ] },
      rolledIn('0', [-8, 0, 12], [ // the crests are up at its top: that shoulder of it is pulled down out of sight, and the other stands up over it
        ...heaved(-12, 0, -22, { hold: 0.35 }),
        { bones: /^crest[LR]$/, turn: [0, 0, -12], size: [-0.16, -0.26, -0.16], from: 0.03, hold: 0.45 },
        { bones: /^crest[LR]$/, turn: [0, 0, 0], size: [0.16, 0.3, 0.16], side: 'far', from: 0.1, hold: 0.4 },
      ]),
      rolledIn('1', [6, -12, 0], [ // those in front it goes down over, as it goes down over what it eats
        ...heaved(30, -6, 0, { to: 0.9, hold: 0.4 }),
        { bones: /^(belly|skirtF)$/, turn: [0, 0, 0], size: [0.1, 0, 0.14], side: 'own', from: 0.1, to: 0.9, hold: 0.35 },
      ]),
      rolledIn('2', [6, -12, 0], [ // or rears back from, the lap of its foot drawn in, and falls forward again
        ...heaved(-28, 8, 4, { to: 0.66, hold: 0.4 }),
        ...heaved(14, 0, 0, { side: 'own', from: 0.6, to: 1, hold: 0.1 }),
        { bones: /^skirtF$/, turn: [0, 16, 0], from: 0.05, to: 0.7, hold: 0.3 },
      ]),
      rolledIn('3', [0, 12, 8], [ // and those of its sides: it slumps over the other way, and runs out under that
        ...heaved(0, 0, 34, { to: 0.92, hold: 0.42 }),
        { bones: /^flank(L|R|FL|FR)$/, turn: [0, 0, 0], size: [0.18, -0.1, 0.18], side: 'far', from: 0.08, to: 0.92, hold: 0.35 },
      ]),
      rolledIn('4', [0, 12, 8], [ // or comes round to the place with all its eyes
        ...heaved(4, 40, -12, { to: 0.94, hold: 0.45 }),
      ], 1.45),
      rolledIn('5', [0, 12, 8], [ // or sinks on its foot round it, and boils, and every mouth of it cries out
        { bones: /^(core|chest)$/, turn: [0, 0, 0], size: [0.1, -0.16, 0.1], side: 'own', to: 0.9, hold: 0.4 },
        ...heaved(6, -14, -14, { to: 0.9, hold: 0.35 }),
        shaped({ pustules: 0.7, mouths: 0.9 }, { from: 0.06, to: 0.85, hold: 0.25 }),
      ]),
    ],
  },
  habits: [ // it is never one shape for long: a side of it swells out and sinks in again, the top of it is heaved up and comes round, a few of its feelers feel about them, and the eyes in it roll
    { every: [2.4, 5.5], over: 3.2, does: [{ bones: /^flank(L|FL|R|FR)$/, turn: [0, 14, 15], hold: 0.2 }, { bones: /^core$/, turn: [0, -8, 7], hold: 0.2, from: 0.05 }, { bones: /^crest[LR]$/, turn: [0, 0, 10], from: 0.15 }] },
    { every: [4, 8], over: 4.2, does: heaved(-11, 20, 18, { hold: 0.15 }) },
    { every: [2.5, 5.5], over: 2.8, does: [{ bones: /^pod[LR][03]_\d$/, turn: [-8, 5, 9], late: 0.06 }] },
    { every: [2.5, 5.5], over: 2.6, does: [{ bones: /^pod[LR][15]_\d$/, turn: [6, -9, 5], late: 0.06 }] },
    { every: [2.5, 5.5], over: 3, does: [{ bones: /^pod[LR][24]_\d$/, turn: [-7, -6, 7], late: 0.06, beats: 1 }] },
    { every: [1.8, 4.5], over: 1.2, does: [{ bones: /^eye\d*[02468]$/, turn: [10, 38, 0], side: 'own', hold: 0.55 }, { bones: /^eye\d*[13579]$/, turn: [-12, -34, 0], side: 'own', hold: 0.5, from: 0.1 }] },
  ],
};
