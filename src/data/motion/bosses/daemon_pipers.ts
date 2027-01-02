/**
 * "Two amorphous idiot flute-players", that stand up out of one heap. They have no face to look with and no mind to be hurt in, and what
 * they do is pipe: every note is a breath, and every paw is on a flute and stays there, "clutched in a monstrous paw", however the neck that
 * plays it goes. For half of the fight they never breathe together, and only the sound of the one keeps the other on; from then on they are in
 * step, and do all they do on one beat.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MASS } from '../motionKinds';
import type { Motion, MotionHurt, MotionStroke, MotionWince } from '../motionTypes';

type Turn = MotionStroke['turn'];
type More = Partial<MotionStroke>;
type Turned = readonly (readonly [bones: RegExp, turn: Turn])[];

/** The heap rolled over on its foot, the bottom of it first. Both of them stand on it, and every arm goes with them. */
const heaved = (x: number, y: number, z: number, more: More = {}): readonly MotionStroke[] => {
  const { from = 0, to = 1 } = more;
  return [
    { side: 'own', ...more, bones: /^heap1$/, turn: [0.5 * x, 0.5 * y, 0.5 * z] },
    { side: 'own', ...more, bones: /^heap2$/, turn: [0.5 * x, 0.5 * y, 0.5 * z], from: from + 0.05 * (to - from) },
  ];
};

/** An arm that goes after its flute: its upper half, its lower, and the paw. (The lower arms grow out of the heap, and not out of the neck that plays: what a neck does they have to be told of. Each of these was found by what keeps the paw where it lay on the flute.) */
const arm = (n: string, upper: Turn, fore: Turn, paw: Turn): Turned => [[new RegExp(`^arm_${n}_[12]$`), upper], [new RegExp(`^arm_${n}_[34]$`), fore], [new RegExp(`^paw_${n}$`), paw]];

/** What one of them does with its neck and its flute, and its arms with it: so much of it (`k`), in the times of `more`. */
const piping = (does: Turned) => (more: More = {}, k = 1): readonly MotionStroke[] => does.map(([bones, [x, y, z]]) => ({ side: 'own', ...more, bones, turn: [k * x, k * y, k * z] }));

const first = {
  standsUp: piping([ // its back straightens, and the top of it bends over the flute
    [/^neck_a[1-3]$/, [-6, 0, 0]], [/^neck_a[5-7]$/, [5, 0, 0]],
    ...arm('a1', [8, -5, 3], [-6, 15, -8], [6, -10, 6]), ...arm('a2', [-2, 5, -2], [-9, -19, 7], [9, 15, -3]), ...arm('a3', [3, -3, 3], [-19, 5, -7], [15, -3, 3]),
  ]),
  nods: piping([
    [/^neck_a[4-7]$/, [3, 0, 0]],
    ...arm('a1', [7, -4, 1], [-4, 12, -3], [4, -8, 2]), ...arm('a2', [10, 7, -1], [-11, -24, 2], [8, 17, -1]), ...arm('a3', [16, -5, 6], [-28, 8, -8], [18, -4, 2]),
  ]),
  chokes: piping([ // doubled up over it
    [/^neck_a[1-3]$/, [7, 0, 0]], [/^neck_a[4-7]$/, [5, 0, 0]],
    ...arm('a1', [11, -7, -1], [-7, 20, 5], [6, -13, -3]), ...arm('a2', [36, 7, 0], [-35, -30, -22], [21, 27, 14]), ...arm('a3', [47, -5, 13], [-60, -1, -24], [36, 6, 4]),
  ]),
  fluteAside: piping([ // (the lower of its paws have lost it)
    [/^flute_a$/, [0, -20, 0]], [/^neck_a[4-7]$/, [0, -6, 0]],
    ...arm('a1', [-3, -19, 1], [5, 11, -1], [-1, -14, 0]), ...arm('a2', [4, -15, 13], [-7, 20, -15], [3, -11, 8]),
  ]),
  fluteSinks: piping([ // (with two paws on it, and not three)
    [/^flute_a$/, [8, 0, 0]], [/^neck_a[4-7]$/, [4, 0, -3]],
    ...arm('a2', [22, -6, -7], [-38, -14, -4], [29, 21, 1]), ...arm('a3', [32, -3, -4], [-55, -10, -9], [37, 14, -1]),
  ]),
  leansIn: piping([[/^neck_a[1-3]$/, [0, 0, -7]], ...arm('a2', [2, -2, -10], [-1, 0, 3], [-1, 3, -3]), ...arm('a3', [-1, -1, -16], [-1, -9, 11], [1, 9, -6])]),
};

