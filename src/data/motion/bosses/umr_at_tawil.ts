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
  { bones: /^foldL[0-2]$/, turn: [-15 * much, 6 * much, 0], side: 'own', hold: 0.3, ...more },
  { bones: /^foldL[3-5]$/, turn: [-9 * much, 5 * much, 0], side: 'own', hold: 0.2, ...more, from: (more.from ?? 0) + 0.07 },
  { bones: /^foldL[67]$/, turn: [16 * much, 0, 0], side: 'own', hold: 0.1, ...more, from: (more.from ?? 0) + 0.12 },
];

const HURT: NonNullable<Motion['hurt']> = { // no horror, no malice, no pain: the cloth takes the blow, and whatever stands under it is found to be standing otherwise
  guard: 0, pain: 0, give: 1.5, back: 0.7, damp: 1.1, looks: 0.25, clip: 0.6, draws: 0, knock: { far: 0.02, hz: 0.9, damp: 0.8 },
  dent: { bones: /^(sp\d|sh\d|k\d\d\d|fold[LR][0-3])$/, push: 0.07, girth: 0.2, reach: 0.3, speed: 1.6, hz: 1, damp: 0.3, over: true },
  own: [
    { at: /^head$/, over: 1.2, does: [ // the head that was under it is not there: the crown of the cloth falls in, hangs over the way the blow went, and is filled again from below
      { bones: /^sp7$/, turn: [-34, 0, 0], along: true, hold: 0.5, to: 0.62 },
      { bones: /^sp6$/, turn: [-16, 0, 0], along: true, hold: 0.5, to: 0.7 },
      { bones: /^sp7$/, turn: [0, 0, 0], size: [-0.34, -0.3, -0.34], to: 0.75, hold: 0.55 },
      { bones: /^sh5$/, turn: [0, 0, 0], size: [-0.6, -0.6, -0.6], to: 0.85, hold: 0.6 },
      { bones: /^sh5$/, turn: [0, 0, 0], size: [0.3, 0.5, 0.3], from: 0.72, hold: 0.2 },
    ] },
    { at: /^trunk$/, not: /^(folds|sphere)$/, over: 1.2, does: [ // struck in the breast, the middle of it goes in as a curtain's does, and a shoulder comes up where there was none
      { bones: /^sp[1-3]$/, turn: [-7, 0, 0], along: true, to: 0.5, hold: 0.3 },
      { bones: /^sp[4-6]$/, turn: [11, 0, 0], along: true, to: 0.55, hold: 0.3, late: 0.02 },
      { bones: /^sh[0-3]$/, turn: [0, 0, 0], size: [0.8, 0.6, 0.8], from: 0.12, hold: 0.4 },
      { bones: /^sh[0-3]$/, turn: [0, 0, 0], size: [-0.4, -0.35, -0.4], side: 'far', hold: 0.4 },
    ] },
    { at: /^limb$/, over: 1.3, does: [ // there are no legs in it: the skirt swings from the blow like a bell, and he above it is as he was
      { bones: /^k\d\d[0-3]$/, turn: [5.5, 0, 0], along: true, side: 'own', beats: 1.5, late: 0.035, hold: 0 },
      { bones: /^k\d\d[0-2]$/, turn: [6, 0, 0], along: true, to: 0.4, late: 0.03, hold: 0.1 },
    ] },
    { at: /^folds$/, over: 1.2, does: [ // the struck fold is beaten off the sphere, hangs, and is laid about it again; it sinks on the other
      { bones: /^fold[LR][0-2]$/, turn: [7, 0, 0], hold: 0.35, to: 0.75 },
      { bones: /^fold[LR][3-6]$/, turn: [8, 0, 0], beats: 1.5, late: 0.03 },
      { bones: /^fold[LR][0-2]$/, turn: [4, 0, 0], side: 'far', hold: 0.3, from: 0.04, to: 0.85 },
      { bones: /^sp[4-7]$/, turn: [0, 0, 4], from: 0.05, hold: 0.3, late: 0.03 }, // (and he goes over a little to that side, as a scale does)
    ] },
    { at: /^sphere$/, over: 1.4, does: [ // it is metal, and heavy: it swings in what it lies in, and he bows his head to it
      { bones: /^fold[LR][0-2]$/, turn: [-9, 0, 0], side: 'pair', beats: 2, hold: 0, to: 0.7 },
      ...BOWS(24, { from: 0.14, hold: 0.4 }),
    ] },
  ],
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
  soft: [
    { bones: /^sp7$/, hz: 1.4, damp: 0.5, share: 0.25, most: 7 },
    { bones: /^fold[LR][0-2]$/, hz: 1.5, damp: 0.45, share: 0.2, most: 7 }, // (what they hold is heavy, and swings in them; their ends keep hold of it)
  ],
  casts: {
    much: 1, step: 0,
    poses: { throw: null, ray: null, call: null, stare: null, pass: null },
    blows: {
      umr_veil: [ // he is bowed to you, as one bows to hear better, and stays so
        { at: 0.35, up: 0.01, lean: -3, nod: -3 },
        { at: 1, ahead: 0.02, lean: 12, nod: 5, cock: 9 },
        { at: 2, ahead: 0.026, lean: 14, nod: 6, cock: 13 },
        { at: 2.5, lean: 1, nod: 0, cock: 2 },
      ],
    },
  },
  adds: {
    arrive: [{ from: 330, to: 428, does: BOWS(34, { hold: 0.3 }) }], // he is there, and he greets you
  },
  hurt: HURT,
  later: [
    { from: 1, waves: [ // "a suggestion of chanting", and the cloth goes to it: "rhythmic", and it "followed no rhythm of earth"
      { bones: /^sp[0-6]$/, deg: 2.8, every: 4.3, late: 0.05, axes: [0.45, 1] },
      { bones: /^k\d\d[0-2]$/, deg: 1.9, every: 4.3, late: 0.14, still: 0.4 },
    ] },
    { from: 2, waves: [], still: { share: 0, why: 'at the last he stops, and his cloth hangs as if it were carved' } },
  ],
  habits: [
    { every: [4, 8], over: 3.4, until: 2, does: BOWS(30, { hold: 0.35 }) }, // a courtesy
    { every: [6, 10], over: 3.2, until: 2, does: SIGNS(1) },
    { every: [3, 6], over: 3.6, until: 2, does: [ // "not exactly permanent in outline": one shoulder comes up, the other is gone, and he is a little to one side of where he was
      { bones: /^sh[0-3]$/, turn: [0, 0, 0], size: [0.7, 0.5, 0.7], hold: 0.4 },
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
