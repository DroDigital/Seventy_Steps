/**
 * "A tottering, almost helpless greybeard, who could not walk without the aid of his knotted cane, and whose thin, weak hands shook pitifully":
 * that is what the robbers saw, and they were found in the morning. Bent, he is what they saw: he sags from foot to foot upon the cane, his left
 * hand shakes, he coughs, he talks to bottles and puts a hand to his ear for what they say. But now and then both hands lie still on the cane, and
 * his head comes up and a little aside: "leaning quietly on his knotted cane and smiling hideously". Then the stoop is let go, and he is "the tall,
 * lean" captain of East India clippers: his hand behind his back as on his own quarterdeck, and no blow makes more of him than a sea does.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { COLLAR, HEAD, legs, man, TRUNK } from '../motionRigs';
import type { Motion, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const JAW = /^jaw$/;
const [ARML, FOREL, HANDL] = [/^armL$/, /^foreL$/, /^handL$/];

type Turn = readonly [number, number, number];
type Reach = readonly [arm: Turn, fore: Turn, hand: Turn];

/** Where his left hand goes (the right one has the cane). Bent: */
const ON_THE_CANE: Reach = [[-38, -53, -62], [-24, 5, 26], [-7, -6, 8]]; // over the other, with the trunk brought round to it
const TO_HIS_EAR: Reach = [[-70, -20, 17], [-79, -36, 17], [7, 12, 5]];
const A_BOTTLE: Reach = [[-50, -12, -3], [2, 19, -36], [-32, -17, -13]]; // held low before him, for he calls up a man with one at his mouth, and this is not that
const TO_HIS_BREAST: Reach = [[-34, -26, -19], [0, -26, -44], [-13, -28, -13]];
const TO_HIS_BACK: Reach = [[35, 15, -9], [24, 64, -56], [-3, 33, 0]]; // where it hurts an old man to stand up
const TO_HIS_COAT: Reach = [[-27, -9, -13], [27, 9, 1], [-8, 0, -14]];
const TO_HIS_KNEE: Reach = [[-19, -32, -27], [-9, -9, 20], [17, -18, -6]];
/** Tall: */
const BEHIND_HIM: Reach = [[21, -9, -18], [-33, -43, -28], [1, -23, -34]]; // as on a quarterdeck
/** and from there: */
const OVER_HIS_EYES: Reach = [[-73, -41, 85], [14, -25, -12], [10, -11, 42]];
const BEFORE_HIS_EYES: Reach = [[-64, -7, 8], [14, 34, 0], [-28, -19, -8]];
const ACROSS_HIS_BEARD: Reach = [[-40, -40, 48], [-31, -24, 14], [3, 12, 32]];
const TO_HIS_THIGH: Reach = [[-40, -33, 1], [24, 36, 66], [11, 2, 7]];
const OUT: Reach = [[-9, 1, 33], [2, 23, 70], [4, 12, 4]];

/** His left hand goes there, the shoulder first and the hand last, and comes away again. */
const hand = ([arm, fore, palm]: Reach, from = 0, to = 1, hold = 0.5): MotionStroke[] => {
  const late = (to - from) * 0.04;
  return [
    { bones: ARML, turn: arm, side: 'own', from, to: to - 2 * late, hold },
    { bones: FOREL, turn: fore, side: 'own', from: from + late, to: to - late, hold },
    { bones: HANDL, turn: palm, side: 'own', from: from + 2 * late, to, hold },
  ];
};

/** And stays there as long as a loop goes round. */
const keeps = ([arm, fore, palm]: Reach): MotionStroke[] => [
  { bones: ARML, turn: arm, side: 'own' },
  { bones: FOREL, turn: fore, side: 'own' },
  { bones: HANDL, turn: palm, side: 'own' },
];

/** One thing of several done one after the other, in its own share of the time. */
const part = (from: number, to: number, does: readonly MotionStroke[]): MotionStroke[] =>
  does.map((stroke) => ({ ...stroke, from: from + (to - from) * (stroke.from ?? 0), to: from + (to - from) * (stroke.to ?? 1) }));

/** What a walk swings that arm by is taken off it again: he has no strength to spare for it, or no need. */
const stilled = (arm: number, fore: number): MotionStroke[] => [
  { bones: ARML, turn: [arm, 0, 0], side: 'own', beats: 1, from: 0.25, to: 1.25 },
  { bones: FOREL, turn: [fore, 0, 0], side: 'own', beats: 1, from: 0.25, to: 1.25 },
];

/** "Shook pitifully": two tremors of nearly one pace, that swell together and die away again; `much` of it. */
const shakes = (one: number, other: number, much = 1): MotionStroke[] => [one, other].flatMap((beats): MotionStroke[] => [
  { bones: HANDL, turn: [3.5 * much, 0, 5 * much], side: 'own', beats },
  { bones: FOREL, turn: [1.6 * much, 0, 1.2 * much], side: 'own', beats },
]);

/** Whatever it was, it is over, and from under his brows he looks at who did it. */
const AND_LOOKS_UP: MotionStroke = { bones: HEAD, turn: [-5, 0, 6], side: 'own', from: 0.66, to: 1, hold: 0.4 };

