/**
 * "A career already so long as to antedate all common memory": he has done with moving about. He stands like a post driven into the ground, each
 * hand in the sleeve of the other, and only the hood comes round; what he has to do with lies under his feet ("Must digg deeper", "I have hadde 3
 * Talkes with What was therein inhum'd"), and when a hand does come out it is held over the ground, palm down. He neither crouches nor steps to what
 * he sends. Struck, he goes over as a post does, all of him, and comes back as one; what he minds is his hood.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MAN } from '../motionKinds';
import { COLLAR, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion, MotionPose, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const HOOD = /^hood$/;
const JAW = /^jaw$/;
const SLEEVES = /^sleeve[LR]$/;
const [ARM, FOREARM, PALM] = [/^arm[LR]$/, /^fore[LR]$/, /^hand[LR]$/];
const [ARML, FOREL, HANDL] = [/^armL$/, /^foreL$/, /^handL$/];
const [ARMR, FORER, HANDR] = [/^armR$/, /^foreR$/, /^handR$/];

/** His hands, each in the sleeve of the other, for as long as a loop goes round. */
const sleeved: MotionStroke[] = [
  { bones: ARML, turn: [-6, -34, -36], side: 'own' },
  { bones: FOREL, turn: [-12, 3, 20], side: 'own' },
  { bones: HANDL, turn: [-1, -16, -11], side: 'own' },
  { bones: ARMR, turn: [-1, 31, 37], side: 'own' },
  { bones: FORER, turn: [-12, 4, -20], side: 'own' },
  { bones: HANDR, turn: [-6, 14, 12], side: 'own' },
];

/** What an act does with them is the act's own: what is left under it of how he stood (`HOLD.act`) is taken off again. */
const freed = (hold: number): MotionStroke[] => sleeved.map(({ bones, turn: [x, y, z] }) => ({ bones, turn: [-0.65 * x, -0.65 * y, -0.65 * z], side: 'own', hold }));

/** A hand over the ground, palm down: what is under there is to stay until it is wanted. The left one while the right is busy, and either as it comes back from what it did. */
const overL = (from = 0, to = 1, hold = 0.5): MotionStroke[] => [
  { bones: ARML, turn: [2, -43, -11], side: 'own', from, to, hold },
  { bones: FOREL, turn: [-21, 14, 57], side: 'own', from: from + 0.03, to, hold },
  { bones: HANDL, turn: [-31, -9, 4], side: 'own', from: from + 0.05, to, hold },
];
const overR = (from = 0, to = 1, hold = 0.5): MotionStroke[] => [
  { bones: ARMR, turn: [1, 42, 12], side: 'own', from, to, hold },
  { bones: FORER, turn: [-21, -12, -58], side: 'own', from: from + 0.03, to, hold },
  { bones: HANDR, turn: [-31, 10, -4], side: 'own', from: from + 0.05, to, hold },
];

