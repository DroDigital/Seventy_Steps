/**
 * "A spare, well-shaped man", "slim, deceptively young-looking", with a "slight stoop": the gentleman of his own portrait, his left hand laid in the
 * breast of his waistcoat as they had themselves painted, whether he stands or walks or is in haste. What he does he does with one forefinger. Nothing
 * hurries that "thin, calm, undistinguished face", and whatever is done to him, his chin is up again before his hand is off the place.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { ARM, COLLAR, FORE, HAND, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion, MotionAdd, MotionPose, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const [ARML, FOREL, HANDL] = [/^armL$/, /^foreL$/, /^handL$/];
const [ARMR, FORER, HANDR] = [/^armR$/, /^foreR$/, /^handR$/];
const FINGER = /^f1R$/;

/** The left hand in the breast of the waistcoat, for as long as a loop goes round; `swing`: what that loop swings the arm by, taken off it again. */
const laid = (swing = 0): MotionStroke[] => [
  { bones: ARML, turn: [-19, -14, -16], side: 'own' },
  { bones: FOREL, turn: [-11, -13, -36], side: 'own' },
  { bones: HANDL, turn: [-7, -21, -8], side: 'own' },
  ...(swing ? [{ bones: /^(arm|fore)L$/, turn: [swing, 0, 0], side: 'own', beats: 1, from: 0.25, to: 1.25 } as const] : []),
];

/** What an act does with that hand is the act's own: it is played over the loop he stands in, and so what is left of that under it (`HOLD.act`) is taken off again. */
const freed = (hold: number): MotionStroke[] => laid().map(({ bones, turn: [x, y, z] }) => ({ bones, turn: [-0.65 * x, -0.65 * y, -0.65 * z], side: 'own', hold }));

/** And in what he sends with the right hand alone it stays where it was, till the throw itself shakes it out: it comes on as the loop's own goes off. */
const kept = (to: number): MotionAdd => ({ from: 0, to, does: laid().map((s) => ({ ...s, hold: 0.42 })) });

/** A throw of the right hand, by a man who keeps the other in his waistcoat: he winds and unwinds about it, and it is no counterweight to him till it is shaken out. */
const ONE_HANDED: readonly MotionPose[] = [
  { at: 0.5, ahead: -0.032, up: -0.028, aside: -0.012, lean: -7, turn: -24, tilt: -6, nod: 3, cock: 5, raise: 4 },
  { at: 0.84, ahead: -0.008, up: -0.03, lean: 0, turn: -11 },
  { at: 1, ahead: 0.02, up: -0.022, aside: 0.004, lean: 8, turn: 12, tilt: 2, nod: 0, cock: 0, off: 4, reach: -4 },
  { at: 2, ahead: 0.034, up: -0.034, aside: 0.012, lean: 13, turn: 24, tilt: 6, nod: 2, cock: -3, raise: -2, off: 14, reach: -22 },
  { at: 2.4, ahead: 0.01, up: -0.01, lean: 3, turn: 7, nod: -4, off: 4, reach: -6 },
];