const second = {
  leansOut: piping([
    [/^neck_b[1-3]$/, [0, 3, -5]], [/^neck_b[4-7]$/, [-3, 0, -3]],
    ...arm('b1', [-9, -5, -6], [5, 0, 1], [-2, 4, -2]), ...arm('b2', [-16, -5, -10], [19, -4, 4], [-10, 11, -6]),
  ]),
  nods: piping([[/^neck_b[4-7]$/, [3, 0, 0]], ...arm('b1', [6, 4, -1], [-3, -10, 3], [3, 6, -2]), ...arm('b2', [13, 10, -8], [-22, -22, 13], [15, 12, -5])]),
  buckles: piping([ // it gives in the middle, and the top of it comes down upon the rest
    [/^neck_b[1-3]$/, [-9, 0, -3]], [/^neck_b[4-7]$/, [11, 0, 0]],
    ...arm('b1', [27, 9, -8], [-19, -22, 5], [10, 19, -4]), ...arm('b2', [22, 10, -13], [-54, -10, 17], [47, 20, -13]),
  ]),
  hauls: piping([ // the flute dragged in to it by both paws, and its neck shut over that
    [/^neck_b[1-3]$/, [5, -4, 0]], [/^neck_b[4-7]$/, [8, 0, 0]],
    ...arm('b1', [16, 9, 0], [-8, -29, -10], [8, 20, 9]), ...arm('b2', [31, 15, -16], [-51, -58, 14], [38, 38, 1]),
  ]),
  leansIn: piping([[/^neck_b[1-3]$/, [0, 0, 7]], ...arm('b2', [-6, 1, 13], [9, 4, -10], [-3, -4, 8])]),
};

/** A breath on its way: a swelling that goes up a neck from the heap to the lip, as a lump goes down a throat. */
const breath = (who: 'a' | 'b', much: number, more: More = {}): MotionStroke => ({ side: 'own', hold: 0.05, late: 0.05, ...more, bones: new RegExp(`^(neck_${who}\\d|lip_${who})$`), turn: [0, 0, 0], size: [much, 0.3 * much, much] });

/** What is done up in a neck comes down through the heap it grows from: the folds and the lobes of that swell after one another, and are quiet. */
const heapShakes = (much: number, more: More = {}): readonly MotionStroke[] => [
  { side: 'own', beats: 2, late: 0.04, ...more, bones: /^(heap[123]|lobe\d+|fold\d)$/, turn: [0, 0, 0], size: [much, -0.8 * much, much] },
  { side: 'own', beats: 3, late: 0.03, ...more, bones: /^(lobe\d+|fold\d)$/, turn: [30 * much, 0, 45 * much] },
];

