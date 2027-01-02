/**
 * "The blind idiot god Azathoth, Lord of All Things, encircled by his flopping horde of mindless and amorphous dancers, and lulled by the thin
 * monotonous piping of a daemoniac flute" (The Haunter of the Dark). He goes nowhere and looks at nothing. What is heaped on him lolls from side
 * to side to that piping like the head of a sleeper, about in the time his court dances in (render/courtTime.ts), and is heaved up again before
 * it has slid off; and he "gnaws hungrily" in his sleep.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion, MotionAdd, MotionStroke, MotionWince } from '../motionTypes';
import { allAtOnce } from '../strokes';

type More = Partial<MotionStroke>;
type Turn = MotionStroke['turn'];
const NONE = [0, 0, 0] as const;

const FLESH = /^(core|crown|lobe\d+|rim\d+|knob\d+)$/;
const LOW = /^(lobe|rim)\d+$/;
const REARED = /^rope(7|8|9|10|11)_\d$/; // the five that stand up behind the whirl
const LIES = [[0.41, 0.91], [0.94, 0.34], [0.91, -0.42], [0.31, -0.95], [-0.55, -0.83], [-0.99, -0.13], [-0.43, 0.9]]; // and which way each of the seven goes that lie out over him and the floor: to his left, ahead

const BULK = 0.32; // of a loll, what the bulk under it goes over with it

/** The heap of him rolled over: the bulk a little, what is heaped on it the most, and that later. The ropes laid out over the floor lie as they lay: rolled with him their ends went through it. */
const lolls = ([x, y, z]: Turn, more: More = {}): readonly MotionStroke[] => [
  { side: 'own', ...more, bones: /^core$/, turn: [BULK * x, BULK * y, BULK * z] },
  ...(more.side === 'struck' ? (['struck', 'far'] as const) : ['own' as const]).map((side): MotionStroke => ({ ...more, side, bones: /^rope[0-6]_0$/, turn: [-BULK * x, -BULK * y, -BULK * z] })), // (all seven of them, whichever side he rolls to)
  { side: 'own', ...more, bones: /^crown$/, turn: [x, y, z], from: (more.from ?? 0) + 0.04, to: (more.to ?? 1) + ((more.to ?? 0) >= 1 ? 0.04 : 0) }, // (as long as the rest of what goes round, `after`; any other is over with them)
];

/** When a stroke is to be over so that the last of its bones, `joints` further on, is still in time with the rest: a clip that ends before that cuts it off with a jerk. What goes round with a loop (`after`) has no end. */
const ends = ({ to = 1, late = 0 }: More, joints: number): number => (to > 1 ? to : Math.min(to, 1 - joints * late));

/** The ropes that stand, a little at each joint, the ends of them last. */
const ropes = (turn: Turn, more: More = {}): MotionStroke => {
  const all: More = { late: 0.02, ...more };
  return { side: 'own', ...all, bones: REARED, turn, to: ends(all, 7) };
};

/** He is pressed flat and wide, and stands up high and narrow again. */
const slops = (by: number, beats: number, more: More = {}): MotionStroke => {
  const all: More = { late: 0.03, ...more };
  return { side: 'own', ...all, bones: FLESH, turn: NONE, size: [by, -by, by], beats, to: ends(all, 2) };
};

/** He fills himself, or (less than nought) lets that go. */
const fills = (by: number, more: More = {}): MotionStroke => ({ side: 'own', ...more, bones: FLESH, turn: NONE, size: [by, 0.8 * by, by] });

/** The whirl in him comes wide, or (less than nought) is drawn shut. */
const whirls = (by: number, more: More = {}): MotionStroke => ({ side: 'own', ...more, bones: /^whirl$/, turn: NONE, size: [by, by, by] });

/** Which way each of his mouths looks, degrees to his left from straight ahead. */
const MOUTHS = [-33, 7, 46, 92, 138, 186, 234, 289];

/** One of them comes open (or, less than nought, is shut): its lip up, and its jaw down by less, for he lies on that, and a dome stands close behind the one in front. */
const gapes = (k: number, deg: number, more: More = {}): readonly MotionStroke[] => {
  const a = (MOUTHS[k] * Math.PI) / 180;
  const about = (by: number): Turn => [by * Math.cos(a), 0, -by * Math.sin(a)];
  return [
    { side: 'own', ...more, bones: new RegExp(`^jaw_${k}$`), turn: about(0.4 * deg) },
    { side: 'own', ...more, bones: new RegExp(`^lip_${k}$`), turn: about(-deg) },
  ];
};

