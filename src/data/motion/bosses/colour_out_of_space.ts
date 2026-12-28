/**
 * Only by analogy a colour, and only by analogy a body: a column of it that seethes and laps, leans into its way as a flame does, and is
 * never twice of one shape. How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import type { Motion, MotionStroke } from '../motionTypes';

type When = Omit<MotionStroke, 'bones' | 'turn'>;

/** All its licks lean out from the middle of it, `deg` at each joint (less than nought: they are drawn in to it): it flares, or stands up thin. Each stands in a plane of its own, so each goes its own way out. */
const flares = (deg: number, when: When): readonly MotionStroke[] => [
  { ...when, bones: /^lick[019][abc]$/, turn: [deg, 0, 0], side: 'own' },
  { ...when, bones: /^lick[4567][abc]$/, turn: [-deg, 0, 0], side: 'own' },
  { ...when, bones: /^lick[1234][abc]$/, turn: [0, 0, -deg], side: 'own' },
  { ...when, bones: /^lick[6789][abc]$/, turn: [0, 0, deg], side: 'own' },
];

/** The column bends, and its licks with it, on both sides of it: they hang from its foot, and would stand where they were. */
const bends = (x: number, z: number, when: When = {}): readonly MotionStroke[] => [
  { late: 0.04, ...when, bones: /^s[0-4]$/, turn: [x, 0, z] },
  { late: 0.06, ...when, bones: /^lick\d[abc]$/, turn: [1.5 * x, 0, 1.5 * z] },
  { late: 0.06, ...when, bones: /^lick[0-46-9][abc]$/, turn: [1.5 * x, 0, 1.5 * z], side: 'far' },
];

/** It winds: the foot of it goes one way and the head of it the other, and then about. */
const winds = (z: number, when: When): readonly MotionStroke[] => [
  { ...when, bones: /^s[01]$/, turn: [0, 0, z], side: 'own' },
  { ...when, bones: /^s[2-4]$/, turn: [0, 0, -1.2 * z], side: 'own' },
  { ...when, bones: /^lick\d[a]$/, turn: [0, 0, 1.8 * z], side: 'own' },
  { ...when, bones: /^lick\d[bc]$/, turn: [0, 0, -1.8 * z], side: 'own' },
];

/** Both arms of it at once, that are not arms: `up` from where they lie, and `on` ahead of it. */
const reaches = (up: number, on: number, when: When): MotionStroke => ({ late: 0.05, ...when, bones: /^arm[LR][abc]$/, turn: [0, -on, up], side: 'pair' });

/** All of it sinks into the ground it came out of, or stands up from it, so much of its height. */
const rises = (up: number, when: When): MotionStroke => ({ ...when, bones: /^whorl$/, turn: [0, 0, 0], move: [0, up, 0] });

