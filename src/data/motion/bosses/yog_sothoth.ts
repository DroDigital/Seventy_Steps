/**
 * "Only a congeries of iridescent globes, yet stupendous in its malign suggestiveness" (The Horror in the Museum). So globes are all he has to
 * do anything with, and they break and run together: one of them comes apart into the small ones about it and is whole again, one fills as its
 * neighbour empties, and the upper half of the heap goes over on the lower. He has no face to look with: he bows. None of them is ever bent or
 * flat, for each is a ball.
 * How he carries himself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion, MotionAdd, MotionHurt, MotionStroke, MotionWince } from '../motionTypes';

type More = Partial<MotionStroke>;
type Turn = MotionStroke['turn'];
const NONE = [0, 0, 0] as const;

const ALL = /^(globe_\d|echo_\d|middle|small_[ab]\d+)$/;

/** How large each of the great ones is, metres: the topmost, two at its shoulders, the greatest, two low at the sides, and the one at the foot that stands before the rest. */
const GREAT = [1.84, 3.5, 3.3, 4.36, 3.6, 3.68, 2.14];
const FIRST = [0, 9, 18, 27, 35, 43, 51, 60]; // the small ones about each of them are numbered on from here
const LARGEST = 1.9; // (what comes of a greater one than that is no greater: they would no longer be small ones)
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
    return { side: 'own', ...more, from: from + 0.5 * late, to: from + over - 0.24 * over + late, bones: new RegExp(`^small_${'ab'[n % 2]}${Math.floor(n / 2)}$`), turn: NONE, size: [(much * Math.min(GREAT[k], LARGEST) * (0.3 + 0.55 * SMALL[i])) / is - 1, 0.15, 0] };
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

/** Of what goes round with a loop: so much later than the rest. */
const after = (from: number, more: More = {}): More => ({ ...more, from, to: 1 + from });

/** As he waits his upper half is wrung slowly round on the lower, and back; and when the small ones have all but made something of themselves (frames `from` to `to`), he bows over whoever stands there to look. */
const hangs = (from: number, to: number, much: number): readonly MotionAdd[] => [
  { from: 0, to: 480, round: true, does: [bows([0, 9 * much, 0], { beats: 1 }), bows([0, 0, 4 * much], after(0.2, { beats: 1 })), bows([2.5 * much, 0, 0], after(0.1, { beats: 2 }))] },
  { from, to, does: [bows([15 * much, 0, 0], { hold: 0.42 }), tips([2.5, 0, 0], { from: 0.05, hold: 0.42 }), fills(3, 0.06, 0.1, { from: 0.2, hold: 0.3 })] },
];

/** What his going does to him, over and over: the foot of him and the greatest fill, he hangs over on them, and the shoulders and the top are drained for it. */
const pours = (long: number): readonly MotionAdd[] => [{ from: 0, to: long, round: true, does: [
  fills(6, 0.3, 0.3, after(0, { beats: 2 })),
  fills(3, 0.15, 0.2, after(0.06, { beats: 2 })),
  fills(4, 0.12, 0.1, after(0.1, { beats: 2 })),
  fills(5, 0.12, 0.1, after(0.14, { beats: 2 })),
  fills(1, -0.2, -0.2, after(0.04, { beats: 2 })),
  fills(2, -0.2, -0.2, after(0.08, { beats: 2 })),
  fills(0, -0.25, -0.2, after(0.12, { beats: 2 })),
  bows([9, 0, 0], {}),
  bows([9, 0, 0], after(0.05, { beats: 2 })),
  tips([3, 0, 0], after(0.12, { beats: 2 })),
] }];

/** He is turned as a wheel is, about the middle of the ring they stand in, so many degrees to his right. */
const wheels = (deg: number, more: More = {}): MotionStroke => {
  const a = (deg * Math.PI) / 180;
  return tips([0, 0, deg], { ...more, move: [0.43 * Math.sin(a), 0.43 * (1 - Math.cos(a)), 0] });
};

/**
 * The small ones that were struck are gone, as bubbles are, and what they had came out of the great one they keep about: that is pinched by it, and fills
 * again past its fullness while the small ones bud; and whichever it is, on whatever side of him, it goes on from it through the rest to the greatest, that
 * hangs before you, for no wound of his is where it was done alone. `who`: which of them, by their numbers; `host`: the great one; `on`: by whom it comes to the greatest.
 */