export const MOTION: Motion = {
  ...MAN,
  rig: man([0, 0.7]),
  steps: { turn: { hips: 0.55, chest: 0.16, feet: 0.62 }, stride: [0.78, 1.25] },
  carriage: { hips: 6, chest: 4.5, list: 3.4, sway: 0.012, bob: 0.01, arms: 15, elbow: 9 },
  breath: { every: 4.6, chest: 2.8, shoulders: 2.4, belly: 0.5, winded: 0.8 },
  shift: { every: [3.5, 7.5], over: 1.6, far: 0.03, list: 4, turn: 4 },
  gaze: { chest: 0.16, yaw: 56, up: 36, down: 34, hz: 1.4 },
  lean: { start: 0.3, pace: 2.4, most: 7 },
  casts: {
    much: 1,
    blows: {
      curwen_salts: ONE_HANDED,
      curwen_echo: ONE_HANDED,
      curwen_lance: [ // he draws the shaft down out of the roof as one hauls on a bell rope: up on his toes to it, and the whole of him down with it
        { at: 0.35, up: -0.012, lean: 3, nod: 3 },
        { at: 0.8, ahead: -0.012, up: 0.016, lean: -9, turn: 10, tilt: -5, nod: -4, raise: 6, off: 14, reach: 14 },
        { at: 1, ahead: 0.006, up: -0.03, lean: 4, turn: 4, raise: 0, off: 10, reach: 0 },
        { at: 2, ahead: 0.03, up: -0.05, lean: 13, turn: 14, tilt: 3, nod: 2, raise: -4, off: 14, reach: -20 },
        { at: 2.45, ahead: 0.012, up: -0.014, lean: 4, turn: 4, nod: -3, off: 4, reach: -6 },
      ],
      curwen_pyre: [ // it is sent down into the floor, and not called up out of it: he rises to it, and comes down after his two forefingers
        { at: 0.6, ahead: -0.01, up: 0.012, lean: -8, nod: -5, raise: 7 },
        { at: 0.88, ahead: -0.01, up: 0.014, lean: -9, nod: -4, raise: 8 },
        { at: 1, ahead: 0.012, up: -0.04, lean: 10, nod: 6, raise: -5 },
        { at: 1.35, ahead: 0.016, up: -0.055, lean: 14, nod: 8, raise: -6, shake: 0.7 },
        { at: 2.2, ahead: 0.01, up: -0.035, lean: 9, nod: 2, raise: -3, shake: 0.4 },
        { at: 2.6, up: -0.006, lean: -2, nod: -5, raise: 2 },
      ],
      curwen_vaults: [ // a stamp: up off the heel, and down with all he weighs; then he hearkens to what it has loosened overhead
        { at: 0.62, ahead: -0.014, up: 0.012, lean: -8, nod: -5, raise: 8, off: 8, reach: 8 },
        { at: 0.86, ahead: -0.014, up: 0.014, lean: -10, nod: -6, raise: 9, off: 12, reach: 10 },
        { at: 1, ahead: 0.016, up: -0.05, lean: 13, nod: 6, raise: -5, off: 6, reach: -6 },
        { at: 1.6, ahead: 0.012, up: -0.03, lean: 6, nod: -8, cock: 6, raise: 2, off: 6, reach: -4 },
        { at: 2.4, up: -0.004, lean: -2, nod: -12, cock: 9 },
      ],
      curwen_invocation: [ // "his deep, hollow voice": it wants no crouch and no thrust. He is drawn up to his height by the words, and is let down by the last of them
        { at: 0.45, up: -0.018, lean: 6, nod: 8, raise: -3 },
        { at: 0.9, ahead: -0.01, up: 0.01, lean: -9, nod: -8, raise: 9 },
        { at: 1, ahead: -0.012, up: 0.014, lean: -11, nod: -10, raise: 11, shake: 0.8 },
        { at: 1.5, ahead: -0.004, up: 0.016, lean: -13, tilt: 3, nod: -12, raise: 12, shake: 1.6 },
        { at: 2, ahead: -0.008, up: 0.016, lean: -12, tilt: -3, nod: -11, raise: 12, shake: 1.6 },
        { at: 2.45, ahead: 0.008, up: -0.03, lean: 9, nod: 9, raise: -5 },
      ],
    },
  },
  adds: {
    idle: [{ from: 0, to: 480, round: true, does: laid() }],
    turn: [{ from: 0, to: 48, round: true, does: laid() }],
    walk: [{ from: 0, to: 68, round: true, does: laid(5) }],
    run: [{ from: 0, to: 42, round: true, does: [ // in haste he is a gentleman yet: less bowed than his clip has him, and holding his coat to
      ...laid(10),
      { bones: TRUNK, turn: [-4, 0, 0], side: 'own' },
      { bones: HEAD, turn: [3, 0, 0], side: 'own' },
    ] }],
    speak: [{ from: 0, to: 64, round: true, does: [ // each word is told off with the forefinger, as loud as it is said, and his head goes down on it
      { bones: HEAD, turn: [3.4, 0, 0], side: 'own', beats: 1 },
      { bones: HEAD, turn: [0, 3.5, 2.4], side: 'own', beats: 1, from: 0.3, to: 1.3 },
      { bones: TRUNK, turn: [1.8, 0, 0], side: 'own', beats: 1, from: -0.06, to: 0.94 },
      { bones: ARMR, turn: [-27, -8, 4], side: 'own' },
      { bones: FORER, turn: [-24, -13, -12], side: 'own' },
      { bones: FORER, turn: [5, 0, 0], side: 'own', beats: 1, from: 0.1, to: 1.1 },
    ] }],
    arrive: [
      { from: 0, to: 150, does: freed(0.84) },
      { // bowed over his table he is at work: he reads along it, weighs something out with the right hand, and goes back to the line
        from: 12, to: 74,
        does: [
          { bones: HEAD, turn: [0, 9, 0], side: 'own', beats: 1.5, from: 0.05, to: 0.95 },
          { bones: HEAD, turn: [4, 0, 0], side: 'own', beats: 2, from: 0.1, to: 0.9 },
          { bones: TRUNK, turn: [1.5, 3, 2], side: 'own', beats: 1, to: 0.96 },
          { bones: ARMR, turn: [-15, 8, 0], side: 'own', from: 0.1, to: 0.72, hold: 0.3 },
          { bones: FORER, turn: [-26, 0, 0], side: 'own', from: 0.14, to: 0.76, hold: 0.3 },
          { bones: HANDR, turn: [16, 0, 0], side: 'own', beats: 3, from: 0.2, to: 0.76 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.018, -0.008, 0], side: 'own', beats: 1 },
        ],
      },
      { // he has heard you: his face comes round first, and the rest of him when it has seen who it is
        from: 62, to: 108,
        does: [
          { bones: HEAD, turn: [-3, -9, 0], side: 'own', to: 0.62, hold: 0.35 },
          { bones: TRUNK, turn: [2, 5, 0], side: 'own', to: 0.6, hold: 0.3 },
          { bones: TRUNK, turn: [-3, 0, 0], side: 'own', from: 0.5, hold: 0.3 },
        ],
      },
      { // both forefingers up, and each draws its own part of the sign
        from: 100, to: 150,
        does: [
          { bones: FORER, turn: [8, 7, 0], side: 'own', beats: 2, to: 0.92 },
          { bones: FOREL, turn: [-8, 7, 0], side: 'own', beats: 2, from: 0.08 },
          { bones: HANDR, turn: [0, 10, 9], side: 'own', beats: 2, from: 0.1 },
          { bones: HANDL, turn: [0, 10, -9], side: 'own', beats: 2, from: 0.14 },
          { bones: HEAD, turn: [3, 0, 4], side: 'own', hold: 0.5 },
          { bones: TRUNK, turn: [-2.5, 0, 0], side: 'own', hold: 0.5 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, 0.006, -0.012], side: 'own', hold: 0.5 },
        ],
      },
    ],
    phase: [
      { from: 0, to: 120, does: freed(0.8) },
      { // the two forefingers together, and he looks down at them as they are parted: it costs him something
        from: 4, to: 46,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.024, 0.008], side: 'own', hold: 0.35 },
          { bones: TRUNK, turn: [4.5, 0, 0], side: 'own', to: 0.95, hold: 0.35 },
          { bones: HEAD, turn: [4, 0, 0], side: 'own', from: 0.05, to: 0.9, hold: 0.35 },
          { bones: COLLAR, turn: [0, -7, 0], side: 'pair', to: 0.9, hold: 0.3 },
        ],
      },
      { // drawn apart and up, one hand and then the other, his back straining after them to the roof the shaft of light came from
        from: 34, to: 108,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0, 0.01, 0.014], side: 'own', to: 0.95, hold: 0.45 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.014, 0, 0], side: 'own', beats: 1, from: 0.05 },
          { bones: TRUNK, turn: [-6, 0, 0], side: 'own', hold: 0.5 },
          { bones: TRUNK, turn: [0, 4, 4], side: 'own', beats: 1, from: 0.08, to: 0.95 },
          { bones: HEAD, turn: [-5, 0, 0], side: 'own', from: 0.06, hold: 0.5 },
          { bones: ARMR, turn: [0, 0, -17], side: 'own', from: 0.02, to: 0.72, hold: 0.3 },
          { bones: FORER, turn: [0, 0, 7], side: 'own', beats: 3, from: 0.1, to: 0.94 },
          { bones: ARML, turn: [0, 0, 17], side: 'own', from: 0.22, to: 0.98, hold: 0.3 },
          { bones: FOREL, turn: [0, 0, 7], side: 'own', beats: 3, from: 0.16, to: 0.98 },
        ],
      },
    ],
    stagger: [{ // put out of his stoop and back on his heels, his right hand up before him; and the left is out of the waistcoat at last, and has to look for its place again
      from: 1, to: 34,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.022, -0.035], side: 'own', to: 0.95, hold: 0.25 },
        { bones: TRUNK, turn: [-5, -4, -3], side: 'own', to: 0.8, hold: 0.25 },
        { bones: HEAD, turn: [-4, 0, 7], side: 'own', from: 0.08, to: 0.85, hold: 0.25 },
        { bones: ARMR, turn: [-16, 0, -14], side: 'own', from: 0.05, to: 0.9, hold: 0.3 },
        { bones: ARML, turn: [10, 8, 28], side: 'own', from: 0.08, to: 0.98, hold: 0.25 },
        { bones: FOREL, turn: [-14, 6, 20], side: 'own', from: 0.14, hold: 0.25 },
      ],
    }],
    death: [
      { // it is his own formula, said back to him: the forefingers are up to stay it, and will not make the sign
        from: 4, to: 40,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0, 0.008, -0.022], side: 'own', hold: 0.4 },
          { bones: TRUNK, turn: [-5, 0, 0], side: 'own', hold: 0.45 },
          { bones: HEAD, turn: [-6, 0, 6], side: 'own', from: 0.08, hold: 0.45 },
          { bones: FORER, turn: [8, 9, 0], side: 'own', beats: 3, from: 0.06, to: 0.95 },
          { bones: FOREL, turn: [-8, 9, 0], side: 'own', beats: 3, from: 0.14 },
          { bones: HAND, turn: [0, 0, 12], side: 'pair', beats: 4, from: 0.1 },
        ],
      },
      { // down on his knee he looks at you once more, and what holds his head up is gone
        from: 50, to: 84,
        does: [
          { bones: HEAD, turn: [-13, 4, 5], side: 'own', to: 0.75, hold: 0.3 },
          { bones: TRUNK, turn: [-4, 0, 0], side: 'own', to: 0.7, hold: 0.25 },
        ],
      },
      { from: 72, to: 400, does: [ // and he falls in upon himself
        { bones: HEAD, turn: [9, 0, 6], side: 'own', hold: 0.9 },
        { bones: TRUNK, turn: [5, 0, 3], side: 'own', hold: 0.88 },
        { bones: COLLAR, turn: [0, -8, -8], side: 'pair', hold: 0.88 },
      ] },
    ],
    curwen_formula: [
      { // "a series of cabbalistic motions with his forefingers"
        from: 6, to: 42,
        does: [
          { bones: FORER, turn: [10, 9, 0], side: 'own', beats: 2, to: 0.94 },
          { bones: HANDR, turn: [0, 12, 8], side: 'own', beats: 2, from: 0.08 },
          { bones: FOREL, turn: [-10, 9, 0], side: 'own', beats: 2, from: 0.06, to: 0.98 },
          { bones: HANDL, turn: [0, 12, -8], side: 'own', beats: 2, from: 0.14 },
          { bones: HEAD, turn: [4, 0, 4], side: 'own', hold: 0.4 },
        ],
      },
      { // and he draws himself up to see it go
        from: 52, to: 89,
        does: [
          { bones: TRUNK, turn: [-3, 3, 0], side: 'own', hold: 0.3 },
          { bones: HEAD, turn: [-4, 0, -4], side: 'own', from: 0.08, hold: 0.35 },
          { bones: ARMR, turn: [7, 0, 0], side: 'own', to: 0.8 },
          { bones: ARML, turn: [12, 0, 0], side: 'own', from: 0.12, to: 0.9 },
        ],
      },
    ],
    curwen_salts: [
      kept(66),
      { // a flask out of the coat, held up a moment to see what is in it
        from: 6, to: 36,
        does: [
          { bones: HEAD, turn: [3, -7, -5], side: 'own', hold: 0.4 },
          { bones: HANDR, turn: [0, 0, 16], side: 'own', beats: 2, from: 0.35, to: 0.95 },
        ],
      },
      { // and his fingers are wiped
        from: 56, to: 100,
        does: [
          { bones: HANDR, turn: [18, 0, 0], side: 'own', beats: 3, from: 0.05, to: 0.8 },
          { bones: HEAD, turn: [5, -4, 0], side: 'own', to: 0.7, hold: 0.3 },
          { bones: HEAD, turn: [-4, 0, 0], side: 'own', from: 0.6, hold: 0.3 },
        ],
      },
    ],
    curwen_echo: [kept(60), { from: 8, to: 36, does: [ // the circle is drawn with the whole arm, and his weight goes round under it
      { bones: HIPS, turn: [0, 0, 0], move: [0.018, 0, 0], side: 'own', beats: 1 },
      { bones: TRUNK, turn: [0, 0, 5], side: 'own', beats: 1 },
      { bones: HANDR, turn: [0, 0, 20], side: 'own', beats: 1, from: 0.08 },
    ] }],
    curwen_lance: [{ from: 14, to: 46, does: [ // the arm is not held up, it takes hold of something there
      { bones: ARMR, turn: [0, 0, 9], side: 'own', beats: 1.5, to: 0.95 },
      { bones: FORER, turn: [0, 0, 12], side: 'own', beats: 2, from: 0.05 },
      { bones: HANDR, turn: [16, 0, 0], side: 'own', beats: 2, from: 0.1 },
      { bones: HEAD, turn: [-6, 0, 5], side: 'own', hold: 0.5 },
      { bones: ARML, turn: [-8, 0, 20], side: 'own', from: 0.1, hold: 0.4 },
      { bones: FOREL, turn: [-20, 0, 0], side: 'own', from: 0.16, hold: 0.4 },
    ] }],
    curwen_fan: [{ from: 6, to: 42, does: [ // the one hand is kept back for the second fan, and will not wait: its forefinger goes over the sign by itself while his eyes are on the other
      { bones: FOREL, turn: [9, 0, 8], side: 'own', beats: 2, from: 0.1, to: 0.98 },
      { bones: HANDL, turn: [0, 10, 14], side: 'own', beats: 3, from: 0.12, to: 0.98 },
      { bones: ARML, turn: [0, 0, 7], side: 'own', beats: 1, from: 0.06, to: 0.96 },
      { bones: HIPS, turn: [0, 0, 0], move: [0.016, -0.008, 0], side: 'own', hold: 0.4 },
      { bones: HEAD, turn: [2, -4, -5], side: 'own', from: 0.04, hold: 0.45 },
    ] }],
    curwen_scythe: [
      { // the shaft is broken over his breast as a man breaks a stick: he bows to it, it resists, and it goes
        from: 6, to: 44,
        does: [
          { bones: TRUNK, turn: [6, 0, 0], side: 'own', to: 0.82, hold: 0.45 },
          { bones: HEAD, turn: [6, 0, 5], side: 'own', from: 0.04, to: 0.84, hold: 0.4 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, 0], side: 'own', to: 0.84, hold: 0.4 },
          { bones: COLLAR, turn: [0, -6, 8], side: 'pair', to: 0.8, hold: 0.4 },
          { bones: FORE, turn: [0, 0, 7], side: 'pair', beats: 4, from: 0.14, to: 0.74 },
        ],
      },
      { // and the two ends of it are let fall, the one and then the other
        from: 96, to: 134,
        does: [
          { bones: TRUNK, turn: [5, -3, 0], side: 'own', to: 0.75, hold: 0.3 },
          { bones: HEAD, turn: [6, 0, -4], side: 'own', from: 0.05, to: 0.7, hold: 0.3 },
          { bones: HEAD, turn: [-5, 0, 0], side: 'own', from: 0.6, hold: 0.3 },
          { bones: ARML, turn: [14, 0, 0], side: 'own', to: 0.6, hold: 0.2 },
          { bones: ARMR, turn: [14, 0, 0], side: 'own', from: 0.25, to: 0.85, hold: 0.2 },
        ],
      },
    ],
    curwen_pyre: [{ from: 44, to: 92, does: [ // it is held down there with both forefingers, first the one side of it and then the other
      { bones: ARMR, turn: [-9, 0, 0], side: 'own', beats: 1.5, to: 0.9 },
      { bones: ARML, turn: [9, 0, 0], side: 'own', beats: 1.5, from: 0.05, to: 0.95 },
      { bones: TRUNK, turn: [0, 5, 3], side: 'own', beats: 1.5, to: 0.94 },
      { bones: HEAD, turn: [0, -7, 0], side: 'own', beats: 1.5, from: 0.06 },
    ] }],
    curwen_invocation: [{ from: 22, to: 74, does: [ // the hands shake with it, and the one is dragged down before the other
      { bones: ARMR, turn: [0, 0, 7], side: 'own', beats: 3, to: 0.95 },
      { bones: ARML, turn: [0, 0, 7], side: 'own', beats: 3, from: 0.06 },
      { bones: HAND, turn: [0, 0, 13], side: 'pair', beats: 5, from: 0.05 },
      { bones: ARMR, turn: [-14, 0, -14], side: 'own', from: 0.5, hold: 0.25 },
      { bones: HEAD, turn: [0, 0, 7], side: 'own', beats: 1, from: 0.1 },
    ] }],
    curwen_dust: [{ from: 42, to: 81, does: [ // he comes up out of it a joint at a time, his face last
      { bones: HEAD, turn: [9, 0, 0], side: 'own', to: 0.6, hold: 0.35 },
      { bones: HEAD, turn: [-5, 0, 4], side: 'own', from: 0.55, hold: 0.3 },
      { bones: TRUNK, turn: [5, 0, 0], side: 'own', to: 0.65, hold: 0.3 },
    ] }],
    summon: [{ from: 44, to: 80, does: [ // he waits on what comes, with his head laid to one side
      { bones: HEAD, turn: [-3, 5, 8], side: 'own', hold: 0.45 },
      { bones: FORER, turn: [7, 6, 0], side: 'own', beats: 2 },
      { bones: TRUNK, turn: [-2, 4, 0], side: 'own', hold: 0.4 },
    ] }],
  },
  hurt: { // a gentleman run through: he doubles over it, and his chin is up again before his hand is off the place
    give: 1.05, pain: 1.15, looks: 0.5, clip: 0.6, slow: 1.05, knock: { far: 0.055, hz: 1.35, damp: 0.8, tilt: 3 },
    own: [
      cries(9, 0.6),
      { // the brow with the pit in it: he is bowed under his own hand while he feels for the blood, and it is his eyes that come up from under it
        at: /^head$/, over: 1.7,
        does: [
          { bones: HEAD, turn: [4, 6, -2], from: 0.03, to: 0.7, hold: 0.4 },
          { bones: TRUNK, turn: [4, 4, -2], from: 0.04, to: 0.75, hold: 0.35 },
          { bones: HIPS, turn: [0, 0, 0], move: [-0.02, -0.012, -0.02], to: 0.75, hold: 0.35 },
          { bones: HEAD, turn: [-6, 0, -3], from: 0.6, to: 1, hold: 0.35 },
        ],
      },
      { // a blow in the mouth is an insult: his face goes with it, stays there a moment, and is brought back with the jaw worked under it
        at: /^jaw$/, over: 1.8,
        does: [
          { bones: HEAD, turn: [-5, -15, 3], from: 0.02, to: 0.6, hold: 0.5 },
          { bones: TRUNK, turn: [-2, -5, 0], from: 0.03, to: 0.62, hold: 0.4 },
          { bones: /^jaw$/, turn: [12, 6, 0], beats: 2, from: 0.4, to: 0.95 },
          { bones: HEAD, turn: [-6, 4, 0], from: 0.6, to: 1, hold: 0.4 },
        ],
      },
      { // the breast: the breath goes, he stands bowed upon it, coughs, and draws himself up
        at: /^chest$/, over: 1.7,
        does: [
          { bones: TRUNK, turn: [6, 0, 0], along: true, from: 0.03, to: 0.62, hold: 0.4 },
          { bones: HEAD, turn: [6, 0, 0], along: true, from: 0.05, to: 0.6, hold: 0.4 },
          { bones: TRUNK, turn: [3.5, 0, 0], beats: 2, from: 0.25, to: 0.62 },
          { bones: COLLAR, turn: [0, -9, 5], side: 'pair', from: 0.03, to: 0.6, hold: 0.4 },
          { bones: TRUNK, turn: [-4, 0, 0], from: 0.58, to: 1, hold: 0.35 },
          { bones: HEAD, turn: [-6, 0, 0], from: 0.56, to: 1, hold: 0.35 },
        ],
      },
      { // the belly: it folds him in two, and he is some time over it; the face comes up first, and looks at you from down there
        at: /^(hips|coat)$/, over: 1.8,
        does: [
          { bones: TRUNK, turn: [14, 0, 0], along: true, from: 0.02, to: 0.92, hold: 0.42 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.05, -0.035], along: true, to: 0.9, hold: 0.4 },
          { bones: HEAD, turn: [7, 0, 0], along: true, from: 0.03, to: 0.5, hold: 0.35 },
          { bones: HEAD, turn: [-15, 0, 0], from: 0.36, to: 1, hold: 0.4 },
        ],
      },
      { // the shoulder is taken out of your way, and the other put before you: he stands to you edgewise, as to a pistol
        at: /^arm[LR]$/, over: 1.6,
        does: [
          { bones: TRUNK, turn: [2, 11, -3], from: 0.02, to: 0.9, hold: 0.45 },
          { bones: HIPS, turn: [0, 12, 0], move: [-0.015, -0.012, -0.012], from: 0.02, to: 0.92, hold: 0.45 },
          { bones: HEAD, turn: [0, -13, 0], from: 0.3, to: 0.95, hold: 0.4 },
          { bones: HEAD, turn: [-4, 0, 0], from: 0.55, to: 1 },
        ],
      },
      { // the forearm is folded up against his breast, and he bows over it
        at: /^fore[LR]$/, over: 1.5,
        does: [
          { bones: ARM, turn: [-14, 0, -5], from: 0.05, to: 0.85, hold: 0.45 },
          { bones: FORE, turn: [-46, 0, 0], from: 0.05, to: 0.88, hold: 0.45 },
          { bones: TRUNK, turn: [7, 5, -5], from: 0.03, to: 0.85, hold: 0.4 },
          { bones: HEAD, turn: [-7, 0, 0], from: 0.55, to: 1, hold: 0.3 },
        ],
      },
      { // the hand that draws the signs is the one thing he fears for: snatched in to him, then held up before his eyes, and the forefinger tried
        at: /^handR$/, over: 2.1,
        does: [
          { bones: ARM, turn: [-48, 0, -8], from: 0.05, to: 0.96, hold: 0.56 },
          { bones: FORE, turn: [-34, -12, -24], from: 0.03, to: 0.97, hold: 0.58 },
          { bones: HAND, turn: [-10, -14, -12], from: 0.05, to: 0.96, hold: 0.56 },
          { bones: /^f1R$/, turn: [34, 0, 0], side: 'own', beats: 3, from: 0.42, to: 0.92 },
          { bones: FORE, turn: [9, 0, 9], side: 'far', from: 0.1, to: 0.96, hold: 0.5 },
          { bones: TRUNK, turn: [-3, 5, 0], from: 0.02, to: 0.85, hold: 0.4 },
          { bones: HEAD, turn: [4, 4, -5], from: 0.12, to: 0.93, hold: 0.55 },
        ],
      },
      { // the other is only a hand to him: it is shaken once, looked at on both its sides, and put back where it was
        at: /^handL$/, over: 1.8,
        does: [
          { bones: ARM, turn: [-32, 2, -6], from: 0.04, to: 0.8, hold: 0.45 },
          { bones: FORE, turn: [8, -8, -8], from: 0.03, to: 0.82, hold: 0.45 },
          { bones: HAND, turn: [22, 0, 0], beats: 2, from: 0.02, to: 0.36 },
          { bones: HAND, turn: [0, 0, 46], beats: 1, from: 0.34, to: 0.84 },
          { bones: TRUNK, turn: [-2, 5, 3], from: 0.02, to: 0.75, hold: 0.4 },
          { bones: HEAD, turn: [2, -3, 5], from: 0.12, to: 0.8, hold: 0.45 },
        ],
      },
      { // the thigh: that knee goes nearly to the floor, and he comes up off it by his hand
        at: /^thigh[LR]$/, over: 1.7,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.022, -0.085, -0.008], to: 0.9, hold: 0.35 },
          { bones: TRUNK, turn: [9, 0, -7], from: 0.03, to: 0.92, hold: 0.35 },
          { bones: HEAD, turn: [-8, 0, 5], from: 0.35, to: 1, hold: 0.35 },
          { bones: ARM, turn: [0, 0, -20], side: 'far', from: 0.05, to: 0.85, hold: 0.3 },
        ],
      },
      { // the shin: he starts back off that leg, very upright, like a man who has met a footstool in the dark
        at: /^shin[LR]$/, over: 1.4,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [-0.035, 0.004, -0.045], to: 0.88, hold: 0.35 },
          { bones: TRUNK, turn: [-7, 0, 3], from: 0.03, to: 0.88, hold: 0.35 },
          { bones: HEAD, turn: [10, 6, 0], from: 0.05, to: 0.7, hold: 0.4 },
          { bones: ARM, turn: [-8, 0, 3], side: 'pair', from: 0.04, to: 0.85, hold: 0.3 },
          { bones: HEAD, turn: [-5, 0, 0], from: 0.6, to: 1 },
        ],
      },
      { // the foot: it is drawn behind the other, and he looks down his nose at his shoe
        at: /^foot[LR]$/, over: 1.5,
        does: [
          { bones: HIPS, turn: [0, -9, 0], move: [-0.04, -0.012, 0], to: 0.9, hold: 0.4 },
          { bones: TRUNK, turn: [3, 6, -5], from: 0.03, to: 0.9, hold: 0.4 },
          { bones: HEAD, turn: [11, 10, -3], from: 0.08, to: 0.8, hold: 0.5 },
          { bones: HEAD, turn: [-5, 0, 0], from: 0.72, to: 1 },
        ],
      },
    ],
  },
  later: [{ // The third time he is in earnest: the face is as it was, and it is the breath and the eyes that say what it costs him.
    from: 2,
    breath: { every: 3.1, chest: 4.4, shoulders: 4.6, belly: 0.9, winded: 0.9 },
    shift: { every: [2.2, 4.6], over: 1.1, far: 0.03, list: 4.4, turn: 4.4 },
    gaze: { chest: 0.24, yaw: 60, up: 36, down: 34, hz: 2.3 },
  }],
  habits: [ // The forefinger goes over a sign, low down, as another man would hum. His neckcloth is set to rights. He looks you over from a little further off. And something answers under the floor, and he hearkens to it.
    {
      every: [4, 8], over: 3,
      does: [
        { bones: ARMR, turn: [-20, 13, 3], side: 'own', hold: 0.55 },
        { bones: FORER, turn: [-38, -8, -20], side: 'own', from: 0.03, hold: 0.55 },
        { bones: FORER, turn: [9, 0, 0], side: 'own', beats: 2, from: 0.2, to: 0.84 },
        { bones: FORER, turn: [0, 12, 0], side: 'own', beats: 2, from: 0.28, to: 0.92 },
        { bones: FINGER, turn: [-16, 0, 0], side: 'own', from: 0.1, hold: 0.6 },
        { bones: HEAD, turn: [4, -3, -3], side: 'own', from: 0.08, hold: 0.5 },
      ],
    },
    {
      every: [8, 15], over: 2.3,
      does: [
        { bones: ARMR, turn: [-54, 24, 8], side: 'own', hold: 0.4 },
        { bones: FORER, turn: [4, 49, 47], side: 'own', from: 0.02, hold: 0.42 },
        { bones: HANDR, turn: [0, 14, 0], side: 'own', beats: 2, from: 0.25, to: 0.8 },
        { bones: HEAD, turn: [-6, 0, 0], side: 'own', from: 0.12, hold: 0.45 },
        { bones: HEAD, turn: [0, 5, 0], side: 'own', beats: 1, from: 0.25, to: 0.85 },
      ],
    },
    {
      every: [6, 12], over: 2.8,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0.012, 0.004, -0.02], hold: 0.5 },
        { bones: TRUNK, turn: [-3.5, 3, 0], from: 0.03, hold: 0.5 },
        { bones: HEAD, turn: [-4, -3, 5], from: 0.08, hold: 0.5 },
      ],
    },
    {
      every: [9, 17], over: 2.6,
      does: [
        { bones: HEAD, turn: [9, 11, 7], hold: 0.5, late: 0.04 },
        { bones: TRUNK, turn: [3, 4, -2], from: 0.06, hold: 0.45 },
        { bones: ARMR, turn: [-6, 0, -10], side: 'own', from: 0.08, hold: 0.45 },
      ],
    },
  ],
};