/** Of what goes round with a loop: so much later than the rest, and as long as that (one that ended with the round would jump there). */
const after = (from: number, more: More = {}): More => ({ ...more, from, to: 1 + from });

/** He lolls to the pipes: over to the one side and to the other so many times a round, his top sunk a little at the end of each way, and the ropes that stand flopped over after it. */
const lulled = (beats: number, much: number): readonly MotionAdd[] => [{ from: 0, to: 480, round: true, does: [
  ...lolls([0, 0, 13 * much], after(0, { beats })),
  ...lolls([4 * much, 0, 0], after(0.03, { beats: 2 * beats })),
  ...lolls([0, 6 * much, 0], after(0.18 / beats, { beats })),
  ropes([0, 0, 2.6 * much], after(0.2 / beats, { beats, late: 0.03 / beats })),
  ropes([1.4 * much, 0, 0], after(0.12 / beats, { beats: 2 * beats, late: 0.02 / beats })),
] }];

/** "The thin monotonous piping": he sinks under the note as it swells, and is wrung up out of that as it runs out of him, over to `side`. */
const piped = (goes: number, over: number, side: number, much = 1): readonly MotionAdd[] => [
  { from: 0, to: goes, does: [fills(-0.14 * much, { hold: 0.35 }), ...lolls([21 * much, 0, -13 * side * much], { hold: 0.3 }), ropes([5.5 * much, 0, 0], { hold: 0.3 })] },
  { from: goes, to: over, does: [slops(-0.24 * much, 1.5), ...lolls([-20 * much, 0, 19 * side * much], { to: 0.9, hold: 0.15 }), ropes([-7 * much, 0, 4 * side], { to: 0.95, hold: 0.1 })] },
];

/** The light in him looks out and is carried round, `way` 1 to his left: all that is heaped on him is wrung round with it, and is dragged back after. */
const raying = (first: number, last: number, over: number, way: number, bucks: number): readonly MotionAdd[] => [
  { from: 6, to: first, does: [fills(-0.06, { hold: 0.5 }), ...lolls([-6, -14 * way, 6 * way], { hold: 0.5 })] },
  { from: first - 10, to: last + 10, does: [...lolls([0, 14 * way, 0], { beats: -1 }), ...lolls([0, 0, 9 * way], { beats: 1 }), ...lolls([5, 0, 0], { beats: bucks }), ropes([0, 0, 5 * way], { beats: 2, late: 0.03 }), ropes([4, 0, 0], { beats: bucks, late: 0.03, from: 0.05 })] },
  { from: last, to: over, does: [slops(0.12, 1.5, { to: 0.8 }), ...lolls([13, 0, -7 * way], { to: 0.8, hold: 0.2 }), ...lolls([-5, 0, 5 * way], { from: 0.55 })] },
];

/** The mouth in front, where a clip has its jaw so far down that the dome behind it comes through its throat: the jaw is kept up, and it gapes by its lip. */
const clears = (from: number, to: number, hold: number, much = 1): MotionAdd => {
  const a = (MOUTHS[1] * Math.PI) / 180;
  const about = (by: number): Turn => [by * Math.cos(a), 0, -by * Math.sin(a)];
  return { from, to, does: [{ bones: /^jaw_1$/, turn: about(-34 * much), side: 'own', hold }, { bones: /^lip_1$/, turn: about(-10 * much), side: 'own', hold }] };
};

/** He rolls all the way round on himself: ahead, to his left, back, to his right. */
const rolls = (much: number, beats: number, side: number, more: More = {}): readonly MotionStroke[] => {
  const from = more.from ?? 0;
  const quarter = ((more.to ?? 1) - from) / (4 * beats);
  return [
    ...lolls([much, 0, 0], { ...more, beats }),
    ...lolls([0, 0, -much * side], { ...more, beats, from: from + quarter }),
    ropes([0, 0, 0.25 * much * side], { ...more, beats, late: 0.015 }),
  ];
};