/** No cry, and no look for who did it: a note goes wrong, and they have to find their way back into the piping. */
const HURT: MotionHurt = {
  guard: 0, give: 0.62, pain: 0.6, draws: 0.1, clip: 0.3, slow: 0.9,
  knock: { far: 0.03, hz: 1.4, damp: 0.5, tilt: 5 },
  dent: { bones: /^(mass|heap[123]|lobe\d+|fold\d)$/, push: 0.1, girth: 0.24, reach: 0.35, speed: 1.8, hz: 1.8, damp: 0.19 },
  own: [
    { at: /^(neck_[ab]|mass)$/, over: 0.5, does: heaved(-11, 0, 0, { along: true, hold: 0.2 }) }, // (the jolt of it goes through the heap to both)
    { at: /^neck_a$/, over: 1.2, does: [ // the first chokes on its note: doubled up, it hacks at what is stuck in it; and the second, left to play alone, leans off from it
      ...first.chokes({ hold: 0.6 }, 0.55),
      ...first.chokes({ hold: 0.6, along: true }, 0.3), // (struck from behind it is thrown down over the flute as it is)
      breath('a', 0.32, { from: 0.02, to: 0.7, hold: 0.5, late: 0.015 }),
      ...heaved(9, 0, 0, { from: 0.3, beats: 2 }),
      ...heapShakes(0.13, { from: 0.1, to: 0.9 }),
      ...second.leansOut({ from: 0.1, hold: 0.4 }, 0.55),
    ] },
    { at: /^neck_b$/, over: 1.25, does: [ // the second is the taller: it gives in the middle, and goes down by half; and the first goes on, and nods it up again by the beat
      ...second.buckles({ hold: 0.55 }),
      ...heaved(0, 0, -8, { hold: 0.4 }),
      ...first.nods({ from: 0.25, beats: 2 }, 1),
    ] },
    { at: /^flute_a$/, over: 1.2, does: [ // knocked round in its lip: the paw at the lip goes with it, and the lower ones are left with nothing, and feel about for it
      ...first.fluteAside({ hold: 0.5, to: 0.8 }),
      { bones: /^arm_a3_[1-4]$/, turn: [-4, 0, 9], side: 'own', from: 0.1, beats: 2, late: 0.03, to: 0.85 },
      { bones: /^arm_a2_[1-4]$/, turn: [-5, -3, 5], side: 'own', from: 0.16, beats: 2, late: 0.03, to: 0.88 },
      { bones: /^paw_a3$/, turn: [-35, 0, 0], side: 'own', from: 0.1, to: 0.8, hold: 0.5 },
      ...heaved(0, -24, -8, { hold: 0.4 }),
      ...heapShakes(0.09, { from: 0.12, to: 0.8 }),
    ] },
    { at: /^flute_b$/, over: 1.25, does: [ // driven up into its lip: its head goes back, both paws fly off it, and it blows it clear
      { bones: /^neck_b[4-7]$/, turn: [-7, 0, 0], side: 'own', to: 0.5, hold: 0.4 },
      { bones: /^arm_b2_[1-4]$/, turn: [6, -4, -10], side: 'own', to: 0.75, hold: 0.5 },
      breath('b', 0.5, { from: 0.2, to: 0.6 }),
      ...second.nods({ from: 0.5, hold: 0.2 }, 2),
      ...heaved(-8, 0, 0, { to: 0.55, hold: 0.4 }),
      ...heaved(10, 0, 0, { from: 0.5, hold: 0.2 }),
    ] },
    { at: /^paw_a$/, over: 1.2, does: [ // the paw is off the flute at once, and shaken; the flute sinks under the two that are left
      { bones: /^arm_a1_[1-4]$/, turn: [-3, -15, -3], side: 'own', hold: 0.6 },
      { bones: /^(arm_a1_4|paw_a1)$/, turn: [14, 0, 24], side: 'own', from: 0.2, to: 0.85, beats: 3 },
      ...first.fluteSinks({ hold: 0.5 }),
      ...heaved(0, 12, 0, { hold: 0.4 }),
    ] },
    { at: /^paw_b$/, over: 1.3, does: [ // that one does not let go: it clutches the harder, and hauls the flute in to it, and its own neck down over that
      ...second.hauls({ hold: 0.6 }, 0.8),
      ...heaved(0, -12, 0, { hold: 0.4 }),
    ] },
    { at: /^mass$/, over: 1.3, does: [ // what they stand on gives under them: both are thrown together over the place, and apart again
      ...first.leansIn({ beats: 1, hold: 0.3 }, 1.25),
      ...second.leansIn({ beats: 1, hold: 0.3 }, 1.25),
      ...heaved(16, 0, 0, { along: true, from: 0.15, hold: 0.4 }),
    ] },
  ],
};

/** Every paw of both of them off its flute at once, and laid on it again. */
const allPaws = (x: number, y: number, more: More = {}): readonly MotionStroke[] => [
  { side: 'own', ...more, bones: /^arm_a\d_[1-4]$/, turn: [x, -y, 0] },
  { side: 'own', ...more, bones: /^arm_b\d_[1-4]$/, turn: [x, y, 0] },
];

