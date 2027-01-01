/**
 * "Only a congeries of iridescent globes, yet stupendous in its malign suggestiveness" (The Horror in the Museum); and, in the verse of it,
 * they "broke and ran together". So that is what he does, and all he does: one of them comes apart into the small ones about it and is run
 * together again, one fills as its neighbour empties, and the upper half of the heap goes over on the lower. He has no face to look with:
 * he bows. None of them is ever bent or flat, for each is a ball.
 * How he carries himself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion, MotionAdd, MotionStroke, MotionWince } from '../motionTypes';

type More = Partial<MotionStroke>;
type Turn = MotionStroke['turn'];
const NONE = [0, 0, 0] as const;

/** How large each of the great ones is, metres: the topmost, two at its shoulders, the greatest, two low at the sides, and the one at the foot that stands before the rest. */
const GREAT = [1.84, 3.5, 3.3, 4.36, 3.6, 3.68, 2.14];
const FIRST = [0, 9, 18, 27, 35, 43, 51, 60]; // the small ones about each of them are numbered on from here
const SMALL = [0.92, 0.36, 0.62, 0.28, 0.48, 0.78, 0.24, 0.56, 0.33]; // and are so large, one after the other, metres (those of the topmost and of the foot three quarters of it)

/** One of the great ones fills by so much of its width, or (less than nought) empties; and so much more light is in it, or less. */
const fills = (k: number, by: number, light: number, more: More = {}): MotionStroke => ({ side: 'own', ...more, bones: new RegExp(`^(globe|echo)_${k}$`), turn: NONE, size: [by, light, 0] });

/** The small ones about it grow to what it has lost, no two alike, one after the other. */
const beads = (k: number, much: number, more: More = {}): readonly MotionStroke[] => {
  const from = more.from ?? 0;
  const over = (more.to ?? 1) - from;
  return Array.from({ length: FIRST[k + 1] - FIRST[k] }, (_, i) => {
    const n = FIRST[k] + i;
    const is = SMALL[i] * (k === 0 || k === 6 ? 0.75 : 1);
    const late = 0.03 * ((i * 4) % 9) * over;
    return { side: 'own', ...more, from: from + 0.5 * late, to: from + over - 0.24 * over + late, bones: new RegExp(`^small_${'ab'[n % 2]}${Math.floor(n / 2)}$`), turn: NONE, size: [(much * GREAT[k] * (0.3 + 0.55 * SMALL[i])) / is - 1, 0.15, 0] };
  });
};

/** It breaks into them, and they run together into it again. */
const breaks = (k: number, by: number, more: More = {}): readonly MotionStroke[] => [fills(k, -by, -0.3, more), ...beads(k, 1.1 * Math.cbrt(by), more)];

/** What is above his middle goes over on what is below it, that stays where it hangs. */
const bows = (turn: Turn, more: More = {}): MotionStroke => ({ side: 'own', ...more, bones: /^middle$/, turn });

/** All of him goes over, about where he all but touches the ground. */
const tips = (turn: Turn, more: More = {}): MotionStroke => ({ side: 'own', ...more, bones: /^root$/, turn });

/** Or is carried so far: aside, up, ahead. */
const goes = (move: NonNullable<MotionStroke['move']>, more: More = {}): MotionStroke => ({ side: 'own', ...more, bones: /^root$/, turn: NONE, move });

/** One after the other of `who` fills, or empties: it runs through him. */
const runs = (who: readonly number[], by: number, light: number, late: number, more: More = {}): readonly MotionStroke[] => {
  const [from, to] = [more.from ?? 0, more.to ?? 1];
  const last = late * (who.length - 1);
  return who.map((k, i) => fills(k, by, light, { ...more, from: from + late * i, to: to - last + late * i }));
};

const UP = [6, 5, 4, 3, 2, 1, 0]; // from the foot of him to the top
const DOWN = [0, 1, 2, 3, 4, 5, 6];

/** Of what goes round with a loop: so much later than the rest. */
const after = (from: number, more: More = {}): More => ({ ...more, from, to: 1 + from });

/** As he waits his upper half is wrung slowly round on the lower, and back; and when the small ones have all but made something of themselves (frames `from` to `to`), he bows over whoever stands there to look. */
const hangs = (from: number, to: number, much: number): readonly MotionAdd[] => [
  { from: 0, to: 480, round: true, does: [bows([0, 9 * much, 0], { beats: 1 }), bows([0, 0, 4 * much], after(0.2, { beats: 1 })), bows([2.5 * much, 0, 0], after(0.1, { beats: 2 }))] },
  { from, to, does: [bows([15 * much, 0, 0], { hold: 0.42 }), tips([2.5, 0, 0], { from: 0.05, hold: 0.42 }), fills(3, 0.06, 0.1, { from: 0.2, hold: 0.3 })] },
];

/** What a wound in the small ones is: those that were struck are gone like bubbles, and bud again one by one. `who`: which of them, by their names. */
const popped = (part: string, who: string, host: number): MotionWince => ({ at: new RegExp(`^${part}$`), over: 0.8, does: [
  { bones: new RegExp(`^${who}$`), turn: NONE, size: [-0.95, 0, 0], side: 'own', to: 0.8, hold: 0.4 },
  fills(host, 0.14, 0.3, { from: 0.1, hold: 0.25 }),
  bows([-6, 0, 0], { along: true, to: 0.7 }),
] });