/** A drum is struck at frame `at`, and he with it, over to `side`. */
const struck = (at: number, side: number, much: number): readonly MotionAdd[] => [{ from: at - 3, to: at + 21, does: [
  { bones: FLESH, turn: NONE, size: [-0.1 * much, 0.24 * much, -0.1 * much], side: 'own', to: 0.6, hold: 0.1, late: 0.04 },
  { bones: FLESH, turn: NONE, size: [0.11 * much, -0.17 * much, 0.11 * much], side: 'own', from: 0.42, hold: 0.1, late: 0.04 },
  ...lolls([-11 * much, 0, 15 * side * much], { to: 0.7, hold: 0.1 }),
  ...lolls([10 * much, 0, -5 * side * much], { from: 0.45, hold: 0.1 }),
  ropes([-5 * much, 0, 3 * side * much], { to: 0.8, hold: 0.1, late: 0.03 }),
] }];

/** So much flesh is a moment in going where a blow sends it, and then there; and it is long in coming back. */
const jarred = (...does: readonly MotionStroke[]): readonly MotionStroke[] => allAtOnce(does, 0.06, 0.34);

/** What a sleeper does that is pricked, and does not wake: the one thing or the other, and never the same on two sides of him running. */
const DREAMS: readonly (readonly MotionStroke[])[] = [
  // he rolls down over it, and lies on the place
  jarred(...lolls([25, 0, 0], { toward: true, to: 0.9, hold: 0.45 }), ropes([6, 0, 0], { toward: true, from: 0.04, to: 0.9, hold: 0.35 })),
  // he draws in a breath, all his height of it, holds that, and it goes out of him
  [
    ...jarred({ side: 'own', bones: FLESH, turn: NONE, size: [-0.14, 0.3, -0.14], to: 0.6, hold: 0.5 }, ropes([-5, 0, 0], { to: 0.62, hold: 0.4 }), ...lolls([-12, 0, 0], { to: 0.6, hold: 0.4 })),
    { side: 'own', bones: FLESH, turn: NONE, size: [0.16, -0.24, 0.16], from: 0.52, hold: 0.2 },
  ],
  // he turns over, away from it
  jarred(...lolls([-27, 0, 0], { toward: true, to: 0.92, hold: 0.5 }), { side: 'own', bones: LOW, turn: NONE, size: [0, 0.14, 0], to: 0.8, hold: 0.4 }, ropes([-6, 0, 0], { toward: true, from: 0.03, to: 0.9, hold: 0.35 })),
  // all of him lets go, and he lies as flat as he can, the ropes of him fallen apart
  jarred({ side: 'own', bones: FLESH, turn: NONE, size: [0.2, -0.34, 0.2], to: 0.88, hold: 0.5 }, { bones: REARED, turn: [0, 0, -7], side: 'pair', from: 0.03, to: 0.9, hold: 0.4 }),
  // and he feels for it: every rope that stands is put down to the place, tip last
  [ropes([13, 0, 0], { toward: true, to: 0.9, hold: 0.35, late: 0.03 }), ...jarred(...lolls([10, 0, 0], { toward: true, to: 0.8, hold: 0.35 })), { side: 'own', bones: REARED, turn: [0, 0, 5], beats: 3, from: 0.3, to: 0.8, late: 0.02 }],
];
const DREAMT = [1, 0, 2, 3, 4, 1, 2, 3]; // which of those each of his mouths is pricked to

/** He is cut in a mouth: it shuts upon what cut it, as on anything that comes into it, and chews. The two beside it open. */
const bitten = (k: number): MotionWince => ({ at: new RegExp(`^mouth_${k}$`), over: 1, does: [
  ...jarred(
    { bones: new RegExp(`^jaw_${k}$`), turn: [-22 * Math.cos((MOUTHS[k] * Math.PI) / 180), 0, 22 * Math.sin((MOUTHS[k] * Math.PI) / 180)], side: 'own', to: 0.4, hold: 0.45 },
    { bones: new RegExp(`^mouth_${k}$`), turn: NONE, size: [0.34, 0.34, 0.34], side: 'own', to: 0.9, hold: 0.45 },
  ),
  ...gapes(k, 24, { from: 0.32, beats: 3 }),
  ...gapes((k + 1) % 8, 28, { from: 0.14, to: 0.9, hold: 0.2 }),
  ...gapes((k + 7) % 8, 28, { from: 0.22, to: 0.98, hold: 0.2 }),
  ...DREAMS[DREAMT[k]],
] });

