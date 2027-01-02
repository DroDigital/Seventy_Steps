/**
 * He goes as nothing with feet goes, with no step and no lean. Something is under the one cloth, and it is never quite the same thing; it is
 * very old, and it is courteous. At the last he stops, his cloth as if it were carved.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion, MotionStroke } from '../motionTypes';

/** The twelve columns of the skirt, by how far round him each hangs (degrees from straight ahead to his left). */
const SKIRT = Array.from({ length: 12 }, (_, k): [string, number] => [`k${String(k).padStart(2, '0')}`, 15 + 30 * k]);

/** The `joint` of each of them swung out from him (less than nought: in, where there is nothing), so many degrees. */
const out = (joint: string, deg: number, more: Partial<MotionStroke> = {}): MotionStroke[] =>
  SKIRT.map(([name, round]) => {
    const a = (round * Math.PI) / 180;
    return { bones: new RegExp(`^${name}${joint}$`), turn: [-deg * Math.cos(a), 0, deg * Math.sin(a)], side: 'own', ...more };
  });

/** All of the length of him bowed to you from the middle of the cloth, the head last and furthest, and what he holds let down with it. */
const BOWS = (deg: number, more: Partial<MotionStroke> = {}): MotionStroke[] => [
  { bones: /^sp[2-5]$/, turn: [deg * 0.13, 0, 0], late: 0.03, ...more },
  { bones: /^sp6$/, turn: [deg * 0.2, 0, 0], ...more, from: (more.from ?? 0) + 0.08 },
  { bones: /^sp7$/, turn: [deg * 0.28, 0, 0], ...more, from: (more.from ?? 0) + 0.12 },
];

/** "Certain motions of his robe which may or may not have involved the lifting of an arm or some homologous member": the left fold leaves the sphere to the other, and is raised. */
const SIGNS = (much: number, more: Partial<MotionStroke> = {}): MotionStroke[] => [
  { bones: /^foldL[0-2]$/, turn: [-20 * much, 7 * much, 5 * much], side: 'own', hold: 0.3, ...more },
  { bones: /^foldL[3-7]$/, turn: [32 * much, 0, 0], side: 'own', hold: 0.25, late: 0.015, ...more, from: (more.from ?? 0) + 0.04 }, // (what is past the arm, if it is one, hangs)
];