/** What he throws he throws with the hand alone: the rest of him comes round on his heels like a door, and has no knees. */
const THROWN: readonly MotionPose[] = [
  { at: 0.5, ahead: -0.01, up: 0.004, lean: -5, turn: -21, tilt: -3, nod: -3, raise: 5 },
  { at: 0.84, ahead: -0.006, up: 0.004, lean: -3, turn: -12 },
  { at: 1, ahead: 0.006, lean: 4, turn: 10, tilt: 1, nod: 2, raise: 0 },
  { at: 2, ahead: 0.012, up: -0.004, lean: 8, turn: 22, tilt: 3, nod: 4, raise: -3 },
  { at: 2.5, lean: 0, turn: 5, nod: -3 },
];

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.06, 0.06]),
  carriage: { hips: 5, chest: 3.5, list: 3, sway: 0.012, bob: 0.008, arms: 10, elbow: 0 },
  breath: { every: 5.4, chest: 1.7, shoulders: 1.8, winded: 0.9 },
  shift: { every: [7, 13], over: 2, far: 0.014, list: 1.8, turn: 1.6 },
  gaze: { chest: 0.08, yaw: 60, up: 38, down: 34, hz: 0.75 },
  slips: 0.45, // (he steps out of the way of it with his robe about his feet, and does not leap)
  casts: {
    much: 1,
    step: 0,
    poses: { throw: THROWN },
    blows: {
      hutchinson_bat: [ // he is shut like a door: drawn up thin in his cloak, turned away, and not there; and is opened again at your side
        { at: 0.75, up: 0.008, lean: -3, turn: -26, nod: 8, raise: 9, off: -4 },
        { at: 1, ahead: 0.006, up: 0.01, lean: 0, turn: -38, nod: 10, raise: 10 },
        { at: 2, up: 0, lean: -4, turn: 12, nod: -4, raise: 2 },
        { at: 2.5, lean: 0, turn: 3 },
      ],
      summon: [ // it is not cried out: the words are said over the jar, he is bowed to what he pours out, and is drawn up as the dead man comes up
        { at: 0.5, lean: 4, nod: 7, raise: -2 },
        { at: 1, lean: 9, nod: 9, raise: -3 },
        { at: 1.4, lean: 5, nod: 2, raise: 2 },
        { at: 2, up: 0.006, lean: -6, nod: -9, raise: 8, shake: 0.5 },
        { at: 2.5, lean: -2, nod: -2, raise: 1 },
      ],
      hutchinson_castle: [ // up to the whole of his height after the towers of it, and then it is pressed down on you with both palms
        { at: 0.6, up: 0.01, lean: -10, nod: -12, raise: 10 },
        { at: 0.86, up: 0.01, lean: -7, nod: -8, raise: 9 },
        { at: 1, lean: 5, nod: 4, raise: -4 },
        { at: 1.6, up: -0.006, lean: 9, nod: 8, raise: -6, shake: 0.6 },
        { at: 2.2, up: -0.004, lean: 6, nod: 3, raise: -4, shake: 0.9 },
        { at: 2.6, lean: -3, nod: -5, raise: 2 },
      ],
      hutchinson_ray: [ // he leans back from what he has between his hands as from a furnace door, and follows it out
        { at: 0.45, lean: 3, nod: 8, raise: 2 },
        { at: 0.86, ahead: -0.008, up: 0.006, lean: -8, nod: -5, raise: 7, shake: 0.8 },
        { at: 1, ahead: 0.006, lean: 4, nod: 0, raise: 2 },
        { at: 2, ahead: 0.012, lean: 8, nod: 2, raise: -3, shake: 0.9 },
        { at: 2.5, lean: -1, nod: -3 },
      ],
      hutchinson_arc: [ // and the beam is carried round by all of him at one pace, as a lamp turns in its tower
        { at: 0.55, lean: -3, turn: 16, tilt: 2, raise: 5 },
        { at: 1, lean: 0, turn: 24, tilt: 2, raise: 4, shake: 0.4 },
        { at: 2, lean: 2, turn: -26, tilt: -3, raise: 2, shake: 0.6 },
        { at: 2.4, lean: 2, turn: -14, nod: 3, raise: -2 },
      ],
    },
  },
  adds: {
    idle: [{ from: 0, to: 480, round: true, does: sleeved }],
    turn: [{ from: 0, to: 48, round: true, does: sleeved }],
    walk: [{ from: 0, to: 68, round: true, does: sleeved }],
    run: [{ from: 0, to: 42, round: true, does: sleeved }],
    speak: [{ from: 0, to: 56, round: true, does: [ // he says it as slowly as they did; the hood goes down with each word, and the one hand lays it under the ground
      { bones: HEAD, turn: [3.6, 0, 0], side: 'own', beats: 1 },
      { bones: HEAD, turn: [0, 2.5, 2], side: 'own', beats: 1, from: 0.3, to: 1.3 },
      { bones: TRUNK, turn: [1.6, 0, 0], side: 'own', beats: 1, from: -0.06, to: 0.94 },
      { bones: ARMR, turn: [1, 19, -22], side: 'own' },
      { bones: FORER, turn: [-25, 6, -56], side: 'own' },
      { bones: HANDR, turn: [-28, 0, 3], side: 'own' },
      { bones: FORER, turn: [8, 0, 0], side: 'own', beats: 1, from: 0.08, to: 1.08 },
    ] }],
    arrive: [
      { from: 0, to: 132, does: freed(0.84) },
      { // bowed in his cloak while the ash comes down, he is shaken by what has gone off; and there is a word in it for what lies below
        from: 6, to: 46,
        does: [
          { bones: HEAD, turn: [5, -7, 0], side: 'own', beats: 1, to: 0.9 },
          { bones: TRUNK, turn: [0, 3, 3], side: 'own', beats: 1.5, to: 0.95 },
          { bones: JAW, turn: [7, 0, 0], side: 'own', beats: 3, from: 0.3, to: 0.95 },
        ],
      },
      { // risen, his hands go on out and down until it lies quiet under them, and then his face is lifted to you
        from: 44, to: 118,
        does: [
          { bones: ARMR, turn: [8, 0, -12], side: 'own', hold: 0.45 },
          { bones: FORER, turn: [-10, 0, 0], side: 'own', from: 0.05, hold: 0.45 },
          { bones: FORER, turn: [7, 0, 0], side: 'own', beats: 2, from: 0.2, to: 0.85 },
          { bones: ARML, turn: [4, 0, 14], side: 'own', from: 0.06, hold: 0.45 },
          { bones: FOREL, turn: [-14, 0, 12], side: 'own', from: 0.1, hold: 0.4 },
          { bones: FOREL, turn: [7, 0, 0], side: 'own', beats: 2, from: 0.26, to: 0.9 },
          { bones: HEAD, turn: [11, 0, 0], side: 'own', to: 0.55, hold: 0.45 },
          { bones: HEAD, turn: [-7, 0, 5], side: 'own', from: 0.48, hold: 0.45 },
          { bones: TRUNK, turn: [4, 0, 0], side: 'own', to: 0.6, hold: 0.4 },
          { bones: TRUNK, turn: [-3.5, 0, 0], side: 'own', from: 0.5, hold: 0.4 },
        ],
      },
    ],
    phase: [
      { from: 0, to: 120, does: freed(0.84) },
      { // "the lights seen from his windows were not always of the same colour": he has one between his hands, and it grows, and they give way before it
        from: 10, to: 108,
        does: [
          { bones: ARML, turn: [-6, 8, 9], side: 'own', from: 0.1, hold: 0.5 },
          { bones: FOREL, turn: [-10, 12, 0], side: 'own', from: 0.14, hold: 0.5 },
          { bones: FOREL, turn: [0, 6, 0], side: 'own', beats: 4, from: 0.2, to: 0.9 },
          { bones: ARMR, turn: [-6, -8, -9], side: 'own', from: 0.06, hold: 0.5 },
          { bones: FORER, turn: [-10, -12, 0], side: 'own', from: 0.1, hold: 0.5 },
          { bones: FORER, turn: [0, 6, 0], side: 'own', beats: 4, from: 0.24, to: 0.94 },
          { bones: HEAD, turn: [14, 0, 0], side: 'own', to: 0.6, hold: 0.5 },
          { bones: HEAD, turn: [-9, 0, 0], side: 'own', from: 0.52, hold: 0.5 },
          { bones: TRUNK, turn: [5, 0, 0], side: 'own', from: 0.03, to: 0.6, hold: 0.4 },
          { bones: TRUNK, turn: [-7, 0, 0], side: 'own', from: 0.5, hold: 0.45 },
          { bones: COLLAR, turn: [0, 0, 7], side: 'pair', from: 0.45, hold: 0.45 },
        ],
      },
    ],
    stagger: [{ // his hands are out of his sleeves before he can help it, out to both sides, and the post goes over and is caught
      from: 1, to: 34,
      does: [
        { bones: HIPS, turn: [-3, 0, 0], move: [0, 0, -0.03], side: 'own', to: 0.95, hold: 0.25 },
        { bones: TRUNK, turn: [-7, -3, 0], side: 'own', to: 0.85, hold: 0.3 },
        { bones: HEAD, turn: [7, 0, 0], side: 'own', from: 0.06, to: 0.8, hold: 0.3 },
        { bones: HOOD, turn: [-8, 0, 0], side: 'own', beats: 1.5 },
        { bones: ARMR, turn: [-10, 0, -26], side: 'own', from: 0.03, to: 0.85, hold: 0.3 },
        { bones: ARML, turn: [-4, 0, 30], side: 'own', from: 0.07, to: 0.95, hold: 0.3 },
      ],
    }],
    death: [
      { // it has hold of him from within: he stands bent about it, and what he has between his hands beats
        from: 4, to: 38,
        does: [
          { bones: TRUNK, turn: [5, 0, 0], side: 'own', hold: 0.5 },
          { bones: HEAD, turn: [6, 0, 0], side: 'own', from: 0.05, hold: 0.45 },
          { bones: FORE, turn: [0, 7, 0], side: 'pair', beats: 4, from: 0.08 },
          { bones: COLLAR, turn: [0, -8, 7], side: 'pair', hold: 0.5 },
        ],
      },
      { // flung open, he is not let fall: it lifts him, and shakes him by turns from the one side and the other
        from: 38, to: 120,
        does: [
          { bones: TRUNK, turn: [-5, 0, 0], side: 'own', from: 0.05, to: 0.95, hold: 0.7 },
          { bones: TRUNK, turn: [0, 4, 5], side: 'own', beats: 3, from: 0.06, to: 0.9 },
          { bones: HEAD, turn: [-9, 0, 0], side: 'own', from: 0.1, to: 0.95, hold: 0.7 },
          { bones: HEAD, turn: [0, 9, 6], side: 'own', beats: 3, from: 0.1, to: 0.92 },
          { bones: ARMR, turn: [0, 0, -14], side: 'own', beats: 2.5, from: 0.06, to: 0.9 },
          { bones: ARML, turn: [0, 0, 14], side: 'own', beats: 2.5, from: 0.12, to: 0.94 },
          { bones: HAND, turn: [0, 0, 14], side: 'pair', beats: 5, from: 0.1, to: 0.92 },
          { bones: JAW, turn: [12, 0, 0], side: 'own', from: 0.04, to: 0.9, hold: 0.7 },
        ],
      },
    ],
    hutchinson_bolt: [{ from: 0, to: 47, does: overL(0, 0.98, 0.6) }],
    hutchinson_bolt_2: [{ from: 0, to: 58, does: overR(0, 0.96, 0.7) }, { from: 22, to: 59, does: overL(0, 1, 0.45) }],
    hutchinson_fangs: [
      { from: 47, to: 78, does: [ // what it had hold of is let fall, and the hand is turned down upon it
        { bones: ARMR, turn: [-33, 62, 14], side: 'own', hold: 0.35 },
        { bones: FORER, turn: [49, -44, -65], side: 'own', from: 0.02, hold: 0.35 },
        { bones: HANDR, turn: [-28, 9, -9], side: 'own', from: 0.04, hold: 0.35 },
        { bones: TRUNK, turn: [-6, 0, 0], side: 'own', from: 0.1, hold: 0.35 },
        { bones: HEAD, turn: [-5, 0, 4], side: 'own', from: 0.15, hold: 0.35 },
      ] },
      { from: 0, to: 77, does: overL(0.03, 0.97, 0.6) },
    ],
    hutchinson_fan: [
      { from: 0, to: 88, does: overL(0, 0.96, 0.7) },
      { // he weighs it in the hand before it goes, and looks to see what colour it is this time
        from: 6, to: 40,
        does: [
          { bones: ARMR, turn: [-10, 0, 0], side: 'own', hold: 0.45 },
          { bones: FORER, turn: [-12, 0, 0], side: 'own', from: 0.05, hold: 0.45 },
          { bones: FORER, turn: [9, 0, 0], side: 'own', beats: 2, from: 0.12, to: 0.9 },
          { bones: HEAD, turn: [8, -12, 0], side: 'own', from: 0.05, to: 0.9, hold: 0.5 },
        ],
      },
      { from: 54, to: 89, does: overR(0, 1, 0.4) },
    ],
    hutchinson_arc: [{ from: 0, to: 128, does: overL(0, 0.97, 0.8) }, { from: 92, to: 130, does: overR(0, 1, 0.4) }],
    hutchinson_ray: [
      { // the palms are upon it, and it will not be shut in: they are driven apart, and close on it again
        from: 12, to: 58,
        does: [
          { bones: ARML, turn: [1, 8, -10], side: 'own', hold: 0.55 },
          { bones: FOREL, turn: [6, 5, -18], side: 'own', from: 0.02, hold: 0.55 },
          { bones: HANDL, turn: [-17, -10, -12], side: 'own', from: 0.04, hold: 0.55 },
          { bones: ARMR, turn: [-1, -4, 11], side: 'own', from: 0.03, hold: 0.55 },
          { bones: FORER, turn: [19, -12, 16], side: 'own', from: 0.05, hold: 0.55 },
          { bones: HANDR, turn: [-16, 10, 12], side: 'own', from: 0.07, hold: 0.55 },
          { bones: FORE, turn: [0, 8, 0], side: 'pair', beats: 3, from: 0.14, to: 0.9 },
        ],
      },
      { // what is left of it is laid under the ground again
        from: 72, to: 107,
        does: [
          { bones: ARML, turn: [25, -2, 13], side: 'own', to: 0.8, hold: 0.35 },
          { bones: FOREL, turn: [-4, -11, 27], side: 'own', from: 0.02, to: 0.85, hold: 0.35 },
          { bones: HANDL, turn: [-17, -11, 3], side: 'own', from: 0.03, to: 0.9, hold: 0.4 },
          { bones: ARMR, turn: [26, 6, -16], side: 'own', from: 0.06, to: 0.86, hold: 0.35 },
          { bones: FORER, turn: [-6, 13, -30], side: 'own', from: 0.08, to: 0.91, hold: 0.35 },
          { bones: HANDR, turn: [-15, 9, 2], side: 'own', from: 0.09, to: 0.96, hold: 0.4 },
        ],
      },
    ],
    hutchinson_castle: [{ // both palms on it, the one and then the other, until the last stone is down
      from: 33, to: 82,
      does: [
        { bones: ARMR, turn: [12, 16, -13], side: 'own', hold: 0.6 },
        { bones: FORER, turn: [-3, 22, -19], side: 'own', from: 0.02, hold: 0.6 },
        { bones: HANDR, turn: [-31, 10, -5], side: 'own', from: 0.03, hold: 0.6 },
        { bones: ARML, turn: [14, -19, 15], side: 'own', from: 0.04, hold: 0.55 },
        { bones: FOREL, turn: [-5, -20, 16], side: 'own', from: 0.06, hold: 0.55 },
        { bones: HANDL, turn: [-32, -9, 6], side: 'own', from: 0.07, hold: 0.55 },
        { bones: FORER, turn: [-17, 0, 0], side: 'own', beats: 2, from: 0.12, to: 0.86 },
        { bones: FOREL, turn: [-17, 0, 0], side: 'own', beats: 2, from: 0.3, to: 0.98 },
        { bones: TRUNK, turn: [0, 4, 3], side: 'own', beats: 2, from: 0.12, to: 0.9 },
      ],
    }],
    summon: [
      { // the words
        from: 8, to: 40,
        does: [
          { bones: JAW, turn: [9, 0, 0], side: 'own', beats: 3, from: 0.25 },
          { bones: HEAD, turn: [4, 0, 0], side: 'own', beats: 3, from: 0.3 },
        ],
      },
      { // and the left hand goes down over the dust, palm under, and is turned up, and lifts: "He whome I call'd up"
        from: 42, to: 81,
        does: [
          { bones: ARML, turn: [28, -18, 1], side: 'own', to: 0.5, hold: 0.25 },
          { bones: FOREL, turn: [-7, -14, 29], side: 'own', to: 0.52, hold: 0.25 },
          { bones: HANDL, turn: [-31, -6, -2], side: 'own', to: 0.5, hold: 0.25 },
          { bones: ARML, turn: [0, 42, -39], side: 'own', from: 0.3, hold: 0.45 },
          { bones: FOREL, turn: [-57, -26, -66], side: 'own', from: 0.32, hold: 0.45 },
          { bones: HANDL, turn: [6, 5, -15], side: 'own', from: 0.34, hold: 0.45 },
        ],
      },
    ],
  },
  hurt: { // he goes over as a post does and comes back as one, and his hands do not leave his sleeves for it unless they are struck out of them
    give: 0.9, back: 0.85, pain: 0.8, guard: 0, looks: 0.35, slow: 0.95, clip: 0.25, knock: { far: 0.045, hz: 0.95, damp: 0.5, tilt: 5 },
    light: [{ at: /^(cloak|sleeves)$/, share: 0.5 }],
    own: [
      { over: 1, does: [{ bones: HOOD, turn: [-7, 0, 0], beats: 1.5, hold: 0.1 }, { bones: SLEEVES, turn: [10, 0, 0], beats: 1.5, side: 'own' }] },
      { // the hood is struck half off a face that is not to be seen: a hand is out for the edge of it at once, and he is bowed in under it again
        at: /^(head|hood)$/, not: /^jaw$/, over: 1.7,
        does: [
          { bones: HOOD, turn: [-16, 0, 0], to: 0.45, hold: 0.5 },
          { bones: ARM, turn: [-25, 30, 9], from: 0.05, to: 0.96, hold: 0.56 },
          { bones: FOREARM, turn: [-26, -15, -37], from: 0.06, to: 0.97, hold: 0.56 },
          { bones: PALM, turn: [-17, -11, -15], from: 0.08, to: 0.95, hold: 0.56 },
          { bones: HEAD, turn: [13, 0, 0], from: 0.24, to: 0.98, hold: 0.5 },
          { bones: TRUNK, turn: [4, 0, 0], from: 0.24, to: 0.95, hold: 0.4 },
        ],
      },
      { // in the mouth: his face goes round with it and stays there, and comes back to you as slowly as it does to anything
        at: /^jaw$/, over: 2.3,
        does: [
          { bones: HEAD, turn: [2, -20, 5], to: 0.9, hold: 0.55 },
          { bones: TRUNK, turn: [0, -5, 0], from: 0.02, to: 0.85, hold: 0.45 },
          { bones: JAW, turn: [12, 0, 0], beats: 2, from: 0.3, to: 0.8 },
        ],
      },
      { // the breast: there is the whole of his height to go over by. He leans there, off the upright, and is drawn back to it without bending
        at: /^chest$/, over: 1.7,
        does: [
          { bones: HIPS, turn: [-6, 0, 0], along: true, move: [0, 0, 0], to: 0.9, hold: 0.45 },
          { bones: TRUNK, turn: [-7, 0, 0], along: true, from: 0.01, to: 0.85, hold: 0.45 },
          { bones: HEAD, turn: [12, 0, 0], along: true, from: 0.06, to: 0.9, hold: 0.45 },
          { bones: COLLAR, turn: [0, -6, 3], side: 'pair', from: 0.05, to: 0.9, hold: 0.45 },
          { bones: ARM, turn: [16, 0, 0], from: 0.02, to: 0.88, hold: 0.45 },
          { bones: FOREARM, turn: [12, 0, 0], from: 0.02, to: 0.88, hold: 0.45 },
        ],
      },
      { // the belly, under his folded arms: they are driven into it, and he is bowed over them from the hips, as far as a stiff man can be; his face comes up first
        at: /^hips$/, over: 1.7,
        does: [
          { bones: TRUNK, turn: [11, 0, 0], along: true, to: 0.95, hold: 0.55 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.008, -0.03], along: true, to: 0.9, hold: 0.5 },
          { bones: ARM, turn: [7, 0, 0], side: 'pair', from: 0.03, to: 0.9, hold: 0.5 },
          { bones: HEAD, turn: [7, 0, 0], from: 0.02, to: 0.5, hold: 0.5 },
          { bones: HEAD, turn: [-14, 0, 0], along: true, from: 0.4, to: 1, hold: 0.45 },
        ],
      },
      { // the cloak: there is nothing in it. He looks down at the place, and up
        at: /^cloak$/, over: 1.5,
        does: [
          { bones: HEAD, turn: [12, 6, 0], from: 0.05, to: 0.75, hold: 0.5 },
          { bones: TRUNK, turn: [2, 3, 0], from: 0.05, to: 0.75, hold: 0.4 },
        ],
      },
      { // a sleeve: it is swept aside and the hand with it, and is shaken down straight again
        at: /^sleeves$/, over: 1.5,
        does: [
          { bones: SLEEVES, turn: [14, 0, 10], beats: 2, to: 0.9 },
          { bones: FOREARM, turn: [4, 26, 8], to: 0.5, hold: 0.55 },
          { bones: ARM, turn: [0, 12, 10], to: 0.52, hold: 0.55 },
          { bones: HEAD, turn: [9, 10, 0], from: 0.1, to: 0.8, hold: 0.5 },
        ],
      },
      { // the shoulder: he is turned on his heels by it as a door is; the arm is dropped out of the sleeves and hangs, and he lets it hang, and the hood comes back to you first
        at: /^arm[LR]$/, over: 1.9,
        does: [
          { bones: TRUNK, turn: [0, 13, -4], to: 0.92, hold: 0.55 },
          { bones: HIPS, turn: [0, 8, 0], move: [0, 0, 0], to: 0.92, hold: 0.55 },
          { bones: HEAD, turn: [0, 9, 0], to: 0.36, hold: 0.4 },
          { bones: HEAD, turn: [0, -12, 0], from: 0.26, to: 0.95, hold: 0.5 },
          { bones: ARM, turn: [17, 12, 0], to: 0.96, hold: 0.7 },
          { bones: FOREARM, turn: [26, 28, 10], from: 0.01, to: 0.97, hold: 0.7 },
          { bones: PALM, turn: [10, 0, 0], beats: 2, from: 0.1, to: 0.7 },
        ],
      },
      { // the forearm is beaten out of the other's sleeve, wide open; then it is fetched in and held against him with the whole hand, and he leans upon that side
        at: /^fore[LR]$/, over: 1.9,
        does: [
          { bones: ARM, turn: [3, 30, 20], to: 0.4, hold: 0.55 },
          { bones: FOREARM, turn: [8, 44, 6], to: 0.42, hold: 0.55 },
          { bones: FOREARM, turn: [-26, -12, -10], from: 0.34, to: 0.97, hold: 0.5 },
          { bones: PALM, turn: [16, 0, 0], beats: 3, from: 0.06, to: 0.8 },
          { bones: TRUNK, turn: [3, 6, -9], from: 0.02, to: 0.92, hold: 0.5 },
          { bones: HEAD, turn: [7, 8, 0], from: 0.1, to: 0.85, hold: 0.5 },
        ],
      },
      { // a hand: taken up out of the sleeves and laid flat on his breast, out of your reach
        at: /^hand[LR]$/, over: 2.1,
        does: [
          { bones: ARM, turn: [3, 24, 11], from: 0.04, to: 0.96, hold: 0.55 },
          { bones: FOREARM, turn: [-15, -21, -45], from: 0.02, to: 0.97, hold: 0.55 },
          { bones: PALM, turn: [-4, -14, -11], from: 0.05, to: 0.95, hold: 0.55 },
          { bones: PALM, turn: [0, 0, 12], beats: 4, from: 0.25, to: 0.8 },
          { bones: HEAD, turn: [10, 0, -6], from: 0.08, to: 0.85, hold: 0.5 },
          { bones: TRUNK, turn: [-3, 5, 0], from: 0.02, to: 0.8, hold: 0.4 },
        ],
      },
      { // the thigh: he leans upon the air with the far hand, and the ground bears it up
        at: /^thigh[LR]$/, over: 1.9,
        does: [
          { bones: HIPS, turn: [0, 0, 4], move: [0.03, -0.02, 0], to: 0.9, hold: 0.45 },
          { bones: TRUNK, turn: [3, 0, -9], from: 0.03, to: 0.92, hold: 0.45 },
          { bones: HEAD, turn: [4, 0, 8], from: 0.1, to: 0.9, hold: 0.4 },
          { bones: ARM, turn: [3, 13, -8], side: 'far', from: 0.05, to: 0.94, hold: 0.5 },
          { bones: FOREARM, turn: [-8, 4, -34], side: 'far', from: 0.07, to: 0.95, hold: 0.5 },
          { bones: PALM, turn: [-24, 0, 3], side: 'far', from: 0.08, to: 0.94, hold: 0.5 },
        ],
      },
      { // the shin: the post is knocked at its foot, and it is his head that goes the other way
        at: /^shin[LR]$/, over: 1.6,
        does: [
          { bones: HIPS, turn: [5, 0, 0], move: [-0.02, 0, -0.03], along: true, to: 0.85, hold: 0.4 },
          { bones: TRUNK, turn: [8, 0, 4], along: true, from: 0.02, to: 0.85, hold: 0.4 },
          { bones: HEAD, turn: [-9, 0, 0], from: 0.1, to: 0.9, hold: 0.4 },
        ],
      },
      { // the foot is drawn in under the hem: he stands on the other like a heron, over to that side, and looks down it at the place
        at: /^foot[LR]$/, over: 1.6,
        does: [
          { bones: HIPS, turn: [0, 0, 5], move: [-0.045, 0.004, 0], to: 0.9, hold: 0.5 },
          { bones: TRUNK, turn: [0, 4, 8], from: 0.02, to: 0.9, hold: 0.5 },
          { bones: HEAD, turn: [9, 13, -8], from: 0.05, to: 0.84, hold: 0.55 },
          { bones: HEAD, turn: [-5, 0, 0], from: 0.74, to: 1 },
        ],
      },
    ],
  },
  later: [{ // When it has come to that he is seen to breathe at last, and looks up sooner.
    from: 1,
    breath: { every: 3.6, chest: 2.8, shoulders: 3.2, winded: 1 },
    gaze: { chest: 0.12, yaw: 60, up: 38, down: 34, hz: 1.3 },
  }],
  habits: [
    { // someone speaks behind his shoulder whom he alone hears: the hood goes round to it, and he says a word or two that way
      every: [5, 10], over: 4.2,
      does: [
        { bones: HEAD, turn: [5, 19, 4], side: 'own', hold: 0.6, late: 0.04 },
        { bones: TRUNK, turn: [0, 4, 0], side: 'own', from: 0.05, hold: 0.55 },
        { bones: JAW, turn: [7, 0, 0], side: 'own', beats: 3, from: 0.38, to: 0.66 },
        { bones: HEAD, turn: [4, 0, 0], side: 'own', beats: 1, from: 0.5, to: 0.76 },
      ],
    },
    { // "Must digg deeper": a hand comes out of its sleeve and is held over the ground, and waits for what is under it to answer
      every: [6, 12], over: 4.6, until: 1,
      does: [
        { bones: ARMR, turn: [1, 19, -22], side: 'own', hold: 0.6 },
        { bones: FORER, turn: [-25, 6, -56], side: 'own', from: 0.02, hold: 0.6 },
        { bones: HANDR, turn: [-28, 0, 3], side: 'own', from: 0.04, hold: 0.58 },
        { bones: FORER, turn: [-7, 0, 0], side: 'own', beats: 1, from: 0.35, to: 0.8 },
        { bones: HEAD, turn: [13, -6, 0], side: 'own', from: 0.08, hold: 0.52 },
        { bones: TRUNK, turn: [3, 0, 0], side: 'own', from: 0.08, hold: 0.5 },
      ],
    },
    { // and he draws himself up, by so much as a man does who has remembered how tall he was
      every: [9, 17], over: 3.4,
      does: [
        { bones: TRUNK, turn: [-4, 0, 0], side: 'own', hold: 0.5 },
        { bones: COLLAR, turn: [0, 4, 7], side: 'pair', hold: 0.45 },
        { bones: HEAD, turn: [-5, 0, 0], side: 'own', from: 0.1, hold: 0.5 },
      ],
    },
    { // "To have up y e Legions from Underneath": at the last they are not put back. He goes about with both of them held over it, and it pushes up under the one and the other.
      every: [0.3, 0.8], over: 9, from: 1,
      does: [
        { bones: ARMR, turn: [2, 15, -29], side: 'own', hold: 0.8 },
        { bones: FORER, turn: [-16, -9, -47], side: 'own', hold: 0.8 },
        { bones: HANDR, turn: [-27, -2, -5], side: 'own', hold: 0.8 },
        { bones: ARML, turn: [2, -15, 29], side: 'own', from: 0.03, hold: 0.8 },
        { bones: FOREL, turn: [-16, 9, 47], side: 'own', from: 0.03, hold: 0.8 },
        { bones: HANDL, turn: [-27, 2, 5], side: 'own', from: 0.03, hold: 0.8 },
        { bones: FORER, turn: [-9, 0, 0], side: 'own', beats: 2, from: 0.14, to: 0.74 },
        { bones: FOREL, turn: [-9, 0, 0], side: 'own', beats: 2, from: 0.26, to: 0.9 },
      ],
    },
  ],
};