/** From half of their life on they are wound about each other, and there is no striking the one: what is done to either goes through both, on the one beat. */
const IN_STEP: readonly MotionWince[] = [
  { over: 0.5, does: heaved(-10, 0, 0, { along: true, hold: 0.2 }) },
  { at: /^neck_a$/, over: 1.3, does: heaved(20, 40, 0, { hold: 0.5 }) }, // the knot of them is wrung open...
  { at: /^neck_b$/, over: 1.3, does: heaved(-12, -40, 0, { hold: 0.5 }) }, // ...or wrung shut
  { at: /^flute_a$/, over: 1.1, does: [ // both flutes are knocked aside together, and both are brought back
    { bones: /^flute_[ab]$/, turn: [0, -32, 0], side: 'own', hold: 0.5 },
    ...allPaws(2, 6, { hold: 0.4 }),
    ...heaved(0, -24, 0, { hold: 0.4 }),
  ] },
  { at: /^flute_b$/, over: 1.1, does: [ // or driven up, both of them
    { bones: /^flute_[ab]$/, turn: [-34, 0, 0], side: 'own', hold: 0.5 },
    ...allPaws(5, 3, { hold: 0.4 }),
    ...heaved(-22, 0, 0, { hold: 0.4 }),
  ] },
  { at: /^paw_a$/, over: 1.2, does: [...allPaws(0, 13, { hold: 0.5 }), ...heaved(0, 0, 8, { beats: 2 })] }, // one paw is cut, and all five are off the flutes
  { at: /^paw_b$/, over: 1.2, does: [...allPaws(7, -5, { hold: 0.5 }), ...heaved(22, 0, 0, { hold: 0.5 })] }, // or all five shut, and the two are bowed down over them
  { at: /^mass$/, over: 1.3, does: [...heaved(20, 0, 0, { along: true, hold: 0.35 }), ...heaved(0, 20, 12, { from: 0.1, beats: 1.5 })] },
];

