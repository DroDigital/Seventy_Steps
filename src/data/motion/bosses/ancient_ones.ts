/**
 * Seated on their pedestals, nodding to a rhythm that is not of this world; in the second half it slows, and stops.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import type { Motion, MotionStroke } from '../motionTypes';

const [SEAT, SPINE, LOW, HIGH] = [/^seat$/, /^spine[1-6]$/, /^spine[1-3]$/, /^spine[4-6]$/];
const [NECK, HOOD, MITRE, CAPES] = [/^spine[56]$/, /^head$/, /^mitre[12]$/, /^cape[FLBR]$/];
const [HALO, KNOT, ROD] = [/^nimbus$/, /^knot$/, /^sceptre$/];
const [FOLD, SLEEVE] = [/^fold1$/, /^fold[23]$/]; // (it is on its right: z less than nought raises it, and more lets it down)
const HEM = /^hem\d+[ab]$/;

/** The fourteen lengths of cloth that hang over the rim of the stone, by how far round it each hangs (degrees from straight ahead to its left). */
const HEMS = Array.from({ length: 14 }, (_, k): [string, number] => [`hem${k}`, (360 / 14) * k]);

/** Each of them swung out from the stone, so many degrees, one a little after another all the way round. */
const LIFTS = (deg: number, { from = 0, to = 1, ...more }: Partial<MotionStroke> = {}, run = 0): MotionStroke[] =>
  HEMS.map(([name, round], k) => {
    const a = (round * Math.PI) / 180;
    return { bones: new RegExp(`^${name}[ab]$`), turn: [-deg * Math.cos(a), 0, deg * Math.sin(a)], side: 'own', ...more, from: from + run * k, to: Math.min(1, to + run * k) };
  });

/** A nod: the hood goes first and furthest, the trunk a little after it, and the mitre comes last. */
const NODS = (deg: number, { from = 0, ...more }: Partial<MotionStroke> = {}): MotionStroke[] => [
  { bones: HOOD, turn: [deg, 0, 0], ...more, from },
  { bones: NECK, turn: [deg * 0.28, 0, 0], ...more, from: from + 0.03 },
  { bones: MITRE, turn: [deg * 0.24, 0, 0], ...more, from: from + 0.07 },
];

/** The light about its head goes out (less than nought), or is greater. */
const LIGHT = (much: number, more: Partial<MotionStroke> = {}): MotionStroke => ({ bones: HALO, turn: [0, 0, 0], size: [much, much, much], ...more });

