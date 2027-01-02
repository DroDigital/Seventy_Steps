/**
 * A congeries of bubbles that rolls: the lip of it goes the way it goes, the skirts run back along it, and what it puts out comes after.
 * Whatever the rest of it does its foot keeps to the floor, as a thing's would that is all slime; what is flung about is the top of it.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import { putOut, shaped } from '../motionShapes';
import type { Motion, MotionAdd, MotionStroke } from '../motionTypes';

/** Its clip tips it up as one block, `tips` degrees back, and holds it so: the foot of it is laid level again, its skirts run down to the floor (`hangs` degrees), and it is let down so far. */
const planted = (from: number, to: number, tips: number, hangs: number, hold: number, down = 0): MotionAdd => ({
  from, to,
  does: [
    { bones: /^belly$/, turn: [tips, 0, 0], side: 'own', hold },
    { bones: /^skirtF$/, turn: [hangs, 0, 0], side: 'own', hold },
    { bones: /^skirtB$/, turn: [-0.6 * Math.abs(hangs), 0, 0], side: 'own', hold },
    { bones: /^skirt[LR]$/, turn: [0, 0, -0.8 * Math.abs(hangs)], side: 'pair', hold },
    { bones: /^$/, turn: [0, 0, 0], move: [0, -down, 0], side: 'own', hold },
  ],
});

/** It is heaved over its foot, which stays: the bulk of it first, and the top of it after that and further. */
const heaved = (x: number, y: number, z: number, more: Partial<MotionStroke> = {}): readonly MotionStroke[] => {
  const { from = 0, to = 1 } = more;
  return [
    { ...more, bones: /^core$/, turn: [0.45 * x, 0.45 * y, 0.45 * z] },
    { ...more, bones: /^belly$/, turn: [-0.45 * x, -0.45 * y, -0.45 * z] },
    { ...more, bones: /^crown$/, turn: [0.75 * x, 0.75 * y, 0.75 * z], from: from + 0.08 * (to - from) },
  ];
};

/** The side of it that was cut comes up. */
const RISES: MotionStroke = { bones: /^flank[LR]$/, turn: [0, 8, 0], size: [0.36, 0.2, 0.32], to: 0.85, hold: 0.62 };