const popped = (row: 'a' | 'b', part: number, who: string, host: number, on: readonly number[], turn: Turn): MotionWince => ({ at: new RegExp(`^small_${row}${part}$`), over: 0.85, does: [
  { bones: new RegExp(`^small_${row}(${who})$`), turn: NONE, size: [-0.95, 0, 0], side: 'own', to: 0.8, hold: 0.4 },
  { bones: new RegExp(`^small_${row === 'a' ? 'b' : 'a'}(${who})$`), turn: NONE, size: [1.5, 0.5, 0], side: 'own', from: 0.03, hold: 0.35 },
  fills(host, -0.42, -0.6, { to: 0.5, hold: 0.3 }),
  fills(host, 0.2, 0.35, { from: 0.45, hold: 0.15 }),
  ...runs(on, 0.24, 0.45, 0.07, { from: 0.06, to: 0.8, hold: 0.1 }),
  ...runs(on, -0.12, -0.2, 0.07, { from: 0.42 }),
  bows([-9, 0, 0], { along: true, to: 0.6 }),
  bows(turn, { from: 0.08, to: 0.85, hold: 0.2 }),
] });

/**
 * A wound. The one that is struck is driven in among the rest, that make way for it one after another (`dent`); and then each does what it can, by where it
 * hangs: the topmost bursts, as a bubble does that has come up; a shoulder runs over into the other shoulder, and the top of him is wrung round by it; the
 * greatest is pressed in, and comes out again over the others; one of the two low ones is struck out from under him, and he goes down over that
 * side; the one at the foot breaks into small ones and runs together again, and the rest hang over it while it does; and in the midst of him all
 * of them go dark and shrink from one another.
 */
const wounds = (own: readonly MotionWince[] = []): MotionHurt => ({
  guard: 0, pain: 0, slow: 0.5, knock: { far: 0.03, hz: 0.7, damp: 0.4, tilt: 3 },
  dent: { bones: ALL, push: 0.13, girth: 0, reach: 0.22, speed: 2, hz: 1.5, damp: 0.22, size: 0.16, out: 0.5, ball: 0.3 },
  own: [
    { at: /^globe_0$/, over: 0.8, does: [...breaks(0, 0.75, { hold: 0.35 }), bows([-18, 0, 0], { along: true, to: 0.6, hold: 0.3 }), bows([8, 0, 0], { along: true, from: 0.5 })] },
    { at: /^globe_[12]$/, over: 0.85, does: [
      { bones: /^(globe|echo)_[12]$/, turn: NONE, size: [-0.45, -0.5, 0], hold: 0.35 },
      { bones: /^(globe|echo)_[12]$/, turn: NONE, size: [0.28, 0.3, 0], from: 0.1, hold: 0.3, side: 'far' },
      bows([0, 24, 0], { side: 'struck', along: true, to: 0.7, hold: 0.3 }),
      bows([0, 0, -8], { side: 'struck', from: 0.05, to: 0.75, hold: 0.3 }),
      bows([0, -10, 0], { side: 'struck', along: true, from: 0.55 }),
    ] },
    { at: /^globe_3$/, over: 0.9, does: [
      fills(3, -0.25, -0.6, { to: 0.35, hold: 0.3 }),
      fills(3, 0.22, 0.4, { from: 0.28, to: 0.85, hold: 0.2 }),
      ...runs([1, 2, 4, 5, 0, 6], -0.16, -0.3, 0.03, { from: 0.25, to: 0.95 }),
      goes([0, 0, -0.05], { along: true, to: 0.7, hold: 0.3 }),
    ] },
    { at: /^globe_[45]$/, over: 0.9, does: [
      { bones: /^(globe|echo)_[45]$/, turn: NONE, size: [-0.55, -0.6, 0], hold: 0.35 },
      { bones: /^(globe|echo)_[45]$/, turn: NONE, size: [0.22, 0.3, 0], from: 0.1, hold: 0.3, side: 'far' },
      fills(3, 0.28, 0.4, { from: 0.12, to: 0.8, hold: 0.2 }),
      tips([0, 0, -17], { side: 'struck', to: 0.7, hold: 0.35 }),
      tips([0, 0, 4], { side: 'struck', from: 0.55 }),
      bows([0, 0, 8], { side: 'struck', from: 0.1, to: 0.8 }),
    ] },
    { at: /^globe_6$/, over: 0.8, does: [
      ...breaks(6, 0.6, { hold: 0.35 }),
      bows([-6, 0, 0], { along: true, to: 0.3, hold: 0.2 }),
      bows([17, 0, 0], { from: 0.12, to: 0.95, hold: 0.35 }),
    ] },
    { at: /^middle$/, over: 0.9, does: [...runs([3, 6, 4, 5, 1, 2, 0], -0.28, -0.85, 0.02, { to: 0.75, hold: 0.35 }), ...runs([3, 6, 4, 5, 1, 2, 0], 0.12, 0.2, 0.02, { from: 0.55 })] },
    popped('a', 0, '[0-7]', 1, [0, 3, 4], [0, 16, 0]),
    popped('b', 0, '[0-7]', 0, [1, 2, 3], [-12, 0, 0]),
    popped('a', 1, '[89]|1[0-5]', 2, [0, 3, 5], [0, -16, 0]),
    popped('b', 1, '[89]|1[0-5]', 3, [1, 4, 6, 5, 2], [9, 0, 0]),
    popped('a', 2, '1[6-9]|2[0-3]', 5, [3, 2], [0, 0, 9]),
    popped('b', 2, '1[6-9]|2[0-3]', 4, [3, 1], [0, 0, -9]),
    popped('a', 3, '2[4-9]', 6, [4, 3, 1], [11, 12, 0]),
    popped('b', 3, '2[4-9]', 6, [5, 3, 2], [11, -12, 0]),
    ...own,
  ],
});