export const MOTION: Motion = {
  ...MASS,
  rig: { hips: 'mass', trunk: ['heap1', 'heap2', 'heap3'], limbs: /^((neck|arm)_[ab]\d(_\d)?|(paw|flute)_[ab]\d?)$/ },
  surges: /^(mass|heap[123]|lobe\d+|fold\d)$/,
  sole: { of: /^(root|mass|heap[123]|lobe\d+|fold\d)$/, lobes: 10, high: 0.34 }, // (all of the heap is drawn out as it pours itself aside, and not a plank of it under the rest)
  waves: [{ bones: /^heap[12]$/, deg: 1.8, every: 5.4, late: 0.2, axes: [0.8, 1] }],
  swells: [
    { bones: /^(mass|heap[123]|lobe\d+|fold\d)$/, much: 0.06, every: 3.8, late: 0.16 },
    { bones: /^(neck_a\d|lip_a)$/, much: 0.14, every: 3.1, late: 0.12 }, // each has a breath of its own, that comes up its neck to the flute...
    { bones: /^(neck_b\d|lip_b)$/, much: 0.14, every: 4.3, late: 0.12 }, // ...and only by chance do the two come up together
  ],
  lean: { start: -0.7, pace: -5, most: 12 }, // ("the base goes and the two necks are dragged along, still playing")
  soft: [{ bones: /^(heap3|lobe\d+|fold\d)$/, hz: 2, damp: 0.32, share: 0.26, most: 8 }],
  casts: { much: 0.8, step: 0, blows: { pipers_hush: null } }, // (the worst they do is to stop: nothing moves)
  adds: {
    pipers_phrase: [{ from: 0, to: 34, does: heaved(0, -20, 9, { hold: 0.35 }) }], // the side that is going to play is drawn back, heap and all
    pipers_phrase_3: [{ from: 20, to: 53, does: [...heaved(0, 14, -10, { beats: 1 }), ...second.nods({ beats: 1, from: 0.1 }, 1.5)] }], // (the three notes go on in it after they are out)
    pipers_drone: [{ from: 64, to: 93, does: heaved(0, 16, 12, { beats: 1 }) }], // out of breath, it rolls
    pipers_whirl: [{ from: 112, to: 156, does: heaved(0, 0, 24, { beats: 1.5 }) }], // and giddy, when the ground under them has stopped
    pipers_echo: [{ from: 52, to: 91, does: heaved(0, 24, 10, { beats: 1 }) }],
    pipers_chord: [{ from: 2, to: 37, does: heaved(-6, 26, 0, { hold: 0.4 }) }], // wound up, the two of them on the one heap
    pipers_chord_2: [{ from: 30, to: 63, does: heaved(0, -24, 10, { beats: 1 }) }],
    arrive: [
      { from: 20, to: 196, does: [...heaved(0, 16, 12, { beats: 2 }), { bones: /^arm_a3_[1-4]$/, turn: [0, 4, 5], side: 'own', beats: 3, late: 0.02, to: 0.9 }] }, // there is one of them, and it rocks itself to its own piping
      { from: 34, to: 78, does: [breath('a', 0.28)] },
      { from: 92, to: 134, does: [breath('a', 0.28)] },
      { from: 142, to: 186, does: [breath('a', 0.28)] },
      { from: 128, to: 236, does: heapShakes(0.16, { beats: 4 }) }, // there is something in the heap, before there is anything out of it
      { from: 190, to: 262, does: heaved(0, 0, 14, { hold: 0.3 }) }, // it is pushed over by what comes up beside it
      { from: 262, to: 306, does: [breath('b', 0.4)] }, // the first breath that the second has ever drawn
      { from: 296, to: 398, does: [...second.leansOut({ hold: 0.3 }, 0.9), ...first.nods({ beats: 2 }, 1.3)] }, // and it has its own line from the first note on
    ],
    death: [
      { from: 2, to: 30, does: [...heaved(0, 26, 10, { beats: 1.5 }), ...heapShakes(0.1)] }, // what holds them both is wrung under them before it goes
      { from: 40, to: 62, does: [ // it runs out at the foot first, and the flutes come over, out of paws that have let go of them, each to its own side
        { bones: /^(lobe\d+|fold\d)$/, turn: [0, 0, 0], size: [0.16, -0.1, 0.16], side: 'own', hold: 0.3, late: 0.03 },
        { bones: /^flute_a$/, turn: [0, 0, 26], side: 'own', to: 0.9, hold: 0.2 },
        { bones: /^flute_b$/, turn: [0, 0, -34], side: 'own', from: 0.1, hold: 0.2 },
      ] },
      { from: 62, to: 110, does: heapShakes(0.12, { to: 0.9 }) }, // and the heap goes on for a while by itself
    ],
    phase: [
      { from: 2, to: 40, does: second.leansOut({ hold: 0.2 }, 0.6) }, // (once more on its own, and then it has the beat)
      { from: 104, to: 143, does: heaved(14, 0, 0, { hold: 0.15 }) }, // the first note that is one note: all of the heap goes down with it
    ],
    stagger: [{ from: 3, to: 34, does: heaved(0, 22, 14, { beats: 1, hold: 0.2 }) }],
    walk: [{ from: 0, to: 96, round: true, does: heaved(0, 7, 7, { beats: 1 }) }], // (it is hauled along now by this side of its foot, now by that)
    run: [{ from: 0, to: 64, round: true, does: heaved(0, 7, 7, { beats: 1 }) }],
  },
  hurt: HURT,
  later: [{
    from: 1,
    swells: [{ bones: /^(mass|heap[123]|lobe\d+|fold\d|neck_[ab]\d|lip_[ab])$/, much: 0.1, every: 3.1, late: 0.08 }], // (one breath between them now, and the heap draws it with them)
    hurt: { ...HURT, own: IN_STEP },
  }],
  habits: [
    { until: 1, every: [3, 7], over: 3.4, does: [...first.standsUp({ hold: 0.4 }), breath('a', 0.22, { to: 0.5 })] }, // a longer breath than it has had yet, and the first is drawn up by it
    { until: 1, every: [3, 7], over: 3, does: second.leansOut({ hold: 0.4 }, 0.85) }, // the second is carried off by its own line: they never look at one another
    { until: 1, every: [4, 9], over: 3.2, does: [...first.nods({ beats: 3, to: 0.85 }, 1.3), ...second.nods({ beats: 3, from: 0.15 }, 1.3)] }, // "monotonous": the one nods to it, and the other has it from the sound of that, and late
    { until: 1, every: [5, 10], over: 2.6, does: [ // "nameless paws": one has slid off its hole, and has to be put back
      { bones: /^arm_a3_[1-4]$/, turn: [3, -3, 8], side: 'own', hold: 0.5, late: 0.03, to: 0.9 },
      { bones: /^paw_a3$/, turn: [0, 0, 25], side: 'own', beats: 2, from: 0.2, to: 0.85 },
    ] },
    { every: [5, 10], over: 4.5, does: heaved(-4, 8, 18, { side: 'struck', hold: 0.35 }) }, // it sags to one side with both of them, and is a while standing up again
    { from: 1, every: [3, 6], over: 3.2, does: [...heaved(10, 0, 0, { beats: 3 })] }, // and then one breath, one beat
    { from: 1, every: [4, 8], over: 4, does: [...heaved(0, 24, 8, { beats: 1 })] }, // what is wound about itself is wound tighter, and lets go
  ],
};