/** "Seething, feeling, lapping, reaching": a slow stirring climbs it, every lick laps on its own time, and the currents creep. `far` times as wide, and `pace` times as quick. */
const seethes = (far: number, pace: number): Motion['waves'] => [
  { bones: /^s[0-4]$/, deg: 6 * far, every: 3.3 / pace, late: 0.17, axes: [0.8, 1] },
  { bones: /^lick\d[abc]$/, deg: 4.6 * far, every: 2.6 / pace, late: 0.16, deeper: 1.25, axes: [1, 0.8] },
  { bones: /^arm[LR][abc]$/, deg: 8 * far, every: 4.1 / pace, late: 0.17, deeper: 1.15, axes: [0.8, 1] },
  { bones: /^stream\d[abc]$/, deg: 6 * far, every: 2.9 / pace, late: 0.2, axes: [1, 0.35] },
];

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'whorl', limbs: /^arm[LR][abc]$/ },
  trails: { bones: /^stream\d[abc]$/, lifts: 0.2 }, // (it glides, for it is light and no thing; but what runs out of it over the ground is left behind, and drawn in after it)
  lean: { start: 0.8, pace: 10, most: 17 },
  hover: { far: 0.014, up: 0.014, every: 4.4 },
  waves: seethes(1, 1),
  adds: {
    colour_well: [ // it goes down to the ground and presses on it, and what it calls comes up with it
      { from: 0, to: 46, does: [rises(-0.055, { hold: 0.3 }), ...flares(-3.5, { hold: 0.3 }), reaches(-12, 0, { hold: 0.3 })] },
      { from: 30, to: 81, does: [rises(0.03, { to: 0.8, hold: 0.15 }), ...flares(8, { hold: 0.12, late: 0.06 }), reaches(15, 0, { hold: 0.2 })] },
    ],
    colour_blight: [ // it lies far over to one side, and is flung to the other as a piece of it comes away
      { from: 0, to: 48, does: [...bends(-1.5, 5, { hold: 0.35 }), ...flares(-3, { hold: 0.35 }), { bones: /^armL[abc]$/, turn: [0, 0, -9], hold: 0.35, side: 'own' }] },
      { from: 36, to: 99, does: [...bends(2, -5, { hold: 0.15 }), { bones: /^armL[abc]$/, turn: [0, -10, 18], to: 0.8, hold: 0.2, late: 0.05, side: 'own' }] },
    ],
    colour_draw: [ // it reaches out for him with all it has, and all of it goes in upon itself, and again
      { from: 0, to: 46, does: [reaches(18, 14, { hold: 0.35 }), ...flares(6, { hold: 0.3, late: 0.04 })] },
      { from: 36, to: 97, does: [...flares(-7, { beats: 2, late: 0.03 }), reaches(-13, 10, { beats: 2 }), { bones: /^whorl$/, turn: [0, 26, 0], hold: 0 }] },
    ],
    colour_bloom: [ // it is drawn in to its heart before it opens, and what it has flung out sinks back to it wavering
      { from: 0, to: 40, does: [...flares(-3.5, { hold: 0.4, late: 0.02 }), reaches(-10, 0, { hold: 0.4 })] },
      { from: 50, to: 93, does: [...bends(1, 4.5, { beats: 1, late: 0.08 }), reaches(13, 0, { hold: 0.1 })] },
    ],
    colour_flare: [{ from: 43, to: 86, does: [...bends(1, -4.5, { beats: 1, late: 0.08 }), reaches(12, 0, { hold: 0.1 })] }],
    stagger: [{ from: 0, to: 34, does: [rises(-0.1, { hold: 0.35 }), ...bends(-4, 0, { hold: 0.2 }), ...bends(0, 8, { beats: 1, late: 0.05 }), reaches(20, 0, { hold: 0.2 })] }], // its hold on itself goes: it sinks, and reels over one side of it and the other
    phase: [ // it "began to weave itself into fantastic suggestions of shape": over to one side and to the other, what it has of arms flung up
      { from: 4, to: 62, does: [...bends(-1, 6, { beats: 1, late: 0.1 }), { bones: /^armL[abc]$/, turn: [0, -8, 24], hold: 0.25, late: 0.05, side: 'own' }] },
      { from: 40, to: 96, does: [...bends(1.5, -5.5, { hold: 0.2, late: 0.1 }), { bones: /^armR[abc]$/, turn: [0, 8, -24], hold: 0.25, late: 0.05, side: 'own' }] },
    ],
    arrive: [ // and so it does as it first stands up: no shape of them holds
      { from: 120, to: 232, does: [...bends(1, 5.5, { beats: 1, late: 0.12 }), { bones: /^armR[abc]$/, turn: [0, 6, -20], from: 0.3, late: 0.05, side: 'own' }] },
      { from: 196, to: 316, does: [...bends(-1.5, -5, { beats: 1, late: 0.12 }), reaches(17, 6, { from: 0.25, to: 0.85 })] },
    ],
    colour_shaft: [{ from: 36, to: 126, does: [...flares(6, { beats: 3, late: 0.05 }), ...bends(0, 4, { beats: 2 })] }], // what is left of it at the foot of the shaft boils
    colour_shaft_2: [{ from: 16, to: 110, does: [...flares(6, { beats: 3, late: 0.05 }), ...bends(0, -4, { beats: 2 })] }],
  },
  soft: [{ bones: /^(s[1-4]|lick\d[bc]|arm[LR][bc]|stream\d[bc])$/, hz: 1.7, damp: 0.42, share: 0.3, most: 12 }],
  hurt: { // there is nothing there for steel: where the blade goes through, that much of it is carried off after it as smoke is by a hand, but its foot stays in its well; it is drawn together again, thin, and then it flares
    guard: 0, pain: 0, give: 0.6, draws: 0.4, back: 1.2, knock: { far: 0.045, hz: 1.1, damp: 0.6, tilt: 3, spin: 5 },
    dent: { bones: /^(s[1-4]|lick\d[bc]|arm[LR][abc]|stream\d[abc])$/, push: 0.63, girth: 0.2, reach: 0.2, speed: 5, hz: 1.35, damp: 1, parts: true, out: 0.3 },
    own: [
      { not: /^(arm[LR]|stream)$/, over: 1.2, does: [...flares(-4, { from: 0.04, to: 0.4, hold: 0.2, late: 0.02 }), ...flares(9, { from: 0.32, hold: 0.12, late: 0.05 })] },
      { at: /^arm[LR]$/, over: 1.5, does: [{ bones: /^arm[LR][abc]$/, turn: [0, 4, -16], to: 0.8, hold: 0.25, late: 0.03 }, { bones: /^arm[LR][abc]$/, turn: [0, 14, -20], side: 'far', from: 0.1, hold: 0.35, late: 0.04 }, ...bends(1, -3, { from: 0.1, hold: 0.35 })] },
      { at: /^stream$/, over: 1.4, does: [{ bones: /^whorl$/, turn: [0, 0, 0], move: [0, -0.06, 0], hold: 0.25 }, { bones: /^stream\d[abc]$/, turn: [-16, 0, 0], beats: 2, late: 0.07, side: 'own' }] },
    ],
  },
  habits: [ // It flares, as a fire does with no wind; it weaves itself into the suggestion of a shape; an arm of it goes up, and is not an arm.
    { every: [3, 6.5], over: 2, does: flares(7, { hold: 0.2, late: 0.07 }) },
    { every: [2.5, 5.5], over: 2.4, does: winds(6, { beats: 1, late: 0.07 }) },
    { every: [3.5, 7.5], over: 1.9, does: [{ bones: /^arm[LR][abc]$/, turn: [-10, 0, 15], late: 0.06 }] },
  ],
  later: [ // the more it has drunk, the less it is held together
    { from: 1, waves: seethes(1.15, 1.15) },
    { from: 2, waves: seethes(1.3, 1.4) },
  ],
};
