/**
 * A vapour with half a face in it that leans out of the floor; its head tilts slowly, and mocks. What it truly is lies under the floor.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { shaped } from '../motionShapes';
import type { Motion, MotionStroke, MotionWave } from '../motionTypes';

type When = Omit<MotionStroke, 'bones' | 'turn'>;

/** The licks of it lean out from its middle, `deg` at each joint (less than nought: it draws them in to it). They stand about it in a ring, so each goes its own way out. */
const opens = (deg: number, when: When): readonly MotionStroke[] => [
  { late: 0.04, ...when, bones: /^reek[0189][abc]$/, turn: [deg, 0, 0], side: 'own' },
  { late: 0.04, ...when, bones: /^reek[3456][abc]$/, turn: [-deg, 0, 0], side: 'own' },
  { late: 0.04, ...when, bones: /^reek[123][abc]$/, turn: [0, 0, -deg], side: 'own' },
  { late: 0.04, ...when, bones: /^reek[678][abc]$/, turn: [0, 0, deg], side: 'own' },
];

/** All of it leans: its axis, and the licks about it, that hang from its foot and would stand where they were. Ahead (`x`), and to its right (`z`). */
const leans = (x: number, z: number, when: When): readonly MotionStroke[] => [
  { late: 0.04, ...when, bones: /^v[1-4]$/, turn: [x, 0, z], side: 'own' },
  { late: 0.06, ...when, bones: /^(reek\d|grope[LR])[abc]$/, turn: [1.2 * x, 0, 1.2 * z], side: 'own' },
];

/** The two vaguer arms of it: out to the sides and up (`out`), and ahead (`on`). */
const arms = (out: number, on: number, when: When): MotionStroke => ({ late: 0.05, ...when, bones: /^grope[LR][abc]$/, turn: [on, 0, -out], side: 'pair' });

/** All of the vapour goes down into the floor, or stands up out of it, so much of its height. */
const rises = (up: number, when: When): MotionStroke => ({ ...when, bones: /^reek$/, turn: [0, 0, 0], move: [0, up, 0], side: 'own' });

const head = (x: number, y: number, z: number, when: When): MotionStroke => ({ ...when, bones: /^head$/, turn: [x, y, z] });

/** It "bubbled and lapped": every lick of it on its own time and its two sides never together, so that it is never twice of one shape. So `far`, so much `quicker`. */
const seethes = (far: number, quicker: number): readonly MotionWave[] => [
  { bones: /^reek$/, deg: 4.5 * far, every: 6.6 / quicker, late: 0, axes: [0.6, 1] },
  { bones: /^v[1-4]$/, deg: 3 * far, every: 5.4 / quicker, late: 0.17, axes: [0.8, 1] },
  { bones: /^head$/, deg: 4.5 * far, every: 9 / quicker, late: 0, axes: [0.3, 1] },
  { bones: /^reek[0369][abc]$/, deg: 10 * far, every: 3.8 / quicker, late: 0.18, deeper: 1.15, axes: [0.7, 1] },
  { bones: /^reek[147][abc]$/, deg: 10 * far, every: 5.1 / quicker, late: 0.18, deeper: 1.15, axes: [0.7, 1] },
  { bones: /^reek[258][abc]$/, deg: 10 * far, every: 4.3 / quicker, late: 0.18, deeper: 1.15, axes: [0.7, 1] },
  { bones: /^fume\d$/, deg: 6 * far, every: 4.6 / quicker, late: 0.17, deeper: 1.12 },
  { bones: /^gropeL[abc]$/, deg: 15 * far, every: 4.4 / quicker, late: 0.18, axes: [0.7, 1] },
  { bones: /^gropeR[abc]$/, deg: 15 * far, every: 5.7 / quicker, late: 0.18, axes: [0.7, 1] },
  { bones: /^creep\d[abc]$/, deg: 4.5 * far, every: 5 / quicker, late: 0.17, axes: [1, 0.35] },
];