const HURT: NonNullable<Motion['hurt']> = { // no horror, no malice, no pain: the cloth takes the blow, and whatever stands under it is found to be standing otherwise
  guard: 0, pain: 0, give: 1.5, back: 0.7, damp: 1.1, looks: 0.25, clip: 0.6, draws: 0, knock: { far: 0.02, hz: 0.9, damp: 0.8 },
  dent: { bones: /^(sp\d|sh\d|k\d\d\d|fold[LR][0-3])$/, push: 0.07, girth: 0.2, reach: 0.3, speed: 1.6, hz: 1, damp: 0.3, over: true },
  own: [
    { at: /^head$/, over: 1.2, does: [ // the head that was under it is not there: the crown of the cloth falls in, hangs over the way the blow went, and is filled again from below
      { bones: /^sp7$/, turn: [-15, 0, 0], along: true, hold: 0.5, to: 0.62 },
      { bones: /^sp6$/, turn: [-14, 0, 0], along: true, hold: 0.5, to: 0.7 },
      { bones: /^sp7$/, turn: [0, 0, 0], size: [0.1, -0.3, 0.1], to: 0.75, hold: 0.55 },
      { bones: /^sp6$/, turn: [0, 0, 0], size: [0.06, -0.3, 0.06], to: 0.8, hold: 0.55 },
      { bones: /^sh5$/, turn: [0, 0, 0], size: [0.2, 0.4, 0.2], from: 0.72, hold: 0.2 },
    ] },
    { at: /^trunk$/, not: /^(folds|sphere)$/, over: 1.2, does: [ // struck in the breast, the middle of it goes in as a curtain's does, and a shoulder comes up where there was none
      { bones: /^sp[1-3]$/, turn: [-5.5, 0, 0], along: true, to: 0.5, hold: 0.3 },
      { bones: /^sp[4-6]$/, turn: [9, 0, 0], along: true, to: 0.55, hold: 0.3, late: 0.02 },
      { bones: /^k\d\d0$/, turn: [12, 0, 0], along: true, side: 'own', to: 0.52, hold: 0.3 }, // (the skirt hangs from it as it hung)
      { bones: /^k\d\d[12]$/, turn: [-6, 0, 0], along: true, side: 'own', beats: 1.5, late: 0.05, from: 0.1 },
      { bones: /^sh[0-3]$/, turn: [0, 0, 0], size: [0.6, 0.45, 0.6], from: 0.12, hold: 0.4 },
      { bones: /^sh[0-3]$/, turn: [0, 0, 0], size: [-0.4, -0.35, -0.4], side: 'far', hold: 0.4 },
    ] },
    { at: /^limb$/, over: 1.3, does: [ // there are no legs in it: the skirt swings from the blow like a bell, and he above it is as he was
      { bones: /^k\d\d[0-3]$/, turn: [7, 0, 0], along: true, side: 'own', beats: 1.5, late: 0.035, hold: 0 },
      { bones: /^k\d\d[0-2]$/, turn: [6, 0, 0], along: true, to: 0.4, late: 0.03, hold: 0.1 },
    ] },
    { at: /^folds$/, over: 1.2, does: [ // the left one is beaten off the sphere, hangs as an empty sleeve does, and is laid about it again; the right has the weight of it, and goes down under that and is raised
      { bones: /^foldL[0-2]$/, turn: [1, 8, 4], hold: 0.4, late: 0.01, to: 0.85 },
      { bones: /^foldL[3-7]$/, turn: [22, 0, 11], hold: 0.45, late: 0.02, to: 0.8 },
      { bones: /^foldL[3-6]$/, turn: [0, 5, 0], beats: 2, late: 0.03 },
      { bones: /^foldR[0-2]$/, turn: [-1, 6, 0], hold: 0.35, to: 0.75 },
      { bones: /^foldR[3-6]$/, turn: [5, 0, 0], hold: 0.35, to: 0.75, late: 0.01 },
      { bones: /^fold[LR][0-2]$/, turn: [4, 0, 0], side: 'far', hold: 0.3, from: 0.04, to: 0.85 },
      { bones: /^sp[4-7]$/, turn: [0, 0, 4], from: 0.05, hold: 0.3, late: 0.03 }, // (and he goes over a little to that side, as a scale does)
    ] },
    { at: /^sphere$/, over: 1.4, does: [ // it is metal, and heavy: it swings in what it lies in, and he bows his head to it
      { bones: /^fold[LR][0-2]$/, turn: [-3, -9, 0], beats: 2, hold: 0.5, to: 0.75 }, // (from side to side, both the folds with it)
      { bones: /^fold[LR][0-2]$/, turn: [-3, -9, 0], side: 'far', beats: 2, hold: 0.5, to: 0.75 },
      { bones: /^sp[1-6]$/, turn: [0, 0, -1.8], beats: 2, hold: 0.5, to: 0.75, late: 0.03 },
      ...BOWS(24, { from: 0.14, hold: 0.4 }),
    ] },
  ],
};

/** "Petrifiedly fixed": the cloth gives nowhere. All of him swings from the blow in one piece, as a thing of stone does that hangs in the air, for a long while; and where it was struck says which way. */
const STOPPED: NonNullable<Motion['hurt']> = {
  guard: 0, pain: 0, give: 0.8, damp: 1.5, looks: 0, clip: 0, draws: 0, knock: { far: 0.055, hz: 0.6, damp: 0.2, tilt: 7, spin: 34 },
  own: [{ at: /^limb$/, over: 1.9, does: [ // struck low, his foot goes from under him and his head comes the other way: he swings as a bell does, and back past where he hung
    { bones: /^sp0$/, turn: [9, 0, 0], along: true, hold: 0.2, to: 0.62 },
    { bones: /^sp0$/, turn: [-4, 0, 0], along: true, hold: 0.2, from: 0.5 },
  ] }],
};