export const MOTION: Motion = {
  ...MAN,
  rig: { ...man([0.55, 0]), legs: [...legs('foot*', 'thigh*', 'foot*'), { foot: 'caneTip', from: 'armR', to: 'cane', knee: 'foreR', side: 0 }] },
  steps: { turn: { hips: 0.5, chest: 0.16, feet: 0.6 }, stride: [0.72, 1.28], lift: 0.05, quick: 0.95 },
  carriage: { hips: 5, chest: 5, list: 5, sway: 0.016, bob: 0.01, arms: 2, elbow: 2 },
  breath: { every: 3.4, chest: 2.8, shoulders: 4, winded: 1.1 },
  shift: { every: [3.2, 7], over: 1.5, far: 0.025, list: 3.8, turn: 3.2 },
  slips: 0.2, // (he hobbles out of its way bent over his cane, his feet under him: an old man does not leap)
  aside: [
    { bones: TRUNK, turn: [13, 0, 0], side: 'own', from: 0, to: 0.92, hold: 0.4 },
    { bones: HEAD, turn: [-17, 0, 0], side: 'own', from: 0.04, to: 1, hold: 0.4 }, // (and has his eye on you the while)
  ],
  gaze: { chest: 0.14, yaw: 54, up: 40, down: 28, hz: 0.9 },
  casts: {
    much: 1.5, step: 0.5, // (an old man does little, and that with the whole of his back: less of it, and he was a man who stood there)
    poses: {
      stamp: [ // he rears up off it, and comes down on it with all there is of him; and hangs over it to hear them go
        { at: 0.55, ahead: -0.014, up: 0.008, lean: -9, turn: -10, tilt: -4, nod: -7, raise: 8, off: 8, reach: -6 },
        { at: 0.85, ahead: -0.014, up: 0.01, lean: -11, turn: -12, tilt: -4, nod: -9, raise: 10, off: 12, reach: -8 },
        { at: 1, ahead: 0.018, up: -0.04, lean: 12, turn: 8, tilt: 6, nod: 6, raise: -4, off: 6, reach: 4 },
        { at: 2, ahead: 0.016, up: -0.034, lean: 10, turn: 6, tilt: 6, nod: 5, cock: 4, off: 4, reach: 4 },
        { at: 2.5, up: -0.012, lean: 3, cock: 8, off: 0, reach: 0 },
      ],
      call: [ // not cried out: a name, said to a bottle, his mouth close to it
        { at: 0.45, ahead: 0.008, up: -0.03, lean: 8, turn: 5, nod: 8, cock: 5, raise: 3 },
        { at: 1, ahead: 0.004, up: -0.014, lean: 3, turn: 4, nod: 3, cock: 9, raise: 6, shake: 0.5 },
        { at: 2, ahead: 0.004, up: -0.014, lean: 4, turn: 6, nod: 5, cock: 11, raise: 7, shake: 0.9 },
        { at: 2.4, ahead: -0.01, up: 0.004, lean: -5, turn: 0, nod: -7, cock: -5, raise: 5 },
      ],
      pass: [ // smaller and smaller over the tapping cane, and gone; and there again, and in no hurry
        { at: 0.7, ahead: 0.008, up: -0.035, lean: 9, turn: -10, nod: 5, cock: 4, raise: 8 },
        { at: 1, ahead: 0.02, up: -0.02, lean: 6, turn: 10, nod: 0, raise: 9 },
        { at: 2, up: -0.026, lean: 9, turn: 6, tilt: 3, nod: 2, cock: 8, raise: 7 },
        { at: 2.5, up: -0.008, lean: 1, nod: -4, cock: 10, raise: 2 },
      ],
      throw: [ // he shows them to you with a sweep of the hand, as a man shows his garden
        { at: 0.5, ahead: -0.014, up: 0.004, lean: -5, turn: -18, tilt: -5, nod: -3, cock: -5, raise: 4 },
        { at: 0.84, ahead: -0.006, up: -0.008, lean: 0, turn: -8 },
        { at: 1, ahead: 0.014, up: -0.014, lean: 5, turn: 12, tilt: 2, nod: 0, cock: 3 },
        { at: 2, ahead: 0.022, up: -0.022, lean: 8, turn: 20, tilt: 5, nod: 3, cock: 8, raise: -2 },
        { at: 2.4, ahead: 0.004, up: -0.006, lean: 1, turn: 6, cock: 5 },
      ],
    },
    blows: {
      oldman_shipmates: [ // all hands: the cane up, and down on the boards; and then he only stands, and listens to them come
        { at: 0.6, ahead: -0.01, up: 0.012, lean: -9, turn: -8, nod: -8, raise: 9 },
        { at: 0.86, ahead: -0.01, up: 0.014, lean: -11, turn: -9, nod: -10, raise: 11 },
        { at: 1, ahead: 0.014, up: -0.036, lean: 11, turn: 7, tilt: 4, nod: 5, raise: -4 },
        { at: 1.6, up: -0.014, lean: 2, turn: 0, nod: -3, cock: 6, raise: 3 },
        { at: 2.4, up: 0, lean: -4, nod: -7, cock: 9, raise: 3 },
      ],
    },
  },
  adds: {
    idle: [{ from: 0, to: 480, round: true, does: shakes(54, 57) }],
    turn: [{ from: 0, to: 50, round: true, does: shakes(5, 6, 0.7) }],
    walk: [{ from: 0, to: 60, round: true, does: [ // at each other step he falls upon the cane, and it has to hold him
      { bones: HIPS, turn: [0, 0, 0], move: [-0.006, -0.005, 0], side: 'own', beats: 1, from: -0.05, to: 0.95 },
      { bones: TRUNK, turn: [1.5, 0, 2.6], side: 'own', beats: 1, from: -0.02, to: 0.98 },
      { bones: HEAD, turn: [2.5, 0, -2.4], side: 'own', beats: 1, from: 0.06, to: 1.06 },
      ...stilled(5, 3),
      ...shakes(5, 6, 0.5),
    ] }],
    run: [{ from: 0, to: 42, round: true, does: [
      { bones: TRUNK, turn: [1.5, 0, 3], side: 'own', beats: 1, from: -0.02, to: 0.98 },
      { bones: HEAD, turn: [3, 0, -3], side: 'own', beats: 1, from: 0.06, to: 1.06 },
      ...stilled(9, 6),
      ...shakes(3, 4, 0.5),
    ] }],
    'idle@1': [{ from: 0, to: 480, round: true, does: keeps(BEHIND_HIM) }],
    'turn@1': [{ from: 0, to: 50, round: true, does: keeps(BEHIND_HIM) }],
    'walk@1': [{ from: 0, to: 60, round: true, does: [
      ...keeps(BEHIND_HIM),
      ...stilled(12, 7),
      { bones: TRUNK, turn: [0, 0, 1.8], side: 'own', beats: 1, from: 0.2, to: 1.2 }, // a deck under him, still
      { bones: HEAD, turn: [0, 0, -1.8], side: 'own', beats: 1, from: 0.24, to: 1.24 },
    ] }],
    'run@1': [{ from: 0, to: 42, round: true, does: [...keeps(BEHIND_HIM), ...stilled(16, 9)] }],
    speak: [{ from: 0, to: 48, round: true, does: [ // his head goes from side to side with it, and his shoulders with his wheezing
      { bones: HEAD, turn: [0, 5, 6], side: 'own', beats: 1 },
      { bones: HEAD, turn: [4, 0, 0], side: 'own', beats: 2, from: 0.1, to: 1.1 },
      { bones: TRUNK, turn: [1.6, 2, 0], side: 'own', beats: 1, from: 0.14, to: 1.14 },
      { bones: COLLAR, turn: [0, 0, 3], side: 'pair', beats: 3 },
      { bones: ARML, turn: [-8, 0, 3], side: 'own', beats: 1, from: 0.02, to: 1.02 }, // and his free hand counts it out before him
      { bones: FOREL, turn: [-20, -8, 0], side: 'own', beats: 1, from: 0.08, to: 1.08 },
      { bones: HANDL, turn: [-6, 0, 12], side: 'own', beats: 2, from: 0.16, to: 1.16 },
    ] }],
    arrive: [
      { // "at a table with bottles": one of them is taken up before his eyes and called by its name, and given a shake...
        from: 10, to: 58,
        does: [
          ...hand([[-42, -18, -5], [5, 4, -18], [-6, -14, -1]], 0, 1, 0.5),
          { bones: HANDL, turn: [0, 0, 12], side: 'own', beats: 5, from: 0.3, to: 0.84 },
          { bones: TRUNK, turn: [3, 4, 0], side: 'own', hold: 0.45 },
          { bones: HEAD, turn: [0, 0, 6], side: 'own', beats: 2, from: 0.15, to: 0.9 },
          { bones: JAW, turn: [6, 0, 0], side: 'own', beats: 4, from: 0.2, to: 0.85 },
        ],
      },
      { // ...and he lays his ear to it for the answer
        from: 46, to: 88,
        does: [
          ...hand([[-61, -19, 25], [-45, -16, 4], [10, 14, -4]], 0, 1, 0.5),
          { bones: HEAD, turn: [0, 4, -11], side: 'own', from: 0.08, hold: 0.55 },
          { bones: TRUNK, turn: [1, 3, -4], side: 'own', from: 0.04, hold: 0.5 },
        ],
      },
      { // "leaning quietly on his knotted cane and smiling hideously"
        from: 88, to: 150,
        does: [
          ...hand(ON_THE_CANE, 0, 1, 0.55),
          { bones: TRUNK, turn: [4, -4, 0], side: 'own', hold: 0.55 },
          { bones: HEAD, turn: [-4, 3, 7], side: 'own', from: 0.16, hold: 0.55 },
          { bones: COLLAR, turn: [0, 0, 5], side: 'pair', beats: 5, from: 0.3, to: 0.84 },
          { bones: HEAD, turn: [2, 0, 0], side: 'own', beats: 5, from: 0.32, to: 0.86 },
          { bones: JAW, turn: [7, 0, 0], side: 'own', from: 0.2, to: 0.95, hold: 0.6 },
        ],
      },
    ],
    phase: [
      { // it has to be got off the one foot and the other before it will go
        from: 4, to: 40,
        does: [
          { bones: TRUNK, turn: [3, 0, 4], side: 'own', beats: 1.5, to: 0.95 },
          { bones: HEAD, turn: [5, 0, -6], side: 'own', beats: 1.5, from: 0.06 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.016, 0], side: 'own', hold: 0.5 },
        ],
      },
      { // the breast filled, and the shoulders laid back one after the other
        from: 62, to: 112,
        does: [
          { bones: TRUNK, turn: [-4, 0, 0], side: 'own', hold: 0.4 },
          { bones: COLLAR, turn: [0, 11, 6], side: 'own', from: 0, to: 0.7, hold: 0.35 },
          { bones: COLLAR, turn: [0, -11, -6], side: 'own', from: 0.14, to: 0.95, hold: 0.35 },
          { bones: HEAD, turn: [-3, 0, 0], side: 'own', from: 0.06, hold: 0.4 },
          { bones: HEAD, turn: [0, 7, 0], side: 'own', beats: 1, from: 0.2, to: 0.98 },
        ],
      },
    ],
    stagger: [{ // he goes back over his heels with one hand clawing for the wall, and it is the cane that has him up again
      from: 1, to: 34,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0.01, -0.022, -0.034], side: 'own', to: 0.95, hold: 0.25 },
        { bones: TRUNK, turn: [-6, 6, -4], side: 'own', to: 0.8, hold: 0.25 },
        { bones: HEAD, turn: [-6, 0, 6], side: 'own', from: 0.05, to: 0.8, hold: 0.25 },
        { bones: ARML, turn: [4, 0, 38], side: 'own', from: 0.03, to: 0.9, hold: 0.3 },
        { bones: FOREL, turn: [-16, 0, 22], side: 'own', from: 0.1, to: 0.96, hold: 0.3 },
        { bones: HANDL, turn: [14, 0, 0], side: 'own', from: 0.14, hold: 0.3 },
      ],
    }],
    death: [ // he does not die: the tale leaves him living
      {
        from: 34, to: 74,
        does: [
          { bones: TRUNK, turn: [3.5, 0, 0], side: 'own', hold: 0.3 },
          { bones: TRUNK, turn: [0, 0, 1.6], side: 'own', beats: 4, from: 0.1, to: 0.9 },
          { bones: HEAD, turn: [4, 0, 0], side: 'own', from: 0.05, to: 0.9, hold: 0.3 },
        ],
      },
      { // and before the fog has him the head comes up once more, aside, with that smile
        from: 56, to: 500,
        does: [
          { bones: HEAD, turn: [-9, 3, 8], side: 'own', hold: 0.9 },
          { bones: TRUNK, turn: [1.5, -2, 2], side: 'own', hold: 0.88 },
          { bones: JAW, turn: [8, 0, 0], side: 'own', hold: 0.88 },
        ],
      },
    ],
    summon: [
      { // he is bowed over it with his back round, and goes up with it at the name
        from: 2, to: 46,
        does: [
          { bones: TRUNK, turn: [9, 5, 0], side: 'own', to: 0.72, hold: 0.4 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.03, 0], side: 'own', to: 0.72, hold: 0.4 },
          { bones: HEAD, turn: [7, 0, 0], side: 'own', to: 0.7, hold: 0.4 },
        ],
      },
      { // the lead in it swings as he says the name
        from: 12, to: 34,
        does: [{ bones: HANDL, turn: [0, 0, 12], side: 'own', beats: 3 }, { bones: HEAD, turn: [0, 3, 4], side: 'own', beats: 1.5, from: 0.05 }],
      },
      { // he lays his ear to it, and it is the answer that makes him laugh
        from: 46, to: 84,
        does: [
          ...hand([[-23, 14, 6], [-44, -13, 20], [11, 14, 2]], 0, 0.84, 0.5),
          { bones: HEAD, turn: [2, 4, -9], side: 'own', to: 0.72, hold: 0.5 },
          { bones: COLLAR, turn: [0, 0, 7], side: 'pair', beats: 4, from: 0.4, to: 0.98 },
          { bones: TRUNK, turn: [2.4, 0, 0], side: 'own', beats: 4, from: 0.42, to: 1 },
          { bones: JAW, turn: [9, 0, 0], side: 'own', from: 0.4, hold: 0.5 },
        ],
      },
    ],
    oldman_tread: [{ // he hears them off over the boards, and shows them the way with his hand
      from: 52, to: 94,
      does: [
        ...hand([[-38, -39, 0], [-19, 21, 18], [3, -11, 2]], 0, 0.98, 0.45),
        { bones: HEAD, turn: [-5, 0, 7], side: 'own', from: 0.06, to: 0.95, hold: 0.45 },
        { bones: TRUNK, turn: [0, -5, 0], side: 'own', hold: 0.4 },
        { bones: JAW, turn: [6, 0, 0], side: 'own', from: 0.1, to: 0.9, hold: 0.5 },
      ],
    }],
    oldman_fog: [{ // his sleeve comes up before his face as if he drew the fog over him, and he is small behind it; and there again, it is let down and he is looking at you
      from: 3, to: 50,
      does: [
        ...hand([[-52, -46, 42], [-40, -24, 14], [3, 12, 32]], 0, 1, 0.45),
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.05, 0.01], side: 'own', to: 0.92, hold: 0.4 },
        { bones: TRUNK, turn: [7, -5, 0], side: 'own', to: 0.95, hold: 0.45 },
        { bones: COLLAR, turn: [0, 0, 9], side: 'pair', hold: 0.5 },
      ],
    }, { // "a soft tread or tapping on the walk": with each tap he is a little lower
      from: 0, to: 24,
      does: [
        { bones: TRUNK, turn: [3, 0, 0], side: 'own', beats: 3, from: 0.06 },
        { bones: HEAD, turn: [4.5, 0, 0], side: 'own', beats: 3, from: 0.09 },
        { bones: HEAD, turn: [0, 0, 6], side: 'own', hold: 0.4 },
      ],
    }],
    oldman_shipmates: [{ // and he shows them who it is
      from: 42, to: 90,
      does: [
        ...hand([[-68, -59, 6], [-25, 32, 11], [12, -12, 5]], 0, 1, 0.5),
        { bones: TRUNK, turn: [1, -6, 0], side: 'own', to: 0.95, hold: 0.45 },
        { bones: HEAD, turn: [0, 5, 6], side: 'own', from: 0.1, hold: 0.45 },
        { bones: JAW, turn: [8, 0, 0], side: 'own', from: 0.1, to: 0.8, hold: 0.5 },
      ],
    }],
    oldman_cutlass_2: [{ // (there is no spring in him: he is down on his knees over it, and hauled round by the stick)
      from: 2, to: 30,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.05, 0], side: 'own', hold: 0.6 },
        { bones: TRUNK, turn: [7, 0, 5], side: 'own', hold: 0.45 },
        { bones: HEAD, turn: [-9, 0, -4], side: 'own', hold: 0.45 },
      ],
    }],
    oldman_pendulums: [{ // he takes the swing of it from his heels, that side of him drawn far back
      from: 12, to: 52,
      does: [
        { bones: TRUNK, turn: [-5, 11, -4], side: 'own', hold: 0.35 },
        { bones: HIPS, turn: [0, 0, 0], move: [0.02, -0.015, -0.03], side: 'own', hold: 0.35 },
        { bones: HEAD, turn: [0, -14, 0], side: 'own', from: 0.05, hold: 0.35 },
      ],
    }, { // his hand goes to and fro with them, and his head after it
      from: 58, to: 98,
      does: [
        { bones: HANDL, turn: [0, 15, 0], side: 'own', beats: 2, to: 0.9 },
        { bones: FOREL, turn: [0, 9, 0], side: 'own', beats: 2, from: 0.02, to: 0.92 },
        { bones: HEAD, turn: [0, 5, 5], side: 'own', beats: 2, from: 0.07 },
        { bones: TRUNK, turn: [0, 2, 1.5], side: 'own', beats: 2, from: 0.03, to: 0.95 },
      ],
    }],
    oldman_cutlass_3: [{ // and that has caught him in the small of the back: a hand goes there, and he comes up in two hitches
      from: 42, to: 82,
      does: [
        ...hand(TO_HIS_BACK, 0, 0.98, 0.45),
        { bones: TRUNK, turn: [5, 0, 0], side: 'own', to: 0.8, hold: 0.3 },
        { bones: TRUNK, turn: [2.5, 0, 0], side: 'own', beats: 2, from: 0.3, to: 0.95 },
        { bones: HEAD, turn: [-5, 0, 7], side: 'own', from: 0.1, to: 0.9, hold: 0.4 },
      ],
    }],
    'oldman_cutlass_3@1': [{ // there is nothing wrong with this one's back: he looks along the cane as along a blade, and takes his time
      from: 42, to: 82,
      does: [
        { bones: TRUNK, turn: [-3, 4, 0], side: 'own', to: 0.9, hold: 0.4 },
        { bones: HEAD, turn: [-3, 8, -5], side: 'own', from: 0.06, to: 0.95, hold: 0.45 },
      ],
    }],
  },
  hurt: { // it goes through him into the cane, and he hangs on that; then he looks up
    give: 1.1, looks: 0.4, slow: 1, clip: 0.35,
    own: [
      cries(10, 0.7),
      { not: /^coat$/, over: 1.9, does: [AND_LOOKS_UP] },
      { // the white head is knocked over and hangs, and his knees go
        at: /^head$/, not: JAW, over: 1.5,
        does: [
          { bones: HEAD, turn: [1, 5, 11], from: 0.06, to: 0.78, hold: 0.55 },
          { bones: TRUNK, turn: [1, -5, 8], from: 0.03, to: 0.8, hold: 0.45 },
          { bones: HIPS, turn: [0, 0, 0], move: [-0.008, -0.03, 0], to: 0.85, hold: 0.45 },
        ],
      },
      { // he has a tooth the less, and feels for it
        at: JAW, over: 1.6,
        does: [
          { bones: HEAD, turn: [-5, -9, 4], to: 0.5, hold: 0.4 },
          { bones: HEAD, turn: [8, 5, 0], from: 0.36, to: 0.9, hold: 0.4 },
          { bones: JAW, turn: [5, 7, 0], beats: 4, from: 0.3, to: 0.95 },
          { bones: TRUNK, turn: [3, -4, 0], to: 0.8, hold: 0.4 },
        ],
      },
      { // the breath is knocked out of him, and he coughs for it
        at: /^chest$/, over: 1.7,
        does: [
          { bones: TRUNK, turn: [7, 0, 0], along: true, from: 0.05, to: 0.8, hold: 0.5 },
          { bones: HEAD, turn: [4, 0, 0], along: true, from: 0.08, to: 0.7, hold: 0.45 },
          { bones: TRUNK, turn: [2.6, 0, 0], beats: 4, from: 0.26, to: 0.9 },
          { bones: HEAD, turn: [5, 0, 0], beats: 4, from: 0.28, to: 0.92 },
          { bones: COLLAR, turn: [0, -7, 9], side: 'pair', from: 0.05, to: 0.85, hold: 0.5 },
          { bones: JAW, turn: [12, 0, 0], from: 0.2, to: 0.9, hold: 0.6 },
        ],
      },
      { // folded over the cane as over a rail
        at: /^hips$/, over: 1.6,
        does: [
          { bones: TRUNK, turn: [12, 0, 0], along: true, from: 0.04, to: 0.9, hold: 0.5 },
          { bones: HEAD, turn: [7, 0, 4], from: 0.1, to: 0.9, hold: 0.5 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.045, -0.025], along: true, to: 0.9, hold: 0.45 },
        ],
      },
      { // his good coat: he takes it up and looks at the hole
        at: /^coat$/, over: 1.9,
        does: [
          ...hand(TO_HIS_COAT, 0.06, 0.92, 0.5),
          { bones: HANDL, turn: [14, 0, 0], side: 'own', beats: 2, from: 0.3, to: 0.8 },
          { bones: TRUNK, turn: [5, 5, 0], side: 'own', from: 0.04, to: 0.92, hold: 0.5 },
          { bones: HEAD, turn: [3, 8, 0], side: 'own', from: 0.08, to: 0.95, hold: 0.5 },
        ],
      },
      { // that arm hangs, and shakes worse than it did
        at: /^armL$/, over: 1.7,
        does: [
          { bones: /^clavL$/, turn: [0, 10, -15], side: 'own', to: 0.85, hold: 0.55 },
          { bones: TRUNK, turn: [1, 7, -9], side: 'own', from: 0.02, to: 0.88, hold: 0.5 },
          { bones: HEAD, turn: [-7, 5, -4], side: 'own', from: 0.1, to: 0.8, hold: 0.5 },
          { bones: FOREL, turn: [7, 0, 5], side: 'own', beats: 7, from: 0.16, to: 0.95 },
        ],
      },
      { // it is drawn in to his breast, and he bends round it
        at: /^foreL$/, over: 1.7,
        does: [
          ...hand(TO_HIS_BREAST, 0.1, 0.94, 0.55),
          { bones: TRUNK, turn: [8, -7, 4], side: 'own', from: 0.03, to: 0.88, hold: 0.5 },
          { bones: HEAD, turn: [3, 6, 0], side: 'own', from: 0.08, to: 0.8, hold: 0.5 },
        ],
      },
      { // the thin hand is flung out, and wrung
        at: /^handL$/, over: 1.6,
        does: [
          ...hand([[14, 14, 34], [14, -6, 30], [8, -5, -7]], 0, 0.68, 0.55), // (clear of his coat, though the rest of him draws that arm in)
          { bones: HANDL, turn: [26, 0, 0], side: 'own', beats: 4, from: 0.12, to: 0.74 },
          ...hand(TO_HIS_BREAST, 0.56, 1, 0.45),
          { bones: TRUNK, turn: [2, 7, 6], side: 'own', to: 0.7, hold: 0.4 },
          { bones: HEAD, turn: [-6, 10, -3], side: 'own', from: 0.05, to: 0.72, hold: 0.45 },
        ],
      },
      { // the shoulder that all of him hangs from gives: he sinks down on that side
        at: /^armR$/, over: 1.6,
        does: [
          { bones: TRUNK, turn: [5, -7, 9], side: 'own', to: 0.88, hold: 0.5 },
          { bones: HIPS, turn: [0, 0, 0], move: [-0.022, -0.035, 0], side: 'own', to: 0.9, hold: 0.45 },
          { bones: HEAD, turn: [4, -6, -8], side: 'own', from: 0.06, to: 0.8, hold: 0.5 },
        ],
      },
      { // the knuckles on the cane: he starts up and back from it with a hiss, his other hand clawing behind him for the wall, and does not let go; then that one comes over and covers them
        at: /^handR$/, over: 1.7,
        does: [
          ...hand([[16, 6, 26], [-10, 0, 30], [16, 0, 0]], 0, 0.6, 0.45),
          ...hand(ON_THE_CANE, 0.52, 1, 0.5),
          { bones: TRUNK, turn: [-9, 10, -6], side: 'own', to: 0.66, hold: 0.45 },
          { bones: TRUNK, turn: [6, -5, 2], side: 'own', from: 0.56, to: 1, hold: 0.4 },
          { bones: HEAD, turn: [-10, 12, -8], side: 'own', from: 0.04, to: 0.62, hold: 0.45 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.014, 0.004, -0.03], side: 'own', to: 0.66, hold: 0.45 },
          { bones: JAW, turn: [9, 0, 0], side: 'own', to: 0.6, hold: 0.6 },
        ],
      },
      { // the cane all but goes, and the other hand is on it before it can
        at: /^foreR$/, over: 1.6,
        does: [
          ...hand(ON_THE_CANE, 0.04, 0.95, 0.6),
          { bones: TRUNK, turn: [6, -6, 2], side: 'own', from: 0.02, to: 0.92, hold: 0.55 },
          { bones: HEAD, turn: [1, -5, 4], side: 'own', from: 0.06, to: 0.74, hold: 0.45 },
        ],
      },
      { // the cane is struck from under him: he pitches after it with his hand out, and has it down again just in time
        at: /^cane$/, over: 1.4,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [-0.03, -0.05, 0.02], side: 'own', to: 0.85, hold: 0.35 },
          { bones: TRUNK, turn: [9, -4, 9], side: 'own', from: 0.02, to: 0.86, hold: 0.35 },
          { bones: HEAD, turn: [-9, 0, -5], side: 'own', from: 0.06, to: 0.86, hold: 0.4 },
          { bones: ARML, turn: [-4, 0, 14], side: 'own', from: 0.02, to: 0.84, hold: 0.35 },
          { bones: FOREL, turn: [-10, 0, 14], side: 'own', from: 0.08, to: 0.9, hold: 0.3 },
        ],
      },
      { // the knee goes, and he leans on it with his hand to push it straight again
        at: /^thighL$/, over: 1.7,
        does: [
          ...hand(TO_HIS_KNEE, 0.06, 0.95, 0.5),
          { bones: HIPS, turn: [0, 0, 0], move: [0.014, -0.06, -0.01], side: 'own', to: 0.9, hold: 0.45 },
          { bones: TRUNK, turn: [6, 3, -6], side: 'own', from: 0.03, to: 0.9, hold: 0.5 },
          { bones: HEAD, turn: [-5, 3, 4], side: 'own', from: 0.1, to: 0.8, hold: 0.45 },
        ],
      },
      { // on that side there is the cane: he goes down on it with both hands
        at: /^thighR$/, over: 1.7,
        does: [
          ...hand(ON_THE_CANE, 0.04, 0.95, 0.55),
          { bones: HIPS, turn: [0, 0, 0], move: [-0.016, -0.06, 0], side: 'own', to: 0.9, hold: 0.45 },
          { bones: TRUNK, turn: [5, -6, 5], side: 'own', from: 0.03, to: 0.92, hold: 0.5 },
          { bones: HEAD, turn: [-4, 0, -6], side: 'own', from: 0.1, to: 0.8, hold: 0.45 },
        ],
      },
      { // he totters: over the other foot, too far, and back
        at: /^shin[LR]$/, over: 1.5,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [-0.032, -0.012, 0.006], to: 0.62, hold: 0.4 },
          { bones: TRUNK, turn: [3, 4, 9], from: 0.02, to: 0.66, hold: 0.4 },
          { bones: TRUNK, turn: [3, 0, -6], from: 0.56, to: 1, hold: 0.25 },
          { bones: HEAD, turn: [-4, 0, -8], from: 0.06, to: 0.7, hold: 0.4 },
          { bones: ARML, turn: [-2, 0, -6], side: 'own', from: 0.04, to: 0.9, hold: 0.4 },
          { bones: FOREL, turn: [-6, 0, 18], side: 'own', from: 0.1, to: 0.96, hold: 0.35 },
        ],
      },
      { // a corn: he is bowed over the cane to get his weight off it, and hisses
        at: /^foot[LR]$/, over: 1.5,
        does: [
          ...hand(ON_THE_CANE, 0.1, 0.95, 0.5),
          { bones: HIPS, turn: [0, 0, 0], move: [-0.02, 0.008, 0.012], to: 0.88, hold: 0.45 },
          { bones: TRUNK, turn: [7, -5, 0], side: 'own', from: 0.04, to: 0.9, hold: 0.5 },
          { bones: HEAD, turn: [3, 7, 0], from: 0.06, to: 0.78, hold: 0.45 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, 0.012, 0], beats: 3, from: 0.1, to: 0.8 },
        ],
      },
    ],
  },
  later: [{
    from: 1,
    carriage: { hips: 6, chest: 4, list: 3.5, sway: 0.018, bob: 0.01, arms: 0, elbow: 0 },
    breath: { every: 5, chest: 3.4, shoulders: 3, winded: 0.9 },
    shift: { every: [4, 8], over: 1.7, far: 0.028, list: 3, turn: 3.2 },
    gaze: { chest: 0.12, yaw: 60, up: 36, down: 36, hz: 1.6 },
    hurt: { // tall, he is what he was at sea: it moves him as a wave does a man with his legs under him, and he looks at you
      give: 1.05, damp: 1.1, pain: 0.35, guard: 0, looks: 0.5, clip: 0.4, knock: { far: 0.034, hz: 1.3, damp: 0.9, tilt: 4 },
      own: [
        { // his head is turned by it, and stays so, until he is pleased to turn it back
          at: /^head$/, not: JAW, over: 2,
          does: [
            { bones: HEAD, turn: [-2, -12, 6], to: 0.95, hold: 0.62 },
            { bones: TRUNK, turn: [-2, -6, 3], from: 0.02, to: 0.8, hold: 0.5 },
          ],
        },
        { // the back of his hand across his beard; and he smiles
          at: JAW, over: 2,
          does: [
            { bones: HEAD, turn: [-6, -7, 0], to: 0.5, hold: 0.4 },
            ...hand(ACROSS_HIS_BEARD, 0.14, 0.92, 0.4),
            { bones: HEAD, turn: [2, 5, 4], side: 'own', from: 0.4, to: 1, hold: 0.45 },
            { bones: JAW, turn: [8, 0, 0], from: 0.6, to: 1, hold: 0.5 },
          ],
        },
        { // it throws his shoulders back, and he leaves them so, and puts his chin out at you
          at: /^chest$/, over: 1.8,
          does: [
            { bones: TRUNK, turn: [-8.5, 0, 0], along: true, to: 0.72, hold: 0.5 },
            { bones: HIPS, turn: [0, 0, 0], move: [0, -0.012, -0.024], along: true, to: 0.7, hold: 0.45 },
            { bones: COLLAR, turn: [0, 11, 5], side: 'pair', from: 0.04, to: 0.85, hold: 0.5 },
            { bones: HEAD, turn: [-5, 0, 0], from: 0.08, to: 0.7, hold: 0.45 },
            { bones: TRUNK, turn: [6, 0, 0], from: 0.62, to: 1, hold: 0.35 },
          ],
        },
        { // a stiff bow, from the middle, and no lower than he likes
          at: /^hips$/, over: 1.7,
          does: [
            { bones: TRUNK, turn: [10, 0, 0], along: true, from: 0.03, to: 0.9, hold: 0.45 },
            { bones: HEAD, turn: [-8, 0, 0], from: 0.06, to: 0.9, hold: 0.5 },
            { bones: HIPS, turn: [0, 0, 0], move: [0, -0.012, -0.04], along: true, to: 0.88, hold: 0.45 },
          ],
        },
        { // he looks down at it, and up
          at: /^coat$/, over: 1.4,
          does: [{ bones: HEAD, turn: [13, 6, 0], from: 0.05, to: 0.9, hold: 0.45 }, { bones: TRUNK, turn: [3, 4, 0], from: 0.03, to: 0.85, hold: 0.4 }],
        },
        { // the shoulder goes back with it and is rolled forward again
          at: /^arm[LR]$/, over: 1.6,
          does: [
            { bones: TRUNK, turn: [0, 10, -5], to: 0.7, hold: 0.45 },
            { bones: HIPS, turn: [0, 0, 0], move: [-0.02, -0.006, -0.008], to: 0.72, hold: 0.45 },
            { bones: COLLAR, turn: [0, 15, 0], to: 0.5, hold: 0.4 },
            { bones: COLLAR, turn: [0, -8, 13], from: 0.4, to: 0.95, hold: 0.35 },
            { bones: HEAD, turn: [3, 10, -6], from: 0.08, to: 0.85, hold: 0.45 },
          ],
        },
        { // he has it up before his eyes, and it does not shake
          at: /^foreL$/, over: 2,
          does: [
            ...hand(BEFORE_HIS_EYES, 0.06, 0.96, 0.5),
            { bones: TRUNK, turn: [-2, 6, -3], side: 'own', to: 0.8, hold: 0.45 },
            { bones: HEAD, turn: [7, 5, -4], side: 'own', from: 0.12, to: 0.9, hold: 0.5 },
          ],
        },
        { // he shakes the hand out at his side, twice, as a man does who has water on it
          at: /^handL$/, over: 1.6,
          does: [
            ...hand([[-4, 1, 13], [2, 23, 48], [4, 12, 4]], 0.02, 0.95, 0.5),
            { bones: FOREL, turn: [10, 0, 5], side: 'own', beats: 2, from: 0.3, to: 0.72 },
            { bones: HANDL, turn: [24, 0, 0], side: 'own', beats: 2, from: 0.34, to: 0.76 },
            { bones: TRUNK, turn: [0, 7, -5], side: 'own', to: 0.8, hold: 0.45 },
            { bones: HEAD, turn: [3, 7, -3], side: 'own', from: 0.08, to: 0.7, hold: 0.45 },
          ],
        },
        { // the hand on the cane does not open for it: it is the rest of him that gives
          at: /^((fore|hand)R|cane)$/, over: 1.5,
          does: [
            { bones: TRUNK, turn: [6, -9, 6], side: 'own', to: 0.85, hold: 0.45 },
            { bones: HIPS, turn: [0, 0, 0], move: [-0.026, -0.022, 0.008], side: 'own', to: 0.88, hold: 0.45 },
            { bones: HEAD, turn: [-2, -4, 4], side: 'own', from: 0.05, to: 0.8, hold: 0.4 },
          ],
        },
        { // down on it, and the knee put straight with his hand
          at: /^thigh[LR]$/, over: 1.6,
          does: [
            { bones: HIPS, turn: [0, 0, 0], move: [0.016, -0.05, 0], to: 0.85, hold: 0.4 },
            { bones: TRUNK, turn: [6, 0, -7], from: 0.03, to: 0.88, hold: 0.4 },
            { bones: HEAD, turn: [-6, 0, 7], from: 0.06, to: 0.9, hold: 0.45 },
            ...hand(TO_HIS_THIGH, 0.06, 0.95, 0.45),
          ],
        },
        { // the deck goes from under that foot: he rides it, over and back, and his head stays level
          at: /^shin[LR]$/, over: 1.7,
          does: [
            { bones: HIPS, turn: [0, 0, 0], move: [-0.036, -0.01, 0], to: 0.65, hold: 0.4 },
            { bones: TRUNK, turn: [0, 0, -7], from: 0.02, to: 0.66, hold: 0.4 },
            { bones: HEAD, turn: [0, 0, 7], from: 0.04, to: 0.7, hold: 0.4 },
            { bones: TRUNK, turn: [0, 0, 4], from: 0.58, to: 1, hold: 0.2 },
            ...hand(OUT, 0.04, 0.8, 0.4),
          ],
        },
        { // he looks down to see who is standing on his foot; and then at you
          at: /^foot[LR]$/, over: 1.7,
          does: [
            { bones: HIPS, turn: [0, 0, 0], move: [-0.03, -0.016, -0.014], to: 0.8, hold: 0.45 },
            { bones: TRUNK, turn: [7, 4, -4], from: 0.03, to: 0.74, hold: 0.45 },
            { bones: HEAD, turn: [11, 5, 0], from: 0.07, to: 0.62, hold: 0.45 },
            { bones: HEAD, turn: [-6, -3, 5], from: 0.58, to: 1, hold: 0.45 },
          ],
        },
      ],
    },
  }],
  habits: [ // (what his left hand does is all in one, or two of them would have it at once)
    {
      every: [3, 7], over: 18, until: 1,
      does: [
        ...part(0, 0.26, [ // "leaning quietly on his knotted cane and smiling hideously"
          ...hand(ON_THE_CANE, 0, 1, 0.66),
          { bones: TRUNK, turn: [4, -4, 0], side: 'own', hold: 0.62 },
          { bones: HEAD, turn: [5, 0, 0], side: 'own', to: 0.34, hold: 0.3 },
          { bones: HEAD, turn: [-5, 3, 8], side: 'own', from: 0.24, to: 0.98, hold: 0.6 },
          { bones: JAW, turn: [7, 0, 0], side: 'own', from: 0.34, to: 0.96, hold: 0.7 },
        ]),
        ...part(0.38, 0.5, [ // he coughs, a hand on his breast, and the cane holds him up
          ...hand(TO_HIS_BREAST, 0, 1, 0.55),
          { bones: TRUNK, turn: [4, 0, 0], side: 'own', hold: 0.5 },
          { bones: TRUNK, turn: [2.2, 0, 0], side: 'own', beats: 4, from: 0.16, to: 0.86 },
          { bones: HEAD, turn: [3.6, 0, 0], side: 'own', beats: 4, from: 0.18, to: 0.88 },
          { bones: COLLAR, turn: [0, 0, 6], side: 'pair', beats: 4, from: 0.16, to: 0.86 },
        ]),
        ...part(0.62, 0.92, [ // "addressing them by such names as Jack, Scar-Face, Long Tom": one is held up and spoken to, and he listens, "as if in answer"
          ...hand(A_BOTTLE, 0, 0.56, 0.55),
          { bones: HANDL, turn: [0, 0, 11], side: 'own', beats: 4, from: 0.14, to: 0.44 },
          { bones: JAW, turn: [6, 0, 0], side: 'own', beats: 5, from: 0.12, to: 0.46 },
          { bones: TRUNK, turn: [1, 6, 0], side: 'own', to: 0.96, hold: 0.6 },
          { bones: HEAD, turn: [7, 9, 0], side: 'own', from: 0.03, to: 0.52, hold: 0.5 },
          ...hand(TO_HIS_EAR, 0.46, 1, 0.5),
          { bones: HEAD, turn: [1, 2, -8], side: 'own', from: 0.48, to: 0.98, hold: 0.55 },
          { bones: HEAD, turn: [5, 0, 0], side: 'own', beats: 2, from: 0.76, to: 0.96 },
        ]),
      ],
    },
    { // he mumbles in his beard, and wags his head at what he says
      every: [5, 10], over: 2.2, until: 1,
      does: [
        { bones: JAW, turn: [5, 0, 0], side: 'own', beats: 5 },
        { bones: HEAD, turn: [0, 4, 4], beats: 2, from: 0.04 },
        { bones: TRUNK, turn: [1.5, 0, 2], beats: 1 },
      ],
    },
    {
      every: [3, 7], over: 14, from: 1,
      does: [
        ...part(0, 0.34, [ // tall, he looks for the weather from under his hand
          ...hand(OVER_HIS_EYES, 0, 1, 0.6),
          { bones: TRUNK, turn: [-2.5, 0, 0], side: 'own', hold: 0.5 },
          { bones: TRUNK, turn: [0, 4, 0], side: 'own', beats: 1, from: 0.14, to: 0.92 },
          { bones: HEAD, turn: [0, 9, 0], side: 'own', beats: 1, from: 0.18, to: 0.94 },
        ]),
        ...part(0.56, 0.84, [ // and over his shoulder for his crew: they are there, and he nods to them
          { bones: TRUNK, turn: [-1, 9, 0], side: 'own', hold: 0.5 },
          { bones: HEAD, turn: [0, 20, 3], side: 'own', from: 0.05, to: 0.95, hold: 0.55 },
          { bones: HEAD, turn: [5, 0, 0], side: 'own', beats: 2, from: 0.36, to: 0.7 },
        ]),
      ],
    },
    { // and rides the ground a little, as if it were not to be trusted
      every: [4, 8], over: 3.6, from: 1,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0.018, 0, 0], beats: 1 },
        { bones: TRUNK, turn: [0, 0, 3.6], beats: 1, from: 0.04 },
        { bones: HEAD, turn: [0, 0, -3.6], beats: 1, from: 0.07 },
      ],
    },
  ],
};