export const MOTION: Motion = {
  rig: { hips: 'reek', trunk: ['v1', 'v2', 'v3', 'v4'], head: 'head', limbs: /^grope[LR][abc]$/ },
  steps: null,
  place: { // what it feeds on is the cellar's own floor: the figure of nitre and the fungi lie where they grew, and its vapour drifts round over them. What it truly is comes up through the earth where he stood, and goes over on its foot after him
    lies: /^(nitre|fungus\d)$/, lain: ['nitre', 'fungi'],
    heaves: { bone: 'elbow', part: 'elbow', top: 1.64, out: { shunned_elbow: [11, 69], shunned_tremor: [12, 50] }, leans: 48 },
  },
  gaze: { chest: 0.4, yaw: 48, up: 18, down: 44, hz: 0.55 },
  drive: { back: 0.03, down: 0.03, pitch: 6, twist: 0 },
  hover: { far: 0.014, up: 0.045, every: 5.5 }, // it wells up out of the floor, and sinks a little
  waves: seethes(1, 1),
  swells: [{ bones: /^(reek|v[1-4])$/, much: 0.09, every: 4.2, late: 0.18 }],
  adds: {
    shunned_mould: [ // it draws itself up off the floor, and falls out over it all round
      { from: 0, to: 34, does: [...opens(-5, { hold: 0.35 }), ...leans(-3, 0, { hold: 0.3 }), arms(7, -8, { hold: 0.3 })] },
      { from: 44, to: 88, does: [...leans(4, 3, { beats: 1, late: 0.07 }), ...opens(7, { to: 0.7, hold: 0.15 }), arms(-4, 6, { hold: 0.15 })] },
    ],
    shunned_elbow: [ // it bows down over the place and calls it up; what comes throws it back and open
      { from: 0, to: 26, does: [...leans(5, 0, { hold: 0.25 }), rises(-0.08, { hold: 0.3 }), ...opens(-4, { hold: 0.3 }), arms(-3, 14, { hold: 0.3 })] },
      { from: 16, to: 60, does: [...leans(-6, 2, { hold: 0.3 }), rises(0.1, { hold: 0.3 }), ...opens(8, { hold: 0.2 }), arms(12, -6, { hold: 0.35 }), head(-8, 0, 0, { hold: 0.3 })] },
      { from: 50, to: 86, does: [...leans(3.5, -2, { hold: 0.2 }), head(4, 0, 12, { hold: 0.4 })] },
    ],
    shunned_nitre: [ // it goes down to the crust it stands in and feels over it with all it has, and lifts
      { from: 0, to: 48, does: [...leans(4, 0, { hold: 0.35 }), arms(-6, 16, { hold: 0.35 }), ...opens(5, { from: 0.3, hold: 0.3 })] },
      { from: 38, to: 75, does: [...leans(-3, 2, { hold: 0.2 }), arms(9, 0, { hold: 0.2 }), ...opens(-4, { hold: 0.2 })] },
    ],
    shunned_vapour: [ // it sucks his breath in, and stoops, and lets it out over the floor to him
      { from: 0, to: 46, does: [...leans(-5, 0, { hold: 0.35 }), head(-14, 0, 6, { hold: 0.35 }), ...opens(-4.5, { hold: 0.35 }), arms(8, -12, { hold: 0.3 })] },
      { from: 42, to: 102, does: [...leans(6, 0, { hold: 0.35 }), head(10, 0, -8, { hold: 0.35 }), ...opens(6, { to: 0.8, hold: 0.2 }), arms(6, 20, { hold: 0.3 })] },
    ],
    shunned_fungus: [ // it winds itself in over them, and they and it burst together
      { from: 0, to: 32, does: [...leans(4, -3, { hold: 0.3 }), ...opens(-5, { hold: 0.35 }), arms(-4, 8, { hold: 0.3 })] },
      { from: 28, to: 84, does: [...leans(-4, 3, { to: 0.7, hold: 0.15 }), ...opens(9, { to: 0.75, hold: 0.12 }), arms(13, 0, { hold: 0.2 }), head(-6, 0, 14, { hold: 0.35 })] },
    ],
    shunned_tremor: [ // what heaves beneath shakes all that stands on it
      { from: 0, to: 34, does: [rises(0.1, { hold: 0.3 }), arms(9, 0, { hold: 0.3 }), ...opens(-4, { hold: 0.3 })] },
      { from: 32, to: 83, does: [...leans(0, 4, { beats: 2.5, late: 0.05 }), ...opens(6, { to: 0.6, hold: 0.1 }), arms(-6, 0, { to: 0.6, hold: 0.2 })] },
    ],
    phase: [ // every eye in it opens, and it rears, and writhes
      { from: 4, to: 58, does: [...leans(-5, 0, { hold: 0.3 }), arms(10, 0, { hold: 0.3 }), head(-10, 0, 0, { hold: 0.35 })] },
      { from: 36, to: 96, does: [...leans(3, 6, { beats: 1, late: 0.08 }), ...opens(6, { beats: 2 }), head(6, 14, 16, { from: 0.2, hold: 0.35 })] },
    ],
    arrive: [ // it steams up out of the earth to one side and the other, with its face sunk; and lifts the face
      { from: 8, to: 122, does: [...leans(0, 5, { beats: 1.5, late: 0.1 }), ...opens(6, { beats: 3 }), arms(7, 0, { beats: 2 }), head(20, 0, 0, { hold: 0.6 })] },
      { from: 112, to: 206, does: [...leans(-4, -2, { hold: 0.25 }), head(-10, 0, 18, { from: 0.25, hold: 0.4 }), arms(10, 0, { hold: 0.25 })] },
    ],
    stagger: [{ from: 0, to: 34, does: [...leans(-7, 3, { hold: 0.25 }), head(-16, 0, -14, { hold: 0.3 }), arms(13, -10, { hold: 0.25 }), rises(-0.08, { hold: 0.3 })] }], // blown back and open, and hardly together
    speak: [{ from: 0, to: 60, does: [...leans(3, 0, { beats: 1 }), ...opens(4, { beats: 1 }), head(5, 0, 5, { beats: 2 })] }],
  },
  soft: [
    { bones: /^(v4|head)$/, hz: 1.4, damp: 0.4, share: 0.3, most: 9 },
    { bones: /^grope[LR][bc]$/, hz: 2, damp: 0.34, share: 0.4, most: 15 },
    { bones: /^fume\d$/, hz: 1.1, damp: 0.5, share: 0.3, most: 40 },
  ],
  hurt: { // a vapour, with half a face: what the blade goes through is carried off with it, and it opens there, and closes again; the hands in it feel after the place
    guard: 0, pain: 0.4, give: 1.2, back: 0.7, looks: 0.3, clip: 0.9, knock: { far: 0.05, hz: 1, damp: 0.6, tilt: 4, spin: 6 },
    dent: { bones: /^(v[1-4]|reek\d[abc]|fume[23]|grope[LR][abc])$/, push: 0.68, girth: 0.3, reach: 0.4, speed: 5, hz: 1.2, damp: 1, parts: true, out: 0.35 },
    shy: [{ bones: /^grope[LR][abc]$/, deg: 16, after: 'place', reach: 0.9 }],
    own: [
      { at: /^vapour$/, over: 1.8, does: [...opens(8, { from: 0, to: 0.6, hold: 0.15 }), ...opens(-4, { from: 0.45, hold: 0.2 }), head(-2, 6, 11, { from: 0.35, hold: 0.4 })] },
      { at: /^head$/, over: 2.2, does: [head(-6, -10, 6, { to: 0.45, hold: 0.2 }), head(12, 12, -15, { from: 0.35, hold: 0.45 }), ...leans(4, 0, { from: 0.4, hold: 0.35 })] }, // (struck in what face it has it is blown back like smoke, with the mist strung out after it, and leans in again the closer)
      { at: /^mist$/, over: 1.8, does: [{ bones: /^fume\d$/, turn: [0, 0, 20], beats: 2.5, late: 0.08 }, head(8, -10, -12, { from: 0.06, hold: 0.4 }), rises(-0.08, { hold: 0.3 })] }, // the thread it goes up by: it lashes, and the face shrinks down aside from under it
      { at: /^creep$/, over: 1.4, does: [{ bones: /^creep\d[abc]$/, turn: [-7, 18, 0], beats: 1.5, late: 0.06 }, rises(0.2, { to: 0.8, hold: 0.45 }), ...opens(-7, { to: 0.8, hold: 0.45 }), head(20, 0, 0, { from: 0.05, hold: 0.5 })] }, // what it spreads by shrinks and lashes; it lifts itself off the floor and thin, and looks down at it
      { at: /^elbow$/, over: 1.4, does: [{ bones: /^elbow$/, turn: [-7, 0, -8], hold: 0.2, side: 'own' }, { bones: /^elbow[AK]$/, turn: [-10, 0, 0], beats: 2.5, side: 'own' }, ...leans(-8, 0, { to: 0.7, hold: 0.25 }), ...opens(11, { to: 0.6, hold: 0.2 }), head(-20, 0, 0, { to: 0.7, hold: 0.3 }), arms(14, 0, { to: 0.7, hold: 0.25 })] }, // that is its own flesh: all the vapour is flung up from it
      { at: /^(fungi|nitre)$/, over: 1.5, does: [{ bones: /^fungus\d$/, turn: [14, 0, 14], beats: 3 }, shaped({ burst: 0.9 }, { to: 0.3, hold: 0.3 }), { bones: /^fungus\d$/, turn: [0, 0, 0], side: 'own', size: [-0.95, -0.95, -0.95], from: 0.22, hold: 0.45 }, ...leans(5, 0, { hold: 0.5 }), rises(-0.14, { hold: 0.5 }), arms(-6, 14, { hold: 0.45 }), head(8, 0, 0, { from: 0.05, hold: 0.5 })] }, // the bed it feeds on shakes, and it stoops over them
    ],
  },
  habits: [ // Half a face is tilted at you, and mocks; its hands feel along the floor; it laughs, and nothing is heard.
    { every: [3, 6.5], over: 2.8, does: [{ bones: /^head$/, turn: [0, 8, 20], hold: 0.5 }, { bones: /^v[34]$/, turn: [3, 0, 5], hold: 0.45 }] },
    { every: [2.5, 5.5], over: 2, does: [{ bones: /^grope[LR][abc]$/, turn: [-14, 0, 7], hold: 0.35, late: 0.06 }] },
    { every: [6, 12], over: 1.3, does: [{ bones: /^(v4|head)$/, turn: [-6, 0, 0], hold: 0.4 }, { bones: /^(v3|v4|head)$/, turn: [4, 0, 0], beats: 4 }] },
  ],
  later: [{ from: 1, hover: { far: 0.02, up: 0.065, every: 4.2 }, waves: seethes(1.25, 1.35), swells: [{ bones: /^(reek|v[1-4])$/, much: 0.13, every: 3, late: 0.18 }] }], // the cellar darkens, and it boils
};