const HURT: NonNullable<Motion['hurt']> = { // the cloth caves and stirs about something that does not; nobody in there is hurt, or angry
  guard: 0, pain: 0, give: 0.9, back: 0.6, damp: 1.3, looks: 0, clip: 0.25, knock: { far: 0.001, hz: 1, damp: 1 },
  dent: { bones: /^(spine\d|cape[FLBR]|fold\d|knee[LR]|hem\d+[ab])$/, push: 0.066, girth: 0.14, reach: 0.3, speed: 1.1, hz: 1.1, damp: 0.3, over: true },
  own: [
    { at: /^stone$/, over: 1.15, does: [ // what it sits on is jarred: it goes toward the blow and not from it, as one does whose seat is struck from under him, and the jar runs up to the point of the mitre
      { bones: LOW, turn: [6, 0, 0], along: true, to: 0.5, hold: 0.45, late: 0.015 },
      { bones: HIGH, turn: [-5, 0, 0], along: true, from: 0.1, to: 0.85, hold: 0.3, late: 0.03 },
      { bones: MITRE, turn: [9, 0, 5], along: true, beats: 2.5, from: 0.05, to: 0.9 },
      { bones: ROD, turn: [6, 0, 5], side: 'own', beats: 3, to: 0.7 },
      ...LIFTS(20, { to: 0.45, hold: 0.25 }, 0.012),
    ] },
    { at: /^cloth$/, over: 1.1, does: [ // it goes in at the place, and what is above that sinks straight down with it; on the other side something comes up under the cloth
      { bones: SEAT, turn: [0, 7, 0], move: [0, -0.024, 0], to: 0.8, hold: 0.6 },
      ...LIFTS(9, { from: 0.03, to: 0.7, hold: 0.45 }),
      { bones: LOW, turn: [-10, 0, 0], along: true, to: 0.75, hold: 0.62 },
      { bones: HIGH, turn: [10, 0, 0], along: true, to: 0.85, hold: 0.55 },
      { bones: /^spine[23]$/, turn: [0, 0, 0], size: [-0.16, 0, -0.16], to: 0.7, hold: 0.62 },
      { bones: /^knee[LR]$/, turn: [0, 0, 0], size: [0.5, 0.4, 0.5], side: 'far', from: 0.08, hold: 0.4 },
      { bones: ROD, turn: [17, 0, 0], along: true, side: 'own', to: 0.78, hold: 0.58 }, // (the sceptre stays upright: borne back, it would be about to fall)
    ] },
    { at: /^hood$/, over: 1.25, does: [ // there is no head in it: it shuts over the blade like a sack, and the mitre comes down ahead; then it is filled again
      { bones: NECK, turn: [-14, 0, 0], along: true, to: 0.84, hold: 0.66 },
      { bones: HOOD, turn: [60, 0, 0], along: true, to: 0.8, hold: 0.66 },
      { bones: HOOD, turn: [0, 0, 0], size: [-0.14, -0.16, -0.14], to: 0.6, hold: 0.66 },
      { bones: CAPES, turn: [0, 12, 0], beats: 1.5, from: 0.05 },
    ] },
    { at: /^mitre$/, over: 1.4, does: [ // it is tall and heavy: it goes over, and has the hood with it, and back past where it stood, as the staff of a metronome does
      { bones: MITRE, turn: [-15, 0, 0], along: true, to: 0.48, hold: 0.5 },
      { bones: HOOD, turn: [-24, 0, 0], along: true, from: 0.01, to: 0.52, hold: 0.48 },
      { bones: HOOD, turn: [17, 0, 0], along: true, from: 0.42, to: 0.9, hold: 0.2 },
      { bones: MITRE, turn: [8, 0, 0], along: true, from: 0.48, hold: 0.2 },
      { bones: HIGH, turn: [3, 0, 0], along: true, to: 0.5, hold: 0.4 },
    ] },
    { at: /^fold$/, over: 1.3, does: [ // what it holds is long, and of stone: the fold is beaten down under it, all of the Shape goes over to that side, and it is heaved up again
      { bones: FOLD, turn: [0, 0, 20], side: 'own', hold: 0.62, to: 0.85 },
      { bones: ROD, turn: [0, 0, -9], side: 'own', from: 0.05, hold: 0.5, to: 0.9 }, // (the knot holds on to it, and it does not lie down)
      { bones: SLEEVE, turn: [0, 0, 7], side: 'own', hold: 0.45, from: 0.04, to: 0.9 },
      { bones: SPINE, turn: [0, 0, 3.6], side: 'own', from: 0.06, hold: 0.5, late: 0.02, to: 0.88 },
      { bones: HOOD, turn: [0, 0, -14], side: 'own', from: 0.12, hold: 0.45 },
    ] },
    { at: /^sceptre$/, over: 1.25, does: [ // it is struck aside in the knot, and rings; the Shape is wrung round after it a little, and brings it upright
      { bones: ROD, turn: [-20, 0, 0], along: true, to: 0.62, hold: 0.35 },
      { bones: KNOT, turn: [-9, 0, -7], side: 'own', from: 0.03, to: 0.7, hold: 0.4 },
      { bones: ROD, turn: [3, 0, 4], side: 'own', beats: 6, from: 0.04, to: 0.8 },
      { bones: SPINE, turn: [0, -4, 0], side: 'own', from: 0.08, hold: 0.4, late: 0.02, to: 0.88 },
    ] },
    { at: /^hem$/, over: 1.2, does: [ // it is flung off the stone, and a wave of it goes all the way round and comes to rest
      { bones: HEM, turn: [18, 0, 0], along: true, beats: 1.5, hold: 0.3, to: 0.8 },
      ...LIFTS(22, { to: 0.42, hold: 0.4 }, 0.03),
      { bones: SPINE, turn: [1.6, 0, 0], along: true, from: 0.1, hold: 0.3, late: 0.03, to: 0.85 },
    ] },
    { at: /^nimbus$/, over: 1.5, does: [ // steel goes through a light: it is out; the Shape is bowed under where it was, and it comes again
      LIGHT(-0.92, { to: 0.7, hold: 0.84 }),
      LIGHT(0.35, { from: 0.68, hold: 0.2 }),
      ...NODS(26, { from: 0.04, hold: 0.52, to: 0.92 }),
    ] },
  ],
};