export const MOTION: Motion = {
  steps: null,
  rig: { hips: 'root', trunk: ['middle'], beside: /^(globe_\d|echo_\d|small_[ab]\d+|ring)$/ }, // (the smallest, in the midst of them, is all the waist he has)
  hover: { far: 0.006, up: 0.008, every: 9, lift: 0.036 }, // (its clips have its lowest globes a hair off the floor: they rolled over it)
  borne: { high: 0.01, clear: 0.042 },
  swells: [{ bones: /^(globe_\d|middle|small_[ab]\d+)$/, much: 0.045, every: 1.9, late: 0.1, tall: 1, still: 0.4 }],
  soft: [{ bones: /^middle$/, hz: 1.3, damp: 0.3, share: 0.5, most: 14 }], // (what is above comes round after what is below, and swings past it)
  adds: {
    idle: hangs(262, 440, 1),
    'idle@1': hangs(246, 460, 1.1),
    speak: [{ from: 0, to: 120, round: true, does: UP.map((k, i) => fills(k, 0.1, 0.2, after(0.09 * i, { beats: 2 }))) }],
    yog_ray: [
      { from: 0, to: 42, does: [...runs([0, 4, 2, 5, 1, 6], -0.22, -0.5, 0.05, { hold: 0.3 }), fills(3, 0.1, 0.2), bows([-10, 0, 0], { hold: 0.35 })] },
      { from: 46, to: 85, does: [bows([13, 0, 0], { to: 0.65, hold: 0.2 }), bows([-5, 0, 0], { from: 0.5 }), ...runs([6, 1, 5, 2, 4, 0], 0.13, 0.1, 0.06)] },
    ],
  },
  hurt: {
    guard: 0, pain: 0, slow: 0.5, knock: { far: 0.03, hz: 0.7, damp: 0.4, tilt: 3 },
    dent: { bones: /^(globe_\d|echo_\d|middle|small_[ab]\d+)$/, push: 0.13, girth: 0, reach: 0.22, speed: 2, hz: 1.5, damp: 0.22, size: 0.16, out: 0.5, ball: 0.3 },
    own: [
      { at: /^globe_0$/, over: 0.8, does: [...breaks(0, 0.75, { hold: 0.35 }), bows([-18, 0, 0], { along: true, to: 0.6, hold: 0.3 }), bows([8, 0, 0], { along: true, from: 0.5 })] },
      { at: /^globe_[12]$/, over: 0.85, does: [
        { bones: /^(globe|echo)_[12]$/, turn: NONE, size: [-0.45, -0.5, 0], hold: 0.35, side: 'struck' },
        { bones: /^(globe|echo)_[12]$/, turn: NONE, size: [0.28, 0.3, 0], from: 0.1, hold: 0.3, side: 'far' },
        bows([0, -22, -8], { side: 'struck', to: 0.7, hold: 0.3 }), bows([0, 9, 4], { side: 'struck', from: 0.55 }),
      ] },
      { at: /^globe_3$/, over: 0.9, does: [
        fills(3, -0.25, -0.6, { to: 0.35, hold: 0.3 }), fills(3, 0.22, 0.4, { from: 0.28, to: 0.85, hold: 0.2 }),
        ...runs([1, 2, 4, 5, 0, 6], -0.16, -0.3, 0.03, { from: 0.25, to: 0.95 }), goes([0, 0, -0.05], { along: true, to: 0.7, hold: 0.3 }),
      ] },
      { at: /^globe_[45]$/, over: 0.9, does: [
        { bones: /^(globe|echo)_[45]$/, turn: NONE, size: [-0.4, -0.5, 0], hold: 0.35, side: 'struck' },
        tips([0, 0, -9], { side: 'struck', to: 0.7, hold: 0.35 }), tips([0, 0, 4], { side: 'struck', from: 0.55 }), bows([0, 0, 8], { side: 'struck', from: 0.1, to: 0.8 }),
      ] },
      { at: /^globe_6$/, over: 0.8, does: [...breaks(6, 0.6, { hold: 0.35 }), bows([14, 0, 0], { from: 0.08, to: 0.9, hold: 0.3 }), fills(6, 0.14, 0.3, { from: 0.72, to: 1.1 })] },
      { at: /^middle$/, over: 0.9, does: [...runs([3, 6, 4, 5, 1, 2, 0], -0.28, -0.85, 0.02, { to: 0.75, hold: 0.35 }), ...runs([3, 6, 4, 5, 1, 2, 0], 0.12, 0.2, 0.02, { from: 0.55 })] },
      popped('small_a0', 'small_a[0-7]', 1), popped('small_b0', 'small_b[0-7]', 1),
      popped('small_a1', 'small_a([89]|1[0-5])', 2), popped('small_b1', 'small_b([89]|1[0-5])', 2),
      popped('small_a2', 'small_a(1[6-9]|2[0-3])', 5), popped('small_b2', 'small_b(1[6-9]|2[0-3])', 4),
      popped('small_a3', 'small_a2[4-9]', 6), popped('small_b3', 'small_b2[4-9]', 6),
    ],
  },
  habits: [
    { every: [1.2, 2.6], over: 1.1, does: breaks(5, 0.5, { hold: 0.35 }) },
    { every: [1.6, 3.2], over: 1.2, does: breaks(6, 0.5, { hold: 0.3 }) },
    { every: [1.4, 3], over: 1.2, does: [{ bones: /^(globe|echo)_[12]$/, turn: NONE, size: [-0.5, -0.3, 0], hold: 0.35, side: 'struck' }, { bones: /^(globe|echo)_[12]$/, turn: NONE, size: [0.28, 0.2, 0], from: 0.05, hold: 0.35, side: 'far' }, bows([0, 0, -7], { side: 'struck', from: 0.1, hold: 0.3 })] },
    { every: [1.5, 3], over: 1.3, does: runs(UP, 0.16, 0.3, 0.09) },
  ],
};