export const MOTION: Motion = {
  ...MASS,
  rig: { hips: 'core', trunk: ['crown'], limbs: /^pod[LR]\d_\d$/, rides: /^eye\d+$/ },
  surges: /^(core|belly|crown|flank[LR]|skirt[FBLR])$/,
  sole: { of: /^(root|core|belly|flank[LR]|skirt[FBLR])$/, lobes: 8, high: 0.32 },
  waves: [
    { bones: /^(core|crown)$/, deg: 1.8, every: 6, late: 0.24 },
    { bones: /^pod[LR]\d_\d$/, deg: 4.5, every: 4, late: 0.17, deeper: 1.12 },
  ],
  swells: [{ bones: /^(core|belly|crown|flank[LR]|skirt[FBLR])$/, much: 0.085, every: 4, late: 0.2 }],
  lean: { start: -0.6, pace: -7, most: 9 }, // (it is not carried by its feet but by its foot: that goes first, and the top of it is dragged after, and rides on over it as it stops)
  slips: 0.5,
  soft: [
    { bones: /^crown$/, hz: 1.6, damp: 0.2, share: 0.6, most: 12 },
    { bones: /^flank[LR]$/, hz: 2, damp: 0.22, share: 0.5, most: 11 },
    { bones: /^pod[LR]\d_[1-4]$/, hz: 2.2, damp: 0.3, share: 0.35, most: 14 },
  ],
  adds: {
    shog_slam: [
      planted(0, 60, 22, 32, 0.04, 0.06), // it draws itself up out of its own foot...
      planted(32, 73, -8, -10, 0.1, 0.02), // ...comes down over it, and the back of it is let down after...
      { from: 42, to: 73, does: [{ bones: /^crown$/, turn: [9, 0, 0], beats: 1.5, side: 'own' }, { bones: /^flank[LR]$/, turn: [0, 0, 12], beats: 2, side: 'pair' }] }, // ...and quakes
    ],
    shog_pipe: [
      planted(0, 98, 9, 16, 0.5, 0.01),
      { from: 26, to: 92, does: [ // it works at the notes: rocked from side to side by them, and its flanks pumped like a bellows
        ...heaved(4, 10, 17, { side: 'own', beats: 2.5 }),
        { bones: /^flank[LR]$/, turn: [0, 14, 15], side: 'pair', beats: 5, from: 0.05 },
      ] },
    ],
    shog_engulf: [
      { from: 0, to: 26, does: heaved(-9, 0, 0, { side: 'own', hold: 0.2 }) },
      { from: 36, to: 76, does: [ // it shuts upon what it had, and swallows
        ...heaved(17, 0, 0, { side: 'own', hold: 0.2 }),
        { bones: /^flank[LR]$/, turn: [0, -18, 0], side: 'pair', hold: 0.2, from: 0.06 },
        { bones: /^flank[LR]$/, turn: [0, 0, 12], side: 'pair', from: 0.4, beats: 2 },
      ] },
    ],
    shog_pustules: [
      { from: 4, to: 36, does: [{ bones: /^flank[LR]$/, turn: [0, 0, 7], side: 'pair', beats: 5 }, { bones: /^crown$/, turn: [0, 9, 0], side: 'own', beats: 4 }] }, // it strains with them...
      { from: 42, to: 78, does: heaved(6, 14, 12, { side: 'own', beats: 1.5 }) }, // ...and rolls as it goes slack
    ],
    stagger: [{ from: 10, to: 34, does: [...heaved(0, 12, 17, { side: 'own', beats: 1.5 }), { bones: /^flank[LR]$/, turn: [0, 0, 15], side: 'pair', beats: 2.5 }] }],
    death: [
      planted(0, 26, 7, 12, 0.3, 0.01),
      { from: 46, to: 79, does: [{ bones: /^crown$/, turn: [6, 0, 8], side: 'own', beats: 1.5 }, { bones: /^flank[LR]$/, turn: [0, 0, 8], side: 'pair', beats: 2, from: 0.05 }] }, // (what is left of it quakes, and lies)
    ],
    shog_slime: [planted(2, 50, 6, 13, 0.5), { from: 30, to: 70, does: [ // (its throat is drawn in as it throws: it stood out through the skin over the open mouth; and all of it goes after what it throws, and slops back)
      { bones: /^mawThroat$/, turn: [0, 0, 0], size: [-0.75, -0.75, -0.75], side: 'own', hold: 0.6 },
      ...heaved(-8, 0, 0, { side: 'own', to: 0.36, hold: 0.2 }),
      ...heaved(13, 0, 0, { side: 'own', from: 0.34, hold: 0.15 }),
    ] }],
    shog_lash: [{ from: 0, to: 26, does: heaved(-3, -22, 15, { side: 'own', hold: 0.1 }) }],
    shog_lash_2: [{ from: 0, to: 22, does: heaved(-3, 24, -16, { side: 'own', hold: 0 }) }, { from: 22, to: 56, does: heaved(4, -24, 16, { side: 'own', hold: 0 }) }],
  },
  hurt: { // nothing in it to break: the blade sinks in, the dent runs out round it in a ring, the far side swells as the near one caves, and it is long in coming to rest
    guard: 0, give: 1.3, draws: 1.25, pain: 0.6, clip: 0.4,
    knock: { far: 0.03, hz: 1.3, damp: 0.4 },
    dent: { bones: /^(core|belly|crown|flank[LR]|skirt[FBLR])$/, lies: /^skirt[FBLR]$/, push: 0.6, girth: 0.17, ball: 0.62, reach: 0.3, speed: 4, hz: 1.9, damp: 0.16, out: 0.12 },
    shrinks: [{ bones: /^pod[LR]\d_\d$/, by: 0.55, starts: 0.7 }], // (what was a bud in its side starts out of it as it is cut; a feeler that was out is drawn in)
    shy: [{ bones: /^pod[LR]\d_\d$/, deg: 17, reach: 0.5 }, { bones: /^eye\d+$/, deg: 35, after: 'foe', reach: 0.8 }],
    own: [
      { at: /^mass$/, not: /^(maw|eyes)$/, over: 1.5, does: [ // the side of it that was cut is heaved up over the place, and that lap of its foot drawn in
        { bones: /^(core|belly|crown)$/, turn: [0, 0, 0], size: [0.07, -0.11, 0.07], side: 'own', to: 0.6, hold: 0.25 }, // (it goes down under that, and out)
        { bones: /^flank[LR]$/, turn: [0, 12, 9], hold: 0.2 },
        { bones: /^flank[LR]$/, turn: [0, 0, 9], side: 'far', from: 0.12, beats: 2 },
        { bones: /^skirt[LR]$/, turn: [0, 22, 0], hold: 0.25, from: 0.04 },
        shaped({ pustules: 0.85 }, { from: 0.1, to: 0.9, hold: 0.2 }), // (and it boils up)
      ] },
      { at: /^maw$/, over: 1.6, does: [ // the top of it comes down over the mouth, and the sides are drawn in to it
        { bones: /^core$/, turn: [11, 0, 0], side: 'own', hold: 0.35 },
        { bones: /^belly$/, turn: [-11, 0, 0], side: 'own', hold: 0.35 },
        { bones: /^crown$/, turn: [13, 0, 0], side: 'own', hold: 0.3, from: 0.05 },
        { bones: /^flank[LR]$/, turn: [0, -15, 0], side: 'pair', hold: 0.35, from: 0.05 },
        shaped({ maw: 0.95 }, { to: 0.34, hold: 0.4 }), // (cut, it gapes; and it is shut under that; and it has to gape once more)
        shaped({ maw: 0.45 }, { from: 0.55, to: 0.95, hold: 0.1 }),
      ] },
      { at: /^eyes$/, over: 1.4, does: [ // the top of it is wrung away
        { bones: /^core$/, turn: [0, -9, 6], hold: 0.3 },
        { bones: /^belly$/, turn: [0, 9, -8], hold: 0.3 },
        { bones: /^crown$/, turn: [-6, -22, 9], hold: 0.3, from: 0.03 },
        { bones: /^crown$/, turn: [0, 0, 5], beats: 3, from: 0.15 },
        ...putOut(), // (and the eyes in it go out, and form again)
      ] },
      // What is cut of its limbs is a bud of it, and there is a whole side of it under that: the side comes up in a boss with the limb at the top of it, and the rest of it goes off from there, by where that is.
      { at: /^pod[LR]0$/, over: 1.6, does: [ // before: it rears, the whole front of it drawn up and back off the floor of the place, and comes down again
        RISES,
        ...heaved(-36, 12, 6, { to: 0.7, hold: 0.45 }),
        ...heaved(13, 0, 0, { side: 'own', from: 0.6, to: 1, hold: 0.1 }),
        { bones: /^skirtF$/, turn: [0, 20, 0], from: 0.05, to: 0.7, hold: 0.3 },
      ] },
      { at: /^pod[LR]1$/, over: 1.6, does: [ // at its side: it slumps right over the other way, and the far side runs out under that
        RISES,
        ...heaved(2, 0, 42, { to: 0.9, hold: 0.45 }),
        { bones: /^flank[LR]$/, turn: [0, 0, 0], size: [0.2, -0.12, 0.2], side: 'far', from: 0.08, to: 0.9, hold: 0.3 },
        { bones: /^skirt[LR]$/, turn: [0, 0, 14], side: 'far', from: 0.1, to: 0.9, hold: 0.3 },
      ] },
      { at: /^pod[LR]2$/, over: 1.7, does: [ // behind: the top of it is wrung round to the place, eyes and all, and it goes down on its foot over that
        RISES,
        ...heaved(8, 46, -20, { to: 0.9, hold: 0.5 }),
        { bones: /^(core|belly)$/, turn: [0, 0, 0], size: [0.12, -0.14, 0.12], side: 'own', from: 0.1, to: 0.9, hold: 0.4 },
      ] },
    ],
  },
  habits: [ // it is never one shape for long: a side of it swells out and sinks in again, the top of it is heaved up and comes round, a lap of its foot feels its way out over the floor, and the eyes in it roll
    { every: [1.6, 3.6], over: 2.8, does: [{ bones: /^flank[LR]$/, turn: [0, 17, 16], size: [0.26, 0.16, 0.22], hold: 0.2 }, { bones: /^core$/, turn: [0, -6, 6], hold: 0.2, from: 0.05 }, { bones: /^belly$/, turn: [0, 6, -6], hold: 0.2, from: 0.05 }, { bones: /^pod[LR]\d_\d$/, turn: [-9, 0, 9], late: 0.06 }] },
    { every: [3.5, 7], over: 3.2, does: [{ bones: /^crown$/, turn: [-10, 20, 17], size: [-0.1, 0.24, -0.1], hold: 0.2 }, { bones: /^core$/, turn: [-3, 0, 6], from: 0.05 }, { bones: /^belly$/, turn: [3, 0, -6], from: 0.05 }] },
    { every: [5, 10], over: 3, does: [{ bones: /^crown$/, turn: [7, 0, -6], size: [0.16, -0.26, 0.16], hold: 0.3 }, { bones: /^(belly|skirt[FB])$/, turn: [0, 0, 0], size: [0.1, -0.06, 0.1], from: 0.12, hold: 0.25 }] }, // (it sags, and is drawn up again)
    { every: [5, 11], over: 2.6, does: [shaped({ maw: 0.5 }, { hold: 0.15 }), { bones: /^mawLip[LR]$/, turn: [0, 9, 0], beats: 2 }] }, // (and a mouth begins in it, works, and is not wanted)
    { every: [3, 7], over: 2.4, does: [{ bones: /^skirtF$/, turn: [0, 18, 0], beats: 1 }, { bones: /^skirt[LR]$/, turn: [0, 24, 0], from: 0.08, beats: 1 }] },
    { every: [1.8, 4.5], over: 1.1, does: [{ bones: /^eye(0|2|5|7|9|11)$/, turn: [10, 40, 0], hold: 0.55 }, { bones: /^eye(1|3|4|6|8|10)$/, turn: [-14, -34, 0], hold: 0.5, from: 0.1 }] },
    { every: [4, 9], over: 3.6, does: [shaped({ pustules: 0.35 }, { hold: 0.2 })] }, // (it comes up in boils, and they sink in again: no more than as it runs, for full they are a blow of its)
  ],
};