/** Asleep: nothing rights itself but by its weight. */
const SLEPT: NonNullable<Motion['hurt']> = {
  ...HURT, give: 1.2, clip: 0.3,
  own: [
    { at: /^stone$/, over: 1.3, does: [
      { bones: HOOD, turn: [7, 0, 0], along: true, beats: 2, from: 0.08, hold: 0.1 },
      { bones: ROD, turn: [6, 0, 5], side: 'own', beats: 4, to: 0.7 },
      ...LIFTS(13, { to: 0.5, hold: 0.1 }, 0.012),
    ] },
    { at: /^cloth$/, over: 1.2, does: [ // it is driven in, and for a while sits lower than it did
      { bones: SEAT, turn: [0, -6, 0], move: [0, -0.014, 0], hold: 0.6 },
      { bones: HOOD, turn: [-20, 0, 0], hold: 0.6 }, // (the lap comes up under the mitre, and bears it)
      { bones: LOW, turn: [-9, 0, 0], along: true, to: 0.6, hold: 0.55 },
      { bones: HIGH, turn: [3, 0, 0], from: 0.1, hold: 0.45 },
      { bones: ROD, turn: [18, 0, 0], along: true, side: 'own', to: 0.65, hold: 0.55 },
      { bones: /^knee[LR]$/, turn: [0, 0, 0], size: [0.5, 0.4, 0.5], side: 'far', from: 0.08, hold: 0.4 },
    ] },
    { at: /^(hood|nimbus)$/, over: 1.5, does: [ // it hangs, and swings as what hangs does
      { bones: NECK, turn: [-9, 0, 0], along: true, to: 0.5, hold: 0.5 },
      { bones: HOOD, turn: [-22, 0, 0], along: true, beats: 1.5, hold: 0.4 },
      { bones: CAPES, turn: [0, 0, 9], beats: 1.5, from: 0.05 },
    ] },
    { at: /^mitre$/, over: 1.25, does: [
      { bones: HOOD, turn: [0, -30, -20], beats: 1.5, hold: 0.4 },
      { bones: MITRE, turn: [-11, 0, 0], along: true, beats: 2, hold: 0.4, late: 0.03 },
    ] },
    { at: /^fold$/, over: 1.4, does: [
      { bones: FOLD, turn: [0, 0, 18], side: 'own', hold: 0.6 },
      { bones: ROD, turn: [0, 0, -9], side: 'own', from: 0.05, hold: 0.5 },
      { bones: SPINE, turn: [0, 0, 2.4], side: 'own', from: 0.08, hold: 0.45, late: 0.02, to: 0.88 },
    ] },
    HURT.own!.find(({ at }) => at!.test('sceptre'))!,
    HURT.own!.find(({ at }) => at!.test('hem'))!,
  ],
};