export const MOTION: Motion = {
  rig: { hips: 'sp0', trunk: ['sp1', 'sp2', 'sp3', 'sp4', 'sp5'], neck: ['sp6'], head: 'sp7', limbs: /^k\d\d\d$/ },
  steps: null,
  hover: { far: 0.004, up: 0.009, every: 6 },
  darts: true, // (there are no feet under the cloth to gather for a spring: he is only no longer there)
  gaze: { chest: 0.3, yaw: 34, up: 6, down: 16, hz: 0.55 },
  holds: [{ thing: 'sphere', by: ['foldR7'] }], // (it lies in both the folds: this one has it when the other lets go)
  waves: [
    { bones: /^sp[1-6]$/, deg: 0.8, every: 7, late: 0.1 },
    { bones: /^k\d\d[0-2]$/, deg: 1.3, every: 5.2, late: 0.14, still: 0.4 },
  ],
  bends: [{ bones: /^k\d\d[1-4]$/, most: 14 }], // (one cloth, and no legs: as he is gone aside its hem would else be folded up on the floor like feet)
  soft: [
    { bones: /^sp7$/, hz: 1.4, damp: 0.5, share: 0.25, most: 7 },
    { bones: /^fold[LR][0-2]$/, hz: 1.8, damp: 0.5, share: 0.1, most: 5 }, // (what they hold is heavy, and swings in them; their ends keep hold of it)
  ],
  adds: {
    arrive: [
      { from: 6, to: 190, does: [ // a length of cloth, hung in the air by its middle: it turns there, as what hangs by a thread does, and its ends come after
        { bones: /^sp[1-3]$/, turn: [0, 9, 0], beats: 2, hold: 0.5, side: 'own' },
        { bones: /^sp[4-7]$/, turn: [2, 5, 3], beats: 2, hold: 0.5, late: 0.03, side: 'own' },
        { bones: /^k\d\d[0-3]$/, turn: [3, 0, 4], beats: 2.5, hold: 0.5, late: 0.05, side: 'own' },
        { bones: /^k\d\d[0-4]$/, turn: [0, 0, 0], size: [1.3, 0, 1.3], hold: 0.8, side: 'own' }, // (one cloth down to its hem: the clip draws its columns in to a bunch of strips)
      ] },
      { from: 330, to: 428, does: BOWS(34, { hold: 0.3 }) }, // he is there, and he greets you
    ],
    speak: [{ from: 0, to: 150, round: true, does: [ // he has no mouth to say it with: the whole of the cloth is inclined to you with the words
      { bones: /^sp[3-7]$/, turn: [2.6, 0, 0], beats: 2, late: 0.02, side: 'own' },
      { bones: /^sp[2-6]$/, turn: [0, 1.6, 2], beats: 1, late: 0.03, side: 'own' },
      { bones: /^k\d\d[0-2]$/, turn: [0, 0, 1.6], beats: 1, late: 0.06, side: 'own' },
    ] }],
    umr_veil: [{ from: 6, to: 93, does: [ // he is bowed to you to regard you, his head a little to one side, as one bows to hear better
      ...BOWS(34, { hold: 0.5 }),
      { bones: /^sp[67]$/, turn: [0, 0, 6], side: 'own', from: 0.14, hold: 0.5 },
    ] }],
    umr_arch: [ // the sphere is heavy, and carried out on one fold: he leans away from it, and is upright again as its light goes round (all through that the sphere is about where the clip has it)
      { from: 4, to: 46, does: [
        { bones: /^sp[1-6]$/, turn: [0, 0, -3.4], side: 'own', hold: 0.3 },
        { bones: /^k\d\d[0-2]$/, turn: [0, 0, 3.4], side: 'own', hold: 0.2, late: 0.04 },
      ] },
      { from: 91, to: 124, does: [{ bones: /^sp[1-6]$/, turn: [0, 0, 2.6], side: 'own', hold: 0.2, late: 0.02 }] },
    ],
    summon: [{ from: 2, to: 74, does: [ // it is held up to where they sit, and his head goes back after it; then it is let down, and he bows to who has come
      { bones: /^sp[5-7]$/, turn: [-8, 0, 0], hold: 0.3, late: 0.04, to: 0.7 },
      { bones: /^sp[4-7]$/, turn: [7, 0, 0], from: 0.58, hold: 0.2, late: 0.02 },
    ] }],
    umr_seals: [{ from: 4, to: 78, does: [...BOWS(22, { hold: 0.35 }), { bones: /^fold[LR][0-2]$/, turn: [-4, 0, 0], side: 'pair', hold: 0.35 }] }], // he goes down to the floor after it
    umr_light: [
      { from: 2, to: 46, does: BOWS(24, { hold: 0.2 }) }, // it is asked first, his head bowed over it
      { from: 53, to: 92, does: [ // the light goes out of it, and he and the folds are pressed back from it as by a wind
        { bones: /^sp[2-6]$/, turn: [-2.2, 0, 0], to: 0.75, hold: 0.2 },
        { bones: /^k\d\d[0-2]$/, turn: [9, 0, 0], hold: 0.15, late: 0.06, side: 'own', to: 0.85 },
      ] },
    ],
    phase: [{ from: 96, to: 216, does: [ // "a suggestion of chanting": the cloth goes to it before the light does
      { bones: /^sp[1-6]$/, turn: [0, 0, 2.6], beats: 2, hold: 0.5, late: 0.03, side: 'own' },
      { bones: /^k\d\d[0-2]$/, turn: [0, 0, 3], beats: 2, hold: 0.5, late: 0.06, side: 'own' },
    ] }],
    'phase@2': [{ from: 0, to: 84, does: [ // and it goes on so until it stops
      { bones: /^sp[1-6]$/, turn: [0, 0, 2.4], beats: 1.5, hold: 0.6, late: 0.02, side: 'own' },
      { bones: /^k\d\d[0-2]$/, turn: [0, 0, 2.4], beats: 1.5, hold: 0.6, late: 0.04, side: 'own' },
    ] }],
    stagger: [ // the blow goes through the cloth from the breast to the hem: all of it is blown back off what is under it, the head thrown up last, and that goes down after it and is a while there
      { from: 0, to: 17, does: [
        { bones: /^sp[1-5]$/, turn: [-4.5, 0, 0], hold: 0.3, side: 'own' },
        { bones: /^sp[67]$/, turn: [-13, 0, 4], from: 0.08, hold: 0.25, side: 'own' },
        { bones: /^sh[0-3]$/, turn: [0, 0, 0], size: [0.5, 0.4, 0.5], from: 0.1, hold: 0.3 },
      ] },
      { from: 0, to: 34, does: [{ bones: /^k\d\d[0-2]$/, turn: [8, 0, 3], beats: 1.5, late: 0.05, side: 'own' }] },
      { from: 8, to: 34, does: BOWS(24, { hold: 0.25 }) },
    ],
    umr_yield: [{ from: 0, to: 36, does: BOWS(40, { hold: 0.35 }) }], // he bows, and is gone
    death: [{ from: 0, to: 34, does: BOWS(36, { hold: 0.3 }) }], // "The veil is yours to lift": it is held out to be taken
  },
  hurt: HURT,
  later: [
    { from: 1, waves: [ // "a suggestion of chanting", and the cloth goes to it: "rhythmic", and it "followed no rhythm of earth"
      { bones: /^sp[0-6]$/, deg: 2.8, every: 4.3, late: 0.05, axes: [0.45, 1] },
      { bones: /^k\d\d[0-2]$/, deg: 1.9, every: 4.3, late: 0.14, still: 0.4 },
    ] },
    { from: 2, waves: [], still: { share: 0, why: 'at the last he stops, and his cloth hangs as if it were carved' }, hurt: STOPPED },
  ],
  habits: [
    { every: [4, 8], over: 3.4, until: 2, does: BOWS(30, { hold: 0.35 }) }, // a courtesy
    { every: [6, 10], over: 3.2, until: 2, does: SIGNS(1.5) },
    { every: [3, 6], over: 3.6, until: 2, does: [ // "not exactly permanent in outline": one shoulder comes up, the other is gone, and he is a little to one side of where he was
      { bones: /^sh[0-3]$/, turn: [0, 0, 0], size: [0.8, 0.6, 0.8], hold: 0.4 },
      { bones: /^sh[0-3]$/, turn: [0, 0, 0], size: [-0.4, -0.3, -0.4], side: 'far', hold: 0.4 },
      { bones: /^sp[2-4]$/, turn: [0, 0, -3.5], hold: 0.35, late: 0.05 },
      { bones: /^sp[5-7]$/, turn: [0, 0, 4.5], hold: 0.35, late: 0.05, from: 0.06 },
    ] },
    { every: [5, 9], over: 3.8, until: 2, does: [ // he rises a little off the floor, the skirt drawn in under him, and is let down again
      { bones: /^sp0$/, turn: [0, 0, 0], move: [0, 0.035, 0], hold: 0.3 },
      ...out('[0-2]', -3.5, { hold: 0.3, late: 0.05 }),
    ] },
  ],
};