/** When he is in more places than one the blade finds a globe that is not there any more: it is gone, and where it will be stands as it stood; then it is there, and gone, and there. */
const elsewhere: readonly MotionWince[] = GREAT.map((_, k) => ({ at: new RegExp(`^globe_${k}$`), over: 0.85, does: [[0, 0.44], [0.5, 0.72]].map(([from, to]) => (
  { bones: new RegExp(`^globe_${k}$`), turn: NONE, size: [-0.9, 0, 0], side: 'own', from, to, hold: 0.55 }
)) }));

export const MOTION: Motion = {
  steps: null,
  rig: { hips: 'root', trunk: ['middle'], beside: /^(globe_\d|echo_\d|small_[ab]\d+|ring)$/ }, // (the smallest, in the midst of them, is all the waist he has)
  hover: { far: 0.006, up: 0.008, every: 9, lift: 0.042 }, // (its clips have its lowest globes a hair off the floor: they rolled over it)
  borne: { high: 0.01, clear: 0.048 },
  swells: [{ bones: ALL, much: 0.045, every: 1.9, late: 0.1, tall: 1, still: 0.4 }],
  soft: [{ bones: /^middle$/, hz: 1.3, damp: 0.3, share: 0.5, most: 14 }], // (what is above comes round after what is below, and swings past it)
  wheels: 1.6, // the globes change places, and are not turned as one
  adds: {
    idle: hangs(262, 440, 1),
    'idle@1': hangs(246, 460, 1.1),
    // (and when he is not one place any more he has bowed already, to the one side and to the other, before he is seen to)
    'idle@2': [
      { from: 0, to: 480, round: true, does: [bows([0, 11, 0], { beats: 2 }), bows([0, 0, 5], after(0.2, { beats: 1 }))] },
      { from: 100, to: 212, does: [bows([13, 0, 9], { hold: 0.62 })] },
      { from: 284, to: 420, does: [bows([15, 0, -8], { hold: 0.66 })] },
    ],
    // He pours himself along: those before swell and come down, and those behind are emptied into them; then they are let go, and he has come so much nearer.
    walk: pours(150),
    run: pours(96),
    // "Prodigious waves that smote and burned and thundered" (Through the Gates of the Silver Key): what he says goes up through him from globe to globe.
    speak: [{ from: 0, to: 120, round: true, does: [...UP.map((k, i) => fills(k, 0.15, 0.25, after(0.07 * i, { beats: 2 }))), bows([4, 0, 0], after(0.3, { beats: 2 })), bows([0, 0, 3], { beats: 1 })] }],
    // What is to go out of the one in front is drawn into it from all the others, and they are thrown back by it, and fill again.
    yog_ray: [
      { from: 0, to: 42, does: [...runs([0, 4, 2, 5, 1, 6], -0.22, -0.5, 0.05, { hold: 0.3 }), fills(3, 0.16, 0.3), bows([-20, 0, 0], { hold: 0.5 }), goes([0, 0.02, -0.07], { hold: 0.5 })] },
      { from: 46, to: 85, does: [bows([-12, 0, 0], { to: 0.55, hold: 0.1 }), bows([12, 0, 0], { from: 0.35, hold: 0.2 }), ...runs([6, 1, 5, 2, 4, 0], 0.13, 0.1, 0.06)] },
    ],
    // They run together where he comes out of it, each a little too full.
    yog_iris: [{ from: 46, to: 79, does: [...runs(UP, 0.15, 0.1, 0.06), bows([0, -18, 0], { from: 0.1, hold: 0.15 })] }],
    yog_spheres: [{ from: 46, to: 80, does: [...runs([3, 1, 2, 4, 5, 0, 6], -0.18, -0.3, 0.04, { hold: 0.2 }), bows([10, 0, 6], { from: 0.1, hold: 0.25 })] }],
    // He winds himself round and lets the four go out of that, and what is left of him hangs over the place till they come home.
    yog_quarters: [
      { from: 0, to: 38, does: [bows([0, 26, 0], { to: 0.8, hold: 0.2 }), bows([-8, 0, 0], { from: 0.3, hold: 0.3 })] },
      { from: 50, to: 97, does: [bows([15, 0, 0], { to: 0.7, hold: 0.25 }), bows([0, -12, 5], { from: 0.4 }), ...runs([4, 1, 2, 5, 3, 6, 0], 0.13, 0.1, 0.05, { from: 0.3 })] },
    ],
    // They empty as they go up, for the light is run out of them into the crown; and when it is let go they come down on themselves.
    yog_storm: [
      { from: 0, to: 34, does: [...runs([6, 4, 5, 3], -0.2, -0.4, 0.07, { hold: 0.3 }), bows([6, -20, 0], { hold: 0.25 })] },
      { from: 46, to: 87, does: [bows([13, 10, 0], { to: 0.75, hold: 0.2 }), bows([-6, -5, 0], { from: 0.6 }), ...runs([0, 1, 2, 3, 4, 5, 6], 0.15, 0.1, 0.05, { from: 0.15 })] },
    ],
    // He leans away from where he is to come down.
    yog_keeper: [
      { from: 4, to: 64, does: [bows([-13, 0, 0], { from: 0.25, hold: 0.45 }), bows([0, 14, 0], { beats: 1 }), ...runs([6, 5, 4, 3, 2, 1], -0.15, -0.2, 0.06, { hold: 0.3 })] },
      { from: 84, to: 122, does: [...runs([6, 4, 5, 3, 1, 2, 0], 0.15, 0.1, 0.05), bows([-10, 0, 4], { from: 0.2, hold: 0.2 })] },
    ],
    // The six are broken out of the great ones, that have so much the less; and what was let go is made up again.
    yog_volley: [
      { from: 0, to: 40, does: [...runs([1, 2, 0, 4, 5, 3], -0.24, -0.4, 0.04, { hold: 0.4 }), bows([-14, 30, -8], { from: 0.05, hold: 0.45 }), goes([0.06, 0, -0.04], { hold: 0.5 })] },
      { from: 50, to: 87, does: [bows([14, 0, 0], { to: 0.75, hold: 0.15 }), bows([-5, 0, 0], { from: 0.6 }), ...runs([3, 5, 4, 2, 1, 0], 0.13, 0.1, 0.06)] },
    ],
    // What stands over the cross is wound up before that is turned, and runs on after it has stopped.
    yog_iris_sweep: [
      { from: 2, to: 44, does: [bows([0, 24, 0], { hold: 0.35 }), bows([0, 0, 6], { from: 0.15, hold: 0.2 })] },
      { from: 98, to: 129, does: [bows([0, -24, 0], { hold: 0.15 }), ...runs([3, 1, 2, 0], 0.13, 0.1, 0.07, { from: 0.1 })] },
    ],
    yog_globes: [
      { from: 0, to: 34, does: [bows([0, -24, 0], { hold: 0.3 }), ...runs(UP, 0.12, 0.2, 0.05, { hold: 0.2 })] },
      { from: 112, to: 156, does: [...runs([0, 1, 2, 3, 4, 5, 6], -0.18, -0.3, 0.05, { hold: 0.2 }), bows([0, 20, 6], { to: 0.9, hold: 0.15 })] },
    ],
    yog_starfall: [{ from: 52, to: 95, does: [bows([-13, 0, 0], { to: 0.7, hold: 0.3 }), bows([7, 5, 0], { from: 0.55 }), ...runs([6, 4, 5, 3, 1, 2, 0], 0.14, 0.1, 0.05)] }],
    yog_maw_burst: [{ from: 38, to: 74, does: [...runs([3, 4, 5, 6, 1, 2, 0], 0.16, 0.2, 0.05), bows([-13, 0, 0], { to: 0.7, hold: 0.15 }), bows([7, 0, 0], { from: 0.55 })] }],
    // Knocked apart, the upper half of him goes over and hangs there, and swings back past the lower.
    stagger: [{ from: 0, to: 34, does: [bows([-17, 9, 0], { to: 0.75, hold: 0.25 }), bows([8, -5, 0], { from: 0.58 }), ...runs([6, 3, 4, 5, 1, 2, 0], -0.2, -0.2, 0.04, { hold: 0.2 })] }],
    guardBreak: [{ from: 0, to: 70, does: [bows([-20, 0, -11], { to: 0.62, hold: 0.35 }), bows([13, 0, 9], { from: 0.5, hold: 0.25 }), ...runs([6, 3, 4, 5, 1, 2, 0], -0.28, -0.2, 0.04, { hold: 0.35 })] }],
    parried: [{ from: 0, to: 64, does: [bows([-8, -28, 0], { to: 0.68, hold: 0.3 }), bows([4, 13, 0], { from: 0.52 }), ...runs([6, 5, 3, 2, 4, 1, 0], -0.2, -0.2, 0.05, { hold: 0.25 })] }],
    // He is there, and there was no moment in which he was not. Then all of him comes over, to see what has called him.
    arrive: [
      { from: 40, to: 300, does: [bows([20, 0, 0], { from: 0.05, hold: 0.45 }), tips([3.5, 0, 0], { from: 0.1, hold: 0.4 }), bows([0, 13, 0], { beats: 1, from: 0.1 })] },
      { from: 150, to: 300, does: runs(UP, 0.18, 0.35, 0.08) },
      { from: 260, to: 372, does: [bows([-9, 0, 0], { hold: 0.2 })] },
    ],
    // They are wrung out of one another till they stand round in a ring; it is turned, as a dial is; and they are wrung in again.
    phase: [
      { from: 0, to: 58, does: [bows([0, 38, 0], { hold: 0.2 }), ...runs([3, 1, 2, 4, 5, 6, 0], 0.13, 0.3, 0.05)] },
      { from: 44, to: 170, does: [wheels(38, { hold: 0.2 })] },
      { from: 138, to: 180, does: [bows([0, -22, 0], { hold: 0.15 }), ...runs([0, 1, 2, 3, 4, 5, 6], 0.15, 0.2, 0.05)] },
    ],
    // "Past, present, future, all are one": one after the other is gone, and there again, and none of them waits for the last.
    'phase@2': [{ from: 4, to: 132, does: [...runs([1, 5, 0, 4, 2, 6, 3], -0.85, 0, 0.11, { hold: 0.3 }), bows([0, 20, 0], { beats: 2 }), bows([8, 0, 0], { beats: 3 })] }],
    // Each fills before it goes out, and the rest hang over where it was.
    death: [
      ...([[6, 12], [4, 21], [1, 30], [0, 38], [5, 45], [2, 52], [3, 60]] as const).map(([k, at]): MotionAdd => ({ from: at - 12, to: at + 6, does: [fills(k, 0.22, 0.3, { hold: 0.2 })] })),
      { from: 4, to: 80, does: [bows([14, 0, 9], { hold: 0.4 })] },
    ],
  },
  hurt: wounds(),
  // One of them comes apart and runs together again; the one shoulder of him empties into the other; the topmost goes, as the last breath of one
  // under water does, and there is another; and something goes up through all of them.
  habits: [
    { every: [2.2, 4.6], over: 1.1, does: breaks(5, 0.5, { hold: 0.35 }) },
    { every: [2.6, 5], over: 1.1, does: breaks(4, 0.5, { hold: 0.35 }) },
    { every: [1.8, 4], over: 1.2, does: [{ bones: /^(globe|echo)_[12]$/, turn: NONE, size: [-0.5, -0.3, 0], hold: 0.35, side: 'struck' }, { bones: /^(globe|echo)_[12]$/, turn: NONE, size: [0.28, 0.2, 0], from: 0.05, hold: 0.35, side: 'far' }, bows([0, 0, -8], { side: 'struck', from: 0.1, hold: 0.3 })] },
    { every: [1.8, 4], over: 0.9, does: breaks(0, 0.8, { hold: 0.2 }) },
    { every: [2, 4], over: 1.3, does: runs(UP, 0.16, 0.3, 0.09) },
  ],
  later: [
    { from: 2, swells: [{ bones: ALL, much: 0.06, every: 1.3, late: 0.1, tall: 1, still: 0.4 }], hurt: wounds(elsewhere) },
  ],
};