export const MOTION: Motion = {
  rig: { hips: 'seat', trunk: ['spine1', 'spine2', 'spine3', 'spine4'], neck: ['spine5', 'spine6'], head: 'head' },
  steps: null,
  place: { // it turns upon its stone, and the stone does not turn: the cloth over it is dragged round after the Shape, and rides over its six corners
    lies: /^stone$/, lain: ['stone'],
    trails: { bones: /^hem\d+[ab]$/, over: 'stone', most: 13, after: 0.26, within: [0.3, 0.66], clear: 0.03 },
  },
  waves: [{ bones: /^spine[1-6]$/, deg: 0.55, every: 6.4, late: 0.1 }],
  soft: [
    { bones: /^head$/, hz: 1.5, damp: 0.42, share: 0.3, most: 7 },
    { bones: /^(cape[FLBR]|mitre[12])$/, hz: 2.6, damp: 0.4, share: 0.3, most: 6 },
  ],
  casts: { much: 1, step: 0, blows: {
    ancients_regard: [ // "they sat more erect", and then it is bent over you, long and slowly, the hood a little to one side
      { at: 0.55, lean: -7, nod: -6 },
      { at: 1, lean: 4, nod: 2, cock: 3 },
      { at: 2, lean: 24, nod: 10, cock: 16 },
      { at: 2.4, lean: 5, nod: 4, cock: 3 },
    ],
    ancients_chant: [ // "chanted and nodded": over to one side, over to the other, and the third time down
      { at: 0.35, tilt: 13, cock: 9 },
      { at: 0.75, tilt: -15, cock: -10, nod: -8 },
      { at: 1, lean: -8, tilt: -4, nod: -14 },
      { at: 2, lean: 18, tilt: 0, nod: 26, cock: 0 },
      { at: 2.35, lean: 8, tilt: 11, nod: 12, cock: 8 },
      { at: 2.7, lean: 2, tilt: -7, nod: 3, cock: -5 },
    ],
    ancients_arc: [ // all of it goes round after the light, a little behind it
      { at: 0.6, lean: -5, turn: 22, tilt: 9 },
      { at: 1, lean: 4, turn: 30, tilt: 12 },
      { at: 2, lean: 8, turn: -30, tilt: -13 },
      { at: 2.4, lean: 5, turn: -13, tilt: -5, nod: 8 },
    ],
  } },
  adds: {
    idle: [{ from: 0, to: 472, round: true, does: [ // four sways to a round, as all of them keep it, and three of another measure laid across those: it goes round in no figure one could follow
      { bones: SPINE, turn: [1.1, 0, 0], beats: 3, side: 'own', late: 0.01 },
      { bones: HOOD, turn: [0, 7, 0], beats: 3, side: 'own', from: 0.1, to: 1.1 },
      { bones: ROD, turn: [3, 0, 5], beats: 4, side: 'own', from: 0.06, to: 1.06 }, // the sceptre goes the other way
      { bones: FOLD, turn: [0, 0, 3], beats: 4, side: 'own', from: 0.04, to: 1.04 },
      { bones: HEM, turn: [0, 0, 2.6], beats: 4, side: 'own', from: 0.12, to: 1.12, late: 0.02 },
    ] }],
    'idle@1': [], // (asleep, its clip is all it does)
    arrive: [
      { from: 30, to: 176, does: [ // a heap of cloth on a stone; something in it turns over, and turns over again
        { bones: /^spine[1-3]$/, turn: [0, 0, 0], size: [0.2, 0.3, 0.2], beats: 1.5, side: 'own' },
        { bones: /^kneeL$/, turn: [0, 0, 0], size: [0.7, 0.6, 0.7], side: 'own', to: 0.5 },
        { bones: /^kneeR$/, turn: [0, 0, 0], size: [0.7, 0.6, 0.7], side: 'own', from: 0.42 },
        { bones: SPINE, turn: [0, 2.4, 2.4], beats: 1.5, side: 'own', late: 0.03 },
        ...LIFTS(10, { to: 0.5, hold: 0.1 }, 0.035),
      ] },
      { from: 300, to: 372, does: NODS(8, { hold: 0.35 }) }, // and it greets you "with a gesture of those oddly carven sceptres"
    ],
    phase: [
      { from: 62, to: 104, does: [{ bones: HOOD, turn: [-24, 0, 5], side: 'own', hold: 0.25 }, { bones: NECK, turn: [-5, 0, 0], side: 'own', hold: 0.2, from: 0.06 }] }, // it nods, catches itself, and nods again
      { from: 96, to: 144, does: LIFTS(9, { to: 0.7, hold: 0.1 }, 0.015) },
    ],
    death: [{ from: 30, to: 120, does: LIFTS(20, { to: 0.6, hold: 0.15 }, 0.012) }], // it falls in, and the air that was in it goes out under the hem
    ancients_pillar: [{ from: 58, to: 91, does: LIFTS(12, { to: 0.7, hold: 0.15 }, 0.012) }], // the light goes out of the sceptre, and its cloth is blown back from that
    ancients_pedestals: [{ from: 47, to: 92, does: [ // the sceptre's foot comes down, and the jar of it goes through the stone and up to the point of the mitre
      ...LIFTS(22, { to: 0.6, hold: 0.15 }, 0.015),
      { bones: SPINE, turn: [2.2, 0, 0], beats: 1.5, side: 'own', late: 0.02, to: 0.85 },
      { bones: HOOD, turn: [12, 0, 4], beats: 1.5, side: 'own', from: 0.08 },
    ] }],
    stagger: [{ from: 0, to: 34, does: [ // the rite is broken off for as long as a breath: the light is out, and the sceptre goes over the other way
      LIGHT(-0.9, { hold: 0.6 }),
      { bones: FOLD, turn: [0, 0, 12], side: 'own', hold: 0.35 },
      { bones: ROD, turn: [0, 0, 14], side: 'own', hold: 0.35, from: 0.05 },
      { bones: HOOD, turn: [0, 0, -16], side: 'own', hold: 0.35, from: 0.04 },
      ...LIFTS(20, { to: 0.85, hold: 0.25 }, 0.01),
    ] }],
    ancients_sceptre: [
      { from: 3, to: 30, does: [{ bones: SPINE, turn: [-1.5, 0, -2], side: 'own', hold: 0.3, late: 0.02, to: 0.9 }] }, // it is heavy: the Shape goes over the other way as it comes up
      { from: 44, to: 75, does: [{ bones: SPINE, turn: [0.6, 0, 2.6], side: 'own', hold: 0.3, late: 0.02, to: 0.9 }, { bones: HOOD, turn: [6, 0, -12], side: 'own', hold: 0.3, from: 0.06 }] }, // and is drawn after it until it is up again
    ],
  },
  hurt: HURT,
  later: [{ from: 1, still: { share: 0, why: 'the swaying slows and stops: they have gone further in' }, hurt: SLEPT, casts: { much: 1, step: 0, blows: { // what it dreams strikes now: the sceptre does it, and the sleeper goes with that as a sleeper is moved
    'ancients_regard@1': [{ at: 0.7, lean: -3, nod: 3 }, { at: 1, lean: 2, cock: 4 }, { at: 2, lean: 9, nod: -14, cock: 15 }, { at: 2.5, lean: 2, nod: 5, cock: 3 }], // (it is turned to you, and never lifted)
    'ancients_chant@1': [{ at: 0.5, tilt: 5 }, { at: 1, tilt: -5, nod: -3 }, { at: 2, lean: 3, tilt: 4, nod: 7 }, { at: 2.5, tilt: -3 }],
    ancients_pillar: [{ at: 0.5, lean: -4, tilt: -4 }, { at: 1, lean: 9, tilt: 7, nod: 4 }, { at: 2, lean: -6, tilt: 2, nod: -10 }, { at: 2.4, lean: 5, tilt: 3, nod: 5 }, { at: 2.7, lean: -2, nod: -3 }],
    ancients_pedestals: [{ at: 0.8, lean: -6, nod: -5, tilt: -3 }, { at: 1, lean: 2, up: -0.008, nod: 2 }, { at: 2, lean: 7, up: -0.012, nod: 8 }, { at: 2.4, lean: 2, nod: 0 }],
  } } }],
  habits: [
    { every: [5, 9], over: 3.2, until: 1, does: [ // "as They sat more erect, Their outlines became more like those of men": it is drawn up out of its cloth, and has shoulders
      { bones: SPINE, turn: [-3, 0, 0], hold: 0.5, late: 0.02, to: 0.9 },
      { bones: HOOD, turn: [13, 0, 0], hold: 0.5, from: 0.06 },
      { bones: SEAT, turn: [0, 0, 0], move: [0, 0.035, 0], hold: 0.5, to: 0.9 },
      { bones: /^spine4$/, turn: [0, 0, 0], size: [0.24, 0.1, 0.08], hold: 0.5, from: 0.04 },
      { bones: /^spine[35]$/, turn: [0, 0, 0], size: [0.12, 0, 0.04], hold: 0.5, from: 0.04 },
      { bones: ROD, turn: [13, 0, 0], side: 'own', hold: 0.5, late: 0.02, to: 0.9 }, // (and the sceptre stays upright)
    ] },
    { every: [5, 9], over: 2.8, until: 1, does: [ // the sceptre is inclined to you, and it with it
      { bones: ROD, turn: [17, 0, -5], side: 'own', hold: 0.4, from: 0.05 },
      { bones: SLEEVE, turn: [5, 0, 0], side: 'own', hold: 0.4, to: 0.95 },
      ...NODS(20, { from: 0.12, hold: 0.3 }),
    ] },
    { every: [4, 8], over: 3, until: 1, does: [ // what it sits with is moved under the cloth, where no knee would be
      { bones: /^knee[LR]$/, turn: [0, 0, 0], size: [0.7, 0.6, 0.7], to: 0.6, hold: 0.35 },
      { bones: /^knee[LR]$/, turn: [0, 0, 0], size: [0.7, 0.6, 0.7], side: 'far', from: 0.4, hold: 0.35 },
      { bones: SEAT, turn: [0, 0, 0], move: [0.028, 0, 0], beats: 1 },
      { bones: LOW, turn: [0, 0, -4], beats: 1, late: 0.03 },
      { bones: HIGH, turn: [0, 0, 5], beats: 1, late: 0.03, from: 0.05 },
    ] },
    { every: [4, 7], over: 3, until: 1, does: [LIGHT(0.4, { hold: 0.3 }), ...LIFTS(9, { to: 0.45, hold: 0.1 }, 0.042)] }, // the light about its head grows, and a wave goes round the hem
  ],
};