export const MOTION: Motion = {
  rig: { hips: 'core', trunk: [], head: 'crown', limbs: /^rope\d+_\d$/, rides: /^(dome|mouth)_\d$/, rigid: /^dome_\d$/ }, // (a dome is a blister of the hide it is grown in: pressed in, it does not turn there)
  steps: null,
  casts: null, // (what he sends is his court's: how he goes with each is said below)
  sole: { of: /^(root|core|crown|lobe\d+|rim\d+)$/, lobes: 10, high: 0.2, flat: 0.03 },
  swells: [{ bones: FLESH, much: 0.05, every: 1.3, late: 0.1, still: 0.5 }],
  soft: [
    { bones: /^crown$/, hz: 1.5, damp: 0.24, share: 0.2, most: 6 },
    { bones: /^rope\d+_[2-7]$/, hz: 2.6, damp: 0.32, share: 0.25, most: 9 },
  ],
  adds: {
    idle: lulled(2, 1),
    'idle@1': lulled(2, 1.15),
    'idle@2': lulled(3, 1.1),
    'idle@3': lulled(5, 0.8), // (too fast)
    // He mutters "things he had dreamed but could not understand": the mouths in front work, no two together, and the heap of him strains after it.
    speak: [{ from: 0, to: 120, round: true, does: [
      ...gapes(0, 13, { beats: 3 }), ...gapes(1, 16, after(0.1, { beats: 4 })), ...gapes(2, 13, after(0.07, { beats: 5 })), ...gapes(7, 12, after(0.2, { beats: 3 })),
      ...lolls([5, 0, 0], after(0, { beats: 2 })), ...lolls([0, 0, 6], after(0.1, { beats: 1 })),
    ] }],
    blind_rays: raying(96, 196, 276, -1, 2),
    chaos_rays: raying(100, 225, 310, 1, 4), // (that one goes by fits)
    dirge: piped(48, 71, 1),
    dirge_2: piped(14, 37, -1, 0.75),
    dirge_3: piped(14, 51, 1, 1.1),
    // The thirteen turn about him, and he rolls round with them.
    dance: [{ from: 0, to: 97, does: rolls(13, 1, 1) }],
    // Each beat of the drums goes into him: he is thrown up at it, narrow, over to the one side and at the next to the other, and comes down flat.
    drumbeat: [...struck(22, 1, 1.6), ...struck(44, 1, 1.2), ...struck(66, -1, 1.6)], // (that in the middle is hardly seen: it is the one the blow goes off at)
    seethe: [
      { from: 0, to: 40, does: [...lolls([-7, 0, 8], { hold: 0.35 }), slops(0.05, 4, { from: 0.4 })] },
      { from: 40, to: 85, does: [slops(0.13, 2.5), ...lolls([9, 0, -11], { hold: 0.1 })] },
    ],
    // It is breathed out of him, and he sinks down on himself.
    miasma: [
      clears(50, 95, 0.4),
      { from: 0, to: 46, does: [fills(0.12, { hold: 0.3 }), ...lolls([-13, 0, -5], { hold: 0.3 })] },
      { from: 44, to: 95, does: [fills(-0.12, { hold: 0.3 }), ...lolls([14, 0, 6], { hold: 0.3 }), ropes([4, 0, 0], { hold: 0.2 })] },
    ],
    // The ropes are put down through the floor: he is dragged down after them, on the one side and then the other, and heaves them out again.
    rift_tentacles: [
      { from: 0, to: 62, does: [...lolls([-10, 0, 7], { hold: 0.35 }), fills(0.06, { hold: 0.3 })] },
      { from: 60, to: 140, does: [...lolls([12, 0, 0], { hold: 0.5 }), ...lolls([0, 0, 9], { beats: 2 }), slops(0.08, 4)] },
      { from: 130, to: 174, does: [...lolls([-13, 0, -6], { to: 0.7, hold: 0.2 }), slops(0.1, 1.5, { from: 0.35 })] },
    ],
    // It goes out of him in swells, and at each he is heaved over to where that one goes.
    rift_cascade: [
      { from: 0, to: 84, does: [...lolls([0, 0, 10], { beats: 1.5 }), fills(0.06, { from: 0.5 })] },
      { from: 84, to: 245, does: [...lolls([8, 0, 0], { beats: 4 }), ...lolls([0, 0, 15], { beats: 2, from: 0.05 }), slops(0.12, 6, { to: 0.9 }), ropes([0, 0, 3], { beats: 2, from: 0.09, late: 0.01 })] },
    ],
    // "The spiral black vortices of that ultimate void": he is dragged round into the middle of himself, further each time.
    maelstrom: [
      clears(26, 127, 0.85),
      { from: 4, to: 60, does: [...rolls(7, 1, -1), whirls(0.25, { hold: 0.4 })] },
      { from: 50, to: 127, does: [...rolls(12, 1.5, -1), whirls(0.4, { hold: 0.6 }), fills(-0.08, { hold: 0.6 })] },
    ],
    maelstrom_burst: [
      { from: 0, to: 11, does: [fills(-0.16, { hold: 0.3 }), whirls(0.4, { hold: 0.3 })] }, // (drawn in upon the middle of himself; and what it throws out takes the top of him with it)
      { from: 15, to: 66, does: [slops(0.26, 2, { from: 0.04 }), ...lolls([21, 0, 15], { to: 0.62, hold: 0.15 }), ...lolls([-13, 0, -14], { from: 0.42 }), ropes([6, 0, 4], { to: 0.6, hold: 0.1, late: 0.03 }), ropes([-4, 0, -4], { from: 0.45, late: 0.02 })] },
    ],
    // Flutes, drums and dancers at once: he is thrown up higher at each beat of it.
    crescendo: [{ from: 0, to: 45, does: [slops(-0.18, 2.5, { to: 0.6 }), slops(0.28, 2, { from: 0.45 }), ...lolls([0, 0, 20], { beats: 2, to: 0.9 }), ...lolls([-22, 0, 0], { from: 0.2, hold: 0.25 }), ropes([0, 0, 7], { beats: 2, late: 0.02, to: 0.9 })] }],
    stagger: [{ from: 0, to: 34, does: [...lolls([-16, 6, 12], { to: 0.55, hold: 0.15 }), ...lolls([9, 0, -10], { from: 0.34 }), slops(0.15, 1.5, { from: 0.25 })] }],
    guardBreak: [
      { from: 0, to: 40, does: [...lolls([-16, 6, 12], { hold: 0.2 }), fills(-0.08)] },
      { from: 30, to: 70, does: [...lolls([11, 0, -10], { hold: 0.2 }), slops(0.14, 2)] },
    ],
    parried: [
      { from: 0, to: 36, does: lolls([-15, -7, -12], { hold: 0.2 }) },
      { from: 26, to: 64, does: [...lolls([10, 0, 9], { hold: 0.2 }), slops(0.12, 2)] },
    ],
    // The floor before the throne moves, is heaped up, and the heap of it rolls over in its sleep.
    arrive: [
      { from: 20, to: 200, does: [slops(0.13, 3), ...lolls([0, 0, 16], { beats: 1.5, from: 0.2 })] },
      { from: 190, to: 330, does: [...lolls([-9, 0, 15], { to: 0.55, hold: 0.25 }), ...lolls([8, 0, -15], { from: 0.4, to: 0.95, hold: 0.25 }), whirls(0.35, { from: 0.12, to: 0.7, hold: 0.3 }), ropes([0, 0, -4], { from: 0.05, to: 0.6 }), ropes([0, 0, 5], { from: 0.45 })] },
    ],
    // "He is heard to turn over", in the dark; and each of the three drums drives him nearer.
    phase: [
      clears(86, 116, 0.2, 0.55),
      { from: 0, to: 74, does: [...lolls([4, 14, 22], { hold: 0.4 }), ropes([0, 0, 3], { hold: 0.35 })] },
      { from: 58, to: 150, does: [...lolls([6, -14, -20], { to: 0.8, hold: 0.25 }), ...lolls([9, 0, 0], { beats: 3, to: 0.6 }), slops(0.12, 3, { to: 0.75 }), ropes([0, 0, -4], { to: 0.8, hold: 0.2 })] },
    ],
    // Every mouth of him opens and nothing comes: he strains after it from side to side, and then he is wrung open from the middle.
    'phase@2': [
      clears(18, 72, 0.1, 0.5),
      { from: 14, to: 78, does: [...lolls([10, 0, 0], { hold: 0.4 }), ...lolls([0, 0, 9], { beats: 2 })] },
      { from: 66, to: 178, does: [...lolls([0, 22, 0], { hold: 0.35, to: 0.85 }), { bones: REARED, turn: [0, 0, -5], side: 'pair', hold: 0.4, to: 0.9, late: 0.015 }, slops(0.05, 9, { from: 0.35, to: 0.8 }), whirls(0.25, { from: 0.2, to: 0.85 })] },
    ],
    // A bar of nothing: he is let hang where it left him. Then the flutes begin again, too fast.
    'phase@3': [
      { from: 0, to: 100, does: [...lolls([9, 0, 15], { hold: 0.72 }), ropes([2.5, 0, 2], { hold: 0.72 })] },
      { from: 90, to: 168, does: [...lolls([0, 0, 16], { beats: 3.5, late: 0 }), ...lolls([7, 0, 0], { beats: 7 }), ropes([0, 0, 4], { beats: 3.5, from: 0.05, late: 0.012 }), slops(0.09, 7)] },
    ],
    // "The flutes grow thin." He breathes in, rolls over, and sleeps better.
    death: [
      { from: 0, to: 34, does: [fills(0.12, { hold: 0.2 }), ...lolls([-10, 0, -9], { hold: 0.2 })] },
      { from: 16, to: 400, does: [...lolls([7, 10, 17], { hold: 0.87 }), { bones: /^rope(7|8|9|10|11)_0$/, turn: [-9, -13, -22], side: 'own', from: 0.05, hold: 0.87 }] }, // (and what stood up behind the whirl falls to the floor, and not through it)
    ],
  },
  hurt: { // he has no front and no sense: the blow goes into the boiling, and a ring of it goes out through the lobes; what he makes of it is made in his sleep
    guard: 0, pain: 0, give: 2, draws: 1.5, slow: 0.62,
    knock: { far: 0.012, hz: 0.9, damp: 0.4, tilt: 5 },
    dent: { bones: /^(core|crown|lobe\d+|rim\d+|knob\d+|dome_\d)$/, push: 0.08, girth: 0.24, ball: 0.55, reach: 0.24, speed: 5, hz: 2.4, damp: 0.12 },
    shy: [{ bones: REARED, deg: 12, reach: 0.4 }, { bones: /^rope[0-6]_\d$/, deg: 9, reach: 0.4 }, { bones: /^mouth_\d$/, deg: 10, reach: 0.4, after: 'place' }],
    own: [
      // "Gnaws hungrily": something touched him at the edge, and in his sleep he feels for it with every mouth he has, as a suckling does,
      // the near ones turned to the place (`shy`). That lap of him is snatched in, and all that is heaped on him, and the ropes of it, pour down over it.
      { at: /^rim$/, over: 1.05, does: [
        ...jarred(
          { bones: LOW, turn: NONE, size: [-0.2, -0.45, -0.2], side: 'struck', to: 0.3, hold: 0.45 },
          ...lolls([24, 0, 0], { toward: true, to: 0.95, hold: 0.45 }),
        ),
        { bones: /^rim\d+$/, turn: NONE, size: [-0.2, 0.5, -0.2], side: 'struck', from: 0.16, to: 0.8, hold: 0.35 },
        { bones: /^lobe\d+$/, turn: NONE, size: [0.34, -0.1, 0.34], side: 'struck', from: 0.12, hold: 0.35 },
        ropes([12, 0, 0], { toward: true, from: 0.05, to: 0.95, hold: 0.35, late: 0.025 }),
        ...MOUTHS.flatMap((_, k) => [...gapes(k, 26, { from: 0.03 * (k % 3), to: 0.94, hold: 0.45 }), ...gapes(k, 13, { from: 0.2, to: 0.9, beats: 3 })]),
      ] },
      { at: /^root$/, over: 1.05, does: [ // all the heap of him is driven down and out flat, as a hand does it to dough; and it comes up out of the middle higher than it was, and boils over
        ...jarred(
          { bones: FLESH, turn: NONE, size: [0.17, -0.34, 0.17], side: 'own', to: 0.36, hold: 0.4 },
          { bones: LOW, turn: NONE, size: [-0.16, -0.2, -0.16], side: 'struck', to: 0.3, hold: 0.45 },
        ),
        { bones: FLESH, turn: NONE, size: [-0.14, 0.38, -0.14], side: 'own', from: 0.27, to: 0.76, hold: 0.2, late: 0.03 },
        { bones: LOW, turn: NONE, size: [0.14, -0.2, 0.14], beats: 2, side: 'own', from: 0.5 },
        { bones: REARED, turn: [0, 0, 6], side: 'pair', from: 0.27, to: 0.9, hold: 0.25, late: 0.02 },
        ...lolls([-10, 0, 0], { toward: true, from: 0.27, to: 0.85, hold: 0.25 }),
      ] },
      { at: /^crown$/, over: 1.15, does: [ // it is knocked over as a sleeper's head is, all that stands on it flung out after, hangs, and lolls back past where it was
        ...jarred(...lolls([-34, 0, 0], { along: true, to: 0.5, hold: 0.45 })),
        ropes([-8, 0, 0], { along: true, from: 0.03, to: 0.55, hold: 0.3, late: 0.03 }),
        ...lolls([15, 9, 15], { from: 0.38, hold: 0.2 }),
        ropes([6, 0, 4], { along: true, from: 0.46, hold: 0.15, late: 0.02 }),
      ] },
      { at: /^domes$/, over: 1.15, does: [ // it breaks at once, there is nothing in it, and that whole side goes down with it; what was in it goes over into the others, and the ropes are shot up stiff
        ...jarred(
          { bones: /^dome_\d$/, turn: NONE, size: [-0.6, -0.75, -0.6], to: 0.4, hold: 0.5 },
          { bones: /^(lobe|knob)\d+$/, turn: NONE, size: [-0.1, -0.35, -0.1], side: 'struck', to: 0.8, hold: 0.45 },
          ropes([-6, 0, 0], { toward: true, to: 0.5, hold: 0.45, late: 0 }),
        ),
        { bones: /^dome_\d$/, turn: NONE, size: [-0.6, -0.75, -0.6], from: 0.2, hold: 0.15 },
        { bones: /^dome_\d$/, turn: NONE, size: [0.5, 0.5, 0.5], side: 'far', from: 0.1, hold: 0.25 },
        { bones: /^lobe\d+$/, turn: NONE, size: [0.1, 0.34, 0.1], side: 'far', from: 0.06, to: 0.85, hold: 0.35 },
        ...lolls([13, 0, 0], { toward: true, from: 0.04, to: 0.85, hold: 0.35 }),
      ] },
      { at: /^ropes$/, over: 1.1, does: [ // the others lash about for it, and nowhere near
        { bones: REARED, turn: [6, 0, 17], beats: 2, side: 'pair', late: 0.03 },
        ...LIES.map(([x, z], k): MotionStroke => ({ bones: new RegExp(`^rope${k}_\\d$`), turn: [-7 * z, 0, -7 * Math.abs(x)], side: 'far', from: 0.06, hold: 0.2, late: 0.02 })),
        ...jarred(...lolls([-6, 0, 13], { side: 'struck', to: 0.8, hold: 0.35 })),
      ] },
      ...MOUTHS.map((_, k) => bitten(k)),
    ],
  },
  // "Blasphemes and bubbles": a dome of him swells and breaks; a mouth gnaws on nothing; one of the ropes gropes up and falls; and what is
  // heaped on him slides further than it should and is hauled up.
  habits: [
    { every: [1, 2.2], over: 1, does: [{ bones: /^dome_[013]$/, turn: NONE, size: [0.45, 0.6, 0.45], to: 0.62, hold: 0.1 }, { bones: /^dome_[013]$/, turn: NONE, size: [-0.45, -0.55, -0.45], from: 0.52, hold: 0.15 }] },
    { every: [1, 2.4], over: 1, does: [...gapes(1, 22, { beats: 3 })] },
    { every: [1.4, 3], over: 1.1, does: [...gapes(0, 22, { beats: 3 }), ...gapes(2, 20, { beats: 2, from: 0.2 })] },
    { every: [1.2, 2.8], over: 1.2, does: [{ bones: /^rope[89]_\d$/, turn: [2, 3, -8], hold: 0.2, late: 0.03, to: 0.8 }] },
    { every: [2, 4], over: 1.4, does: lolls([7, 9, 12], { side: 'struck', hold: 0.35 }) },
  ],
};
