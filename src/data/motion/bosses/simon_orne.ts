/**
 * "His failure to grow visibly old began to excite attention": a spare, upright man of the sword, who learnt to stand when it was worn. He shows
 * you no more of himself than his right side, his left fist on his hip, the smallsword low and its point on you; in haste, and when he is in earnest,
 * that left hand goes up behind him as the fencing masters had it. He gives little away: struck, he gives ground, and the point is on its line again
 * before he has his breath. Only for his satchel does he look down.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { cries, MAN } from '../motionKinds';
import { COLLAR, FORE, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion, MotionPose, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const [ARML, FOREL, HANDL] = [/^armL$/, /^foreL$/, /^handL$/];
const [ARMR, FORER, HANDR] = [/^armR$/, /^foreR$/, /^handR$/];

/** Side-on, his eyes on you over his right shoulder. */
const edgewise: MotionStroke[] = [
  { bones: TRUNK, turn: [0, 7, 0], side: 'own' },
  { bones: HEAD, turn: [0, -6, 0], side: 'own' },
];

/** His left hand on his hip, for as long as a loop goes round; `swing`: what that loop swings the arm by, taken off it again. */
const akimbo = (swing = 0): MotionStroke[] => [
  { bones: ARML, turn: [9, -14, 30], side: 'own' },
  { bones: FOREL, turn: [-22, -34, -50], side: 'own' },
  { bones: HANDL, turn: [-11, 11, -4], side: 'own' },
  ...(swing ? [{ bones: ARML, turn: [swing, 0, 0], side: 'own', beats: 1, from: 0.25, to: 1.25 } as const] : []),
];

/** What an act does with the hand is the act's own: what is left under it of how he stood (`HOLD.act`) is taken off again. */
const freed = (hold: number): MotionStroke[] => [...akimbo(), ...edgewise].map(({ bones, turn: [x, y, z] }) => ({ bones, turn: [-0.65 * x, -0.65 * y, -0.65 * z], side: 'own', hold }));

/** What he throws comes out of the satchel on his right hip with his left hand, and all the while the sword is not let fall: its point stays between you, and he steps back behind it. */
const PAST_THE_SWORD: readonly MotionPose[] = [
  { at: 0.5, ahead: -0.028, up: -0.034, lean: -2, turn: -16, tilt: -5, nod: -5, cock: 3, raise: 3, off: 3, reach: 15 },
  { at: 0.84, ahead: -0.01, up: -0.034, lean: 1, turn: -12, off: 4, reach: 12 },
  { at: 1, ahead: 0.018, up: -0.022, lean: 7, turn: 10, tilt: 2, nod: 0, cock: 0, off: 8, reach: -6 },
  { at: 1.6, ahead: 0.034, up: -0.034, lean: 11, turn: 20, tilt: 5, off: 12, reach: -18 },
  { at: 2.3, ahead: -0.02, up: -0.024, lean: 0, turn: -6, tilt: 0, nod: -3, off: 3, reach: 9 },
];

export const MOTION: Motion = {
  ...MAN,
  skin: [{ of: /^shinL/, not: /^(shin|thigh)R/ }, { of: /^shinR/, not: /^(shin|thigh)L/ }], // (its maker hung each shin in part on the other)
  rig: man([0.5, 0.3]),
  steps: { turn: { hips: 0.6, chest: 0.2, feet: 0.62 }, stride: [0.72, 1.32], quick: 0.85 },
  carriage: { hips: 5, chest: 3.5, list: 3, sway: 0.01, bob: 0.008, arms: 8, elbow: 6 },
  breath: { every: 4.4, chest: 2.5, shoulders: 2.8, belly: 0.4, winded: 1 },
  shift: { every: [3, 7], over: 1.1, far: 0.027, list: 3.4, turn: 4 },
  gaze: { chest: 0.1, yaw: 60, up: 38, down: 34, hz: 2.2 },
  casts: {
    much: 1,
    blows: {
      orne_salts: PAST_THE_SWORD,
      orne_fan: PAST_THE_SWORD,
      orne_flasks: [ // these go high: he sinks under them, and is drawn up on his toes after them
        { at: 0.5, ahead: -0.028, up: -0.04, lean: 2, turn: -14, tilt: -5, nod: -5, raise: 2, off: 3, reach: 15 },
        { at: 0.86, ahead: -0.014, up: -0.05, lean: 6, turn: -12, nod: -4, off: 5, reach: 8 },
        { at: 1, ahead: 0.006, up: -0.006, lean: -4, turn: 8, tilt: 3, nod: -6, raise: 6, off: 12, reach: -8 },
        { at: 1.6, ahead: 0.012, up: 0.012, lean: -9, turn: 15, tilt: 5, nod: -9, raise: 8, off: 16, reach: -16 },
        { at: 2.3, ahead: -0.012, up: -0.024, lean: 2, turn: -4, nod: -6, raise: 0, off: 3, reach: 8 },
      ],
      summon: [ // salts strewn as a man sows, low and from the back; then he stands up from it, and has the dead man out of the ground by the way he points
        { at: 0.45, ahead: 0.008, up: -0.05, lean: 10, turn: -10, nod: 5, raise: -2, off: 8, reach: -8 },
        { at: 1, ahead: -0.008, up: -0.006, lean: -4, turn: 4, nod: -3, raise: 4, off: 8, reach: 0 },
        { at: 1.7, ahead: -0.018, up: 0.008, lean: -8, turn: 10, nod: -5, raise: 7, off: 10, reach: 20, shake: 0.6 },
        { at: 2.4, ahead: -0.004, up: -0.018, lean: 3, turn: 2, nod: 2, raise: -2, off: 3, reach: 2 },
      ],
    },
  },
  adds: {
    idle: [{ from: 0, to: 480, round: true, does: [...akimbo(), ...edgewise] }],
    turn: [{ from: 0, to: 46, round: true, does: [...akimbo(), ...edgewise] }],
    walk: [{ from: 0, to: 64, round: true, does: [...akimbo(9), ...edgewise] }],
    run: [{ from: 0, to: 40, round: true, does: [ // a fencer's advance: the left hand is up behind him for a balance, and swings no more than the scale of one
      ...edgewise,
      { bones: ARML, turn: [-18, 34, 54], side: 'own' },
      { bones: FOREL, turn: [-5, 34, 72], side: 'own' },
      { bones: HANDL, turn: [16, -20, -12], side: 'own' },
      { bones: ARML, turn: [0, 0, 11], side: 'own', beats: 2, from: 0.06, to: 1.06 }, // (it sinks as each foot comes down, the elbow first and the wrist last of all)
      { bones: FOREL, turn: [5, 0, 15], side: 'own', beats: 2, from: 0.14, to: 1.14 },
      { bones: HANDL, turn: [0, 0, 18], side: 'own', beats: 2, from: 0.24, to: 1.24 },
    ] }],
    speak: [{ from: 0, to: 48, round: true, does: [ // his words are told off with the point, clipped short, and his chin goes up at each of them
      { bones: HEAD, turn: [-3, 0, 0], side: 'own', beats: 1 },
      { bones: HEAD, turn: [0, 4, 3], side: 'own', beats: 1, from: 0.3, to: 1.3 },
      { bones: TRUNK, turn: [0, 2, 1.4], side: 'own', beats: 1, from: 0.1, to: 1.1 },
      { bones: FORER, turn: [-9, 0, 0], side: 'own', beats: 1, from: -0.05, to: 0.95 },
      { bones: HANDR, turn: [-9, 5, 0], side: 'own', beats: 1, from: 0.06, to: 1.06 },
    ] }],
    arrive: [
      { from: 0, to: 152, does: freed(0.86) },
      { // he reads it off his open palm, line by line, under his breath, and weighs on the one foot and the other as he does
        from: 10, to: 98,
        does: [
          { bones: ARML, turn: [0, 17, -8], side: 'own', hold: 0.6 },
          { bones: FOREL, turn: [-37, -28, -36], side: 'own', from: 0.03, hold: 0.6 },
          { bones: HANDL, turn: [-7, -6, -10], side: 'own', from: 0.05, hold: 0.6 },
          { bones: HEAD, turn: [0, 7, 0], side: 'own', beats: 2, from: 0.12, to: 0.86 },
          { bones: HEAD, turn: [4, 0, 3], side: 'own', from: 0.05, to: 0.9, hold: 0.5 },
          { bones: /^jaw$/, turn: [5, 0, 0], side: 'own', beats: 5, from: 0.18, to: 0.84 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.016, -0.004, 0], side: 'own', beats: 1, to: 0.94 },
          { bones: TRUNK, turn: [1.5, 3, 2.5], side: 'own', beats: 1, from: 0.04 },
          { bones: FORER, turn: [7, 0, 0], side: 'own', from: 0.2, to: 0.9, hold: 0.5 },
        ],
      },
      { // and then, since there is somebody there, the salute: the hilt to his lips, the blade upright; and it is swept down to you
        from: 98, to: 156,
        does: [
          { bones: ARMR, turn: [-27, 17, 24], side: 'own', to: 0.94, hold: 0.34 },
          { bones: FORER, turn: [-48, 18, 22], side: 'own', from: 0.03, to: 0.97, hold: 0.34 },
          { bones: HANDR, turn: [-23, 1, 27], side: 'own', from: 0.05, hold: 0.32 },
          { bones: TRUNK, turn: [-2.5, 0, 0], side: 'own', to: 0.6, hold: 0.4 },
          { bones: TRUNK, turn: [5, 0, 0], side: 'own', from: 0.55, hold: 0.3 },
          { bones: HEAD, turn: [7, 0, 0], side: 'own', from: 0.55, hold: 0.3 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, -0.024], side: 'own', from: 0.5, hold: 0.3 },
          { bones: ARML, turn: [14, 0, 14], side: 'own', from: 0.1, hold: 0.4 },
        ],
      },
    ],
    phase: [
      { from: 0, to: 116, does: freed(0.84) },
      { // down over the satchel: his back goes into it, and the sword is kept up before him
        from: 4, to: 54,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [-0.012, -0.03, -0.012], side: 'own', hold: 0.4 },
          { bones: TRUNK, turn: [3, 0, 2], side: 'own', from: 0.04, hold: 0.4 },
          { bones: ARMR, turn: [-15, 0, -6], side: 'own', from: 0.08, hold: 0.4 },
          { bones: HEAD, turn: [0, 0, 6], side: 'own', beats: 1.5, from: 0.1, to: 0.9 },
        ],
      },
      { // the salts are brought up to his mouth on the open palm, and spoken over; his eyes are on you the whole time
        from: 50, to: 112,
        does: [
          { bones: ARML, turn: [-9, 8, -7], side: 'own', to: 0.94, hold: 0.5 },
          { bones: FOREL, turn: [-49, -46, -47], side: 'own', from: 0.02, to: 0.97, hold: 0.5 },
          { bones: HANDL, turn: [14, 7, -1], side: 'own', from: 0.05, hold: 0.5 },
          { bones: /^jaw$/, turn: [9, 0, 0], side: 'own', beats: 4, from: 0.2, to: 0.82 },
          { bones: HEAD, turn: [5, 0, 5], side: 'own', from: 0.05, hold: 0.5 },
          { bones: TRUNK, turn: [-2.5, -4, 0], side: 'own', hold: 0.5 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, 0.006, -0.018], side: 'own', hold: 0.45 },
          { bones: ARMR, turn: [-9, 0, -16], side: 'own', from: 0.1, hold: 0.45 },
          { bones: FORER, turn: [-12, 0, 0], side: 'own', from: 0.16, hold: 0.45 },
        ],
      },
    ],
    stagger: [{ // put off his feet's line: the sword is beaten wide, and his left hand goes back for the balance he has lost; the blade is home first, and then the man
      from: 1, to: 34,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0.008, -0.024, -0.034], side: 'own', to: 0.95, hold: 0.25 },
        { bones: TRUNK, turn: [-4, -7, 4], side: 'own', to: 0.85, hold: 0.25 },
        { bones: HEAD, turn: [0, 5, -5], side: 'own', from: 0.06, to: 0.85, hold: 0.25 },
        { bones: ARMR, turn: [-6, 0, -34], side: 'own', to: 0.78, hold: 0.25 },
        { bones: FORER, turn: [0, -24, 0], side: 'own', from: 0.03, to: 0.82, hold: 0.25 },
        { bones: ARML, turn: [26, 0, 26], side: 'own', from: 0.06, to: 0.98, hold: 0.25 },
        { bones: FOREL, turn: [-10, 0, 14], side: 'own', from: 0.12, hold: 0.25 },
      ],
    }],
    death: [
      { // "his failure to grow visibly old": all that he put off is come upon him in a breath, and he shakes with it on the hilt like the old man he is
        from: 18, to: 76,
        does: [
          { bones: TRUNK, turn: [0, 0, 3], side: 'own', beats: 5, to: 0.94 },
          { bones: HEAD, turn: [0, 4, 4], side: 'own', beats: 6, from: 0.04 },
          { bones: FORE, turn: [3.5, 0, 0], side: 'own', beats: 7, from: 0.06 },
          { bones: HANDL, turn: [0, 0, 9], side: 'own', beats: 7, from: 0.1 },
        ],
      },
      { // once more the face comes up to you, and goes down
        from: 46, to: 82,
        does: [{ bones: HEAD, turn: [-14, 0, 0], side: 'own', to: 0.85, hold: 0.25 }],
      },
      { from: 56, to: 400, does: [ // the point runs out from under him along the ground, and his hand goes down with the hilt
        { bones: ARMR, turn: [26, 10, -48], side: 'own', hold: 0.84 },
        { bones: FORER, turn: [-42, 14, -44], side: 'own', hold: 0.84 },
        { bones: HANDR, turn: [-10, 8, -7], side: 'own', hold: 0.84 },
      ] },
      { from: 68, to: 400, does: [
        { bones: TRUNK, turn: [6, 0, -3], side: 'own', hold: 0.9 },
        { bones: HEAD, turn: [8, 0, -5], side: 'own', hold: 0.9 },
        { bones: COLLAR, turn: [0, -8, -10], side: 'pair', hold: 0.9 },
      ] },
    ],
    orne_thrust: [
      { // on guard: the left hand up behind his shoulder, the knees given under him
        from: 4, to: 30,
        does: [
          { bones: FOREL, turn: [-20, 16, 72], side: 'own', hold: 0.5 },
          { bones: HANDL, turn: [10, 0, -14], side: 'own', from: 0.08, hold: 0.45 },
          { bones: HEAD, turn: [2, 0, -4], side: 'own', from: 0.1, hold: 0.4 },
        ],
      },
      { // he looks along it at how it went home, takes the point out with a turn of the wrist, and comes back behind it
        from: 44, to: 76,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.014, -0.03], side: 'own', hold: 0.3 },
          { bones: TRUNK, turn: [-4, 0, 0], side: 'own', from: 0.03, to: 0.92, hold: 0.3 },
          { bones: HANDR, turn: [9, -10, -8], side: 'own', from: 0.05, to: 0.6, hold: 0.2 },
          { bones: HEAD, turn: [4, 0, -6], side: 'own', to: 0.7, hold: 0.35 },
          { bones: FOREL, turn: [-20, 16, 60], side: 'own', from: 0.1, hold: 0.3 },
        ],
      },
    ],
    orne_riposte: [{ // the parry is the wrist's and the forearm's; behind it he only sits down a little into his knees
      from: 3, to: 27,
      does: [
        { bones: FOREL, turn: [-20, 16, 66], side: 'own', hold: 0.5 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.022, -0.012], side: 'own', hold: 0.4 },
        { bones: HEAD, turn: [3, 0, 5], side: 'own', from: 0.1, hold: 0.4 },
      ],
    }],
    orne_riposte_3: [
      { // he stays down behind the cut, and it is his eyes that come up first
        from: 38, to: 72,
        does: [
          { bones: HEAD, turn: [-10, 0, 0], side: 'own', to: 0.7, hold: 0.35 },
          { bones: TRUNK, turn: [4, -6, 0], side: 'own', to: 0.66, hold: 0.3 },
          { bones: FORER, turn: [-10, -12, 0], side: 'own', from: 0.1, to: 0.8, hold: 0.3 },
          { bones: ARML, turn: [14, 0, 8], side: 'own', to: 0.66, hold: 0.35 },
          { bones: FOREL, turn: [-10, 0, 34], side: 'own', from: 0.06, to: 0.94, hold: 0.35 },
        ],
      },
    ],
    orne_vanish: [{ from: 2, to: 27, does: [ // he draws himself in behind that arm as into a doorway, the sword last
      { bones: HIPS, turn: [0, 0, 0], move: [0.012, -0.03, -0.01], side: 'own', hold: 0.4 },
      { bones: ARMR, turn: [-6, 20, 6], side: 'own', from: 0.1, hold: 0.45 },
      { bones: FORER, turn: [-14, 16, 0], side: 'own', from: 0.16, hold: 0.45 },
      { bones: TRUNK, turn: [3, -4, 0], side: 'own', hold: 0.4 },
    ] }],
    orne_salts: [{ from: 16, to: 39, does: [ // the one packet: it is carried up behind his ear while the point is straightened at where it is to go
      { bones: ARML, turn: [-34, 26, 34], side: 'own', hold: 0.35 },
      { bones: FOREL, turn: [-14, 20, 50], side: 'own', from: 0.05, hold: 0.35 },
      { bones: ARMR, turn: [-24, 0, 4], side: 'own', hold: 0.5 },
      { bones: FORER, turn: [-10, 0, 0], side: 'own', from: 0.05, hold: 0.5 },
      { bones: TRUNK, turn: [-5, 0, -4], side: 'own', hold: 0.35 },
    ] }, { from: 56, to: 84, does: [ // and he is behind his sword again before they have burst
      { bones: FORER, turn: [-14, 0, 0], side: 'own', hold: 0.35 },
      { bones: TRUNK, turn: [0, 6, 0], side: 'own', hold: 0.35 },
      { bones: HEAD, turn: [-3, -5, 4], side: 'own', from: 0.1, hold: 0.35 },
    ] }],
    orne_fan: [
      { from: 8, to: 43, does: [ // for a whole fan of them he stands shut: the blade laid up across his breast and the handful under that elbow, his chin down behind both
        { bones: ARMR, turn: [-22, 26, 20], side: 'own', hold: 0.6 },
        { bones: FORER, turn: [-34, 10, 34], side: 'own', from: 0.03, hold: 0.6 },
        { bones: HANDR, turn: [-14, 0, 20], side: 'own', from: 0.05, hold: 0.55 },
        { bones: TRUNK, turn: [3, 9, 0], side: 'own', hold: 0.55 },
      ] },
      { from: 20, to: 40, does: [ // the handful is weighed in the closed hand
        { bones: FOREL, turn: [-7, 0, 0], side: 'own', beats: 2 },
        { bones: HEAD, turn: [-6, 0, 5], side: 'own', hold: 0.4 },
      ] },
      { from: 58, to: 90, does: [ // what sticks to his palm is shaken off it
        { bones: HANDL, turn: [20, 0, 0], side: 'own', beats: 3, to: 0.7 },
        { bones: FORER, turn: [-14, 0, 0], side: 'own', from: 0.1, hold: 0.35 },
        { bones: HEAD, turn: [3, 4, 4], side: 'own', to: 0.7, hold: 0.35 },
      ] },
    ],
    orne_flasks: [{ from: 14, to: 45, does: [ // these he has to throw high: he is down in both his knees for it, his face already up where they will go, and the flasks hang behind him in a long arm
      { bones: HIPS, turn: [0, 0, 0], move: [0, -0.06, -0.01], side: 'own', hold: 0.5 },
      { bones: HEAD, turn: [-15, 0, 0], side: 'own', from: 0.04, hold: 0.55 },
      { bones: ARML, turn: [26, 0, 10], side: 'own', from: 0.1, hold: 0.45 },
      { bones: FOREL, turn: [22, 0, 0], side: 'own', from: 0.14, hold: 0.45 },
      { bones: ARMR, turn: [-10, 0, -24], side: 'own', hold: 0.5 },
    ] }, { from: 60, to: 101, does: [ // he follows the third of them up and down again with his eyes
      { bones: HEAD, turn: [-9, 5, 0], side: 'own', to: 0.5, hold: 0.3 },
      { bones: HEAD, turn: [5, 3, 3], side: 'own', from: 0.42, hold: 0.3 },
      { bones: FORER, turn: [-14, 0, 0], side: 'own', from: 0.1, hold: 0.35 },
      { bones: TRUNK, turn: [0, 5, 0], side: 'own', from: 0.1, hold: 0.35 },
    ] }],
    orne_circle: [
      { // the left hand goes up behind him as the point goes down, and is shut on it as the circle closes
        from: 8, to: 78,
        does: [
          { bones: ARML, turn: [-28, 51, 69], side: 'own', hold: 0.45 },
          { bones: FOREL, turn: [-20, 6, 76], side: 'own', from: 0.04, hold: 0.45 },
          { bones: HANDL, turn: [9, -8, -3], side: 'own', from: 0.08, hold: 0.45 },
        ],
      },
      { // and it is drawn on, line by line: the whole of him goes round with the point
        from: 36, to: 74,
        does: [
          { bones: FORER, turn: [0, 15, 0], side: 'own', beats: 2, to: 0.92 },
          { bones: FORER, turn: [-9, 0, 0], side: 'own', beats: 2, from: 0.1 },
          { bones: TRUNK, turn: [0, 4, 3], side: 'own', beats: 1, to: 0.95 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.014, 0, 0], side: 'own', beats: 1, to: 0.95 },
          { bones: /^jaw$/, turn: [7, 0, 0], side: 'own', beats: 4, to: 0.8 },
        ],
      },
    ],
    summon: [{ from: 9, to: 41, does: [ // as at an altar: he strews it bowed, with the blade held upright before his own face
      { bones: ARMR, turn: [-22, 14, 20], side: 'own', hold: 0.6 },
      { bones: FORER, turn: [-46, 16, 20], side: 'own', from: 0.03, hold: 0.6 },
      { bones: HANDR, turn: [-30, 0, 20], side: 'own', from: 0.05, hold: 0.55 },
    ] }, { from: 42, to: 79, does: [ // the last of the salts is shaken out, and he looks along his sword to where it will stand
      { bones: HANDL, turn: [16, 0, 12], side: 'own', beats: 2, to: 0.6 },
      { bones: HEAD, turn: [0, -12, 4], side: 'own', from: 0.1, hold: 0.45 },
      { bones: /^jaw$/, turn: [8, 0, 0], side: 'own', beats: 3, to: 0.75 },
    ] }],
  },
  wields: /^sword$/, // (its point comes to lie on the ground as he goes down, and not in it)
  hurt: { // he gives ground, and that is all he gives. The sword stays between you; beaten aside, it comes back to its line
    give: 0.95, back: 1.2, pain: 0.9, looks: 0.35, clip: 0.45, slow: 0.9, knock: { far: 0.045, hz: 1.7, damp: 1, tilt: 3 },
    own: [
      cries(8, 0.5),
      { // the brow: he has the hat by the brim, his head bowed into that hand, and the sword is held straight out to keep you where you are till he can see
        at: /^head$/, not: /^jaw$/, over: 1.3,
        does: [
          { bones: HEAD, turn: [7, 3, -13], side: 'own', from: 0.1, to: 0.85, hold: 0.45 },
          { bones: TRUNK, turn: [-2, 0, -1.5], side: 'own', from: 0.03, to: 0.8, hold: 0.45 },
          { bones: ARMR, turn: [-20, 6, 0], side: 'own', from: 0.1, to: 0.94, hold: 0.55 },
          { bones: FORER, turn: [-16, 0, 0], side: 'own', from: 0.13, to: 0.97, hold: 0.55 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, -0.03], to: 0.85, hold: 0.4 },
        ],
      },
      { // the mouth: he turns it from you, with the back of his hand to it, and lets the point sink; that, and no more
        at: /^jaw$/, over: 1.3,
        does: [
          { bones: HEAD, turn: [5, -17, -6], from: 0.02, to: 0.55, hold: 0.4 },
          { bones: TRUNK, turn: [0, -6, -2], from: 0.03, to: 0.6, hold: 0.4 },
          { bones: HEAD, turn: [-9, 0, 0], from: 0.5, to: 1, hold: 0.4 },
          { bones: /^jaw$/, turn: [9, 4, 0], side: 'own', beats: 2, from: 0.45, to: 0.95 },
        ],
      },
      { // the breast: he is put back a full pace behind his sword, his arm straightened at you as he goes
        at: /^chest$/, over: 1.4,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.02, -0.045], along: true, to: 0.9, hold: 0.45 },
          { bones: TRUNK, turn: [5, 0, 0], along: true, from: 0.03, to: 0.7, hold: 0.45 },
          { bones: COLLAR, turn: [0, -8, 5], side: 'pair', from: 0.03, to: 0.65, hold: 0.45 },
          { bones: ARMR, turn: [-13, 0, 2], side: 'own', from: 0.12, to: 0.95, hold: 0.45 },
          { bones: FORER, turn: [-10, 6, -8], side: 'own', from: 0.12, to: 0.95, hold: 0.45 },
          { bones: /^(arm|fore)R$/, turn: [-12, 0, 0], side: 'own', along: true, from: 0.08, to: 0.93, hold: 0.45 }, // (from behind, it is the arm that is left behind)
        ],
      },
      { // the belly: it stops him. He is folded over it, and out of the fold the sword looks at you as level as before, and his face over it
        at: /^(hips|coat)$/, over: 1.5,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.055, -0.04], along: true, to: 0.9, hold: 0.45 },
          { bones: TRUNK, turn: [12, 0, 0], along: true, from: 0.02, to: 0.92, hold: 0.45 },
          { bones: HEAD, turn: [-11, 0, 0], from: 0.16, to: 0.97, hold: 0.45 },
          // the sword is thrust out at you only if you are before him: half of it always, half with the blow, and from behind the two are nothing
          { bones: ARMR, turn: [-17, 1, 10], side: 'own', from: 0.06, to: 0.94, hold: 0.45 },
          { bones: FORER, turn: [7, -15, -1], side: 'own', from: 0.08, to: 0.95, hold: 0.45 },
          { bones: HANDR, turn: [-14, 6, 0], side: 'own', from: 0.1, to: 0.96, hold: 0.45 },
          { bones: ARMR, turn: [-17, 1, 10], side: 'own', along: true, from: 0.06, to: 0.94, hold: 0.45 },
          { bones: FORER, turn: [7, -15, -1], side: 'own', along: true, from: 0.08, to: 0.95, hold: 0.45 },
          { bones: HANDR, turn: [-14, 6, 0], side: 'own', along: true, from: 0.1, to: 0.96, hold: 0.45 },
        ],
      },
      { // his satchel: that hip is swung out of your reach, his hand is over the flap, and for once he takes his eyes off you, to look what is broken
        at: /^satchel$/, over: 1.5,
        does: [
          { bones: HIPS, turn: [0, -14, 0], move: [0, -0.012, -0.025], side: 'own', from: 0.02, to: 0.94, hold: 0.5 },
          { bones: TRUNK, turn: [1.5, -9, 4], side: 'own', from: 0.03, to: 0.92, hold: 0.5 },
          { bones: HEAD, turn: [8, -8, 4], side: 'own', from: 0.08, to: 0.74, hold: 0.55 },
          { bones: HEAD, turn: [-6, 4, 0], side: 'own', from: 0.66, to: 1, hold: 0.35 },
          { bones: ARML, turn: [-42, -19, -94], side: 'own', from: 0.06, to: 0.94, hold: 0.56 },
          { bones: FOREL, turn: [21, 31, 84], side: 'own', from: 0.07, to: 0.95, hold: 0.56 },
          { bones: ARMR, turn: [-3, -17, -27], side: 'own', from: 0.05, to: 0.9, hold: 0.5 },
          { bones: FORER, turn: [-40, 21, 6], side: 'own', from: 0.07, to: 0.92, hold: 0.5 },
        ],
      },
      { // the left shoulder is of no use to him in this: he takes it behind him, and stands to you as thin as his blade
        at: /^armL$/, over: 1.5,
        does: [
          { bones: TRUNK, turn: [0, 24, 3], side: 'own', from: 0.02, to: 0.92, hold: 0.5 },
          { bones: HIPS, turn: [0, 18, 0], move: [0, -0.012, -0.018], side: 'own', to: 0.92, hold: 0.45 },
          { bones: HEAD, turn: [0, -32, 0], side: 'own', from: 0.08, to: 0.95, hold: 0.45 },
          { bones: ARMR, turn: [6, -26, -3], side: 'own', from: 0.08, to: 0.95, hold: 0.45 },
          { bones: FORER, turn: [-47, 31, -36], side: 'own', from: 0.1, to: 0.96, hold: 0.45 },
          { bones: HANDR, turn: [1, -15, -30], side: 'own', from: 0.12, to: 0.97, hold: 0.45 },
        ],
      },
      { // the sword arm: it is dead from the shoulder, and the point goes down and drags. He lifts it again with all of his back
        at: /^armR$/, over: 1.8,
        does: [
          { bones: TRUNK, turn: [3, -7, 7], side: 'own', from: 0.02, to: 0.7, hold: 0.5 },
          { bones: ARMR, turn: [22, 0, 6], side: 'own', from: 0.05, to: 0.7, hold: 0.55 },
          { bones: FORER, turn: [26, 0, 0], side: 'own', from: 0.07, to: 0.72, hold: 0.55 },
          { bones: HEAD, turn: [0, 6, -7], side: 'own', from: 0.05, to: 0.75, hold: 0.45 },
          { bones: TRUNK, turn: [-6, 5, -4], side: 'own', from: 0.6, to: 1, hold: 0.3 },
          { bones: ARMR, turn: [-16, 0, -6], side: 'own', from: 0.62, to: 1, hold: 0.3 },
        ],
      },
      { // the left forearm and its hand are taken in to his breast, out of the way of a better one; he leans off from them, and looks at you
        at: /^foreL$/, over: 1.3,
        does: [
          { bones: /^(arm|fore)L$/, turn: [17, 0, 0], side: 'own', along: true, to: 0.3, hold: 0.3 }, // (knocked off his hip first)
          { bones: TRUNK, turn: [3, 6, -4], side: 'own', from: 0.02, to: 0.9, hold: 0.5 },
          { bones: HIPS, turn: [0, 0, 0], move: [-0.012, -0.014, -0.02], side: 'own', to: 0.9, hold: 0.45 },
          { bones: HEAD, turn: [-2, -8, 6], side: 'own', from: 0.08, to: 0.9, hold: 0.45 },
          { bones: FORER, turn: [-20, 0, 0], side: 'own', from: 0.1, to: 0.95, hold: 0.45 },
        ],
      },
      { // the hand is brought up before his face, and the blood shaken off it there like spilt wine; that he does look at, and his point sinks the while
        at: /^handL$/, over: 1.3,
        does: [
          { bones: ARML, turn: [46, 14, 20], side: 'own', to: 0.92, hold: 0.55 },
          { bones: FOREL, turn: [52, 34, 50], side: 'own', from: 0.03, to: 0.94, hold: 0.55 },
          { bones: FOREL, turn: [9, 0, 0], side: 'own', beats: 3, from: 0.2, to: 0.72 },
          { bones: HANDL, turn: [26, 0, 0], side: 'own', beats: 3, from: 0.24, to: 0.78 },
          { bones: TRUNK, turn: [0, 4, 7], side: 'own', from: 0.02, to: 0.9, hold: 0.5 },
          { bones: HEAD, turn: [7, 24, -4], side: 'own', from: 0.1, to: 0.78, hold: 0.5 },
        ],
      },
      { // the forearm behind the hilt: the blade is thrown out wide of you, and brought round and back onto its line
        at: /^foreR$/, over: 1.4,
        does: [
          { bones: ARMR, turn: [-4, -14, -24], side: 'own', from: 0.02, to: 0.6, hold: 0.45 },
          { bones: FORER, turn: [0, -30, -8], side: 'own', from: 0.02, to: 0.62, hold: 0.45 },
          { bones: TRUNK, turn: [0, -6, 4], side: 'own', from: 0.04, to: 0.7, hold: 0.4 },
          { bones: FORER, turn: [-20, 10, 0], side: 'own', from: 0.52, to: 1, hold: 0.35 },
        ],
      },
      { // the hand on the hilt: it all but falls. He hugs it to him, pommel to his breast, and his fingers are set about it again one by one
        at: /^handR$/, over: 1.35,
        does: [
          { bones: /^(arm|fore)R$/, turn: [-9, 0, -13], side: 'own', to: 0.34, hold: 0.3 }, // (flung out first, clear of his coat)
          { bones: ARMR, turn: [-20, -14, 16], side: 'own', from: 0.1, to: 0.92, hold: 0.55 },
          { bones: FORER, turn: [-40, 2, 62], side: 'own', from: 0.1, to: 0.94, hold: 0.55 },
          { bones: HANDR, turn: [14, -38, -16], side: 'own', from: 0.12, to: 0.94, hold: 0.55 },
          { bones: HANDR, turn: [16, 0, 0], side: 'own', beats: 3, from: 0.2, to: 0.86 },
          { bones: TRUNK, turn: [3.5, -6, 0], side: 'own', from: 0.03, to: 0.85, hold: 0.5 },
          { bones: HEAD, turn: [3, -5, 0], side: 'own', from: 0.1, to: 0.7, hold: 0.45 },
        ],
      },
      { // only steel: the wrist gives, and answers
        at: /^sword$/, over: 1,
        does: [
          { bones: FORER, turn: [0, -16, 0], side: 'own', from: 0.02, to: 0.5, hold: 0.3 },
          { bones: HANDR, turn: [14, -20, 0], side: 'own', from: 0.01, to: 0.5, hold: 0.3 },
          { bones: FORER, turn: [-18, 8, 0], side: 'own', from: 0.4, to: 1, hold: 0.35 },
          { bones: HEAD, turn: [0, 0, 5], side: 'own', from: 0.1, to: 0.9, hold: 0.4 },
        ],
      },
      { // the thigh: that leg will not hold him, and the sword is a stick to him while he gets it under him again
        at: /^thigh[LR]$/, over: 1.7,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.014, -0.07, -0.01], to: 0.9, hold: 0.45 },
          { bones: TRUNK, turn: [8, 0, -5], from: 0.03, to: 0.92, hold: 0.45 },
          { bones: HEAD, turn: [-9, 0, 4], from: 0.14, to: 0.97, hold: 0.45 },
          { bones: ARMR, turn: [16, 20, -8], side: 'own', from: 0.06, to: 0.9, hold: 0.5 },
          { bones: FORER, turn: [26, 10, -10], side: 'own', from: 0.08, to: 0.92, hold: 0.5 },
        ],
      },
      { // the shin: what a fencer learns first of all. The leg is slipped back from under the blow, and over it the arm goes out straight at your face
        at: /^shinR$/, over: 1.3,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [-0.01, 0.006, -0.055], to: 0.88, hold: 0.45 },
          { bones: TRUNK, turn: [10, 0, 0], from: 0.02, to: 0.86, hold: 0.45 },
          { bones: HEAD, turn: [-9, 0, 0], from: 0.06, to: 0.9, hold: 0.45 },
          { bones: ARMR, turn: [-55, 22, 13], side: 'own', from: 0.08, to: 0.86, hold: 0.45 },
          { bones: FORER, turn: [6, -27, 4], side: 'own', from: 0.08, to: 0.88, hold: 0.45 },
          { bones: ARML, turn: [24, 0, 20], side: 'own', from: 0.08, to: 0.9, hold: 0.45 },
        ],
      },
      { // the leg behind him he has not thought of guarding: it goes from under him, and he is down by it with his hand on the place and the sword laid across over both
        at: /^shinL$/, over: 1.55,
        does: [
          { bones: HIPS, turn: [0, 8, 6], move: [0.01, -0.075, -0.02], side: 'own', to: 0.9, hold: 0.45 },
          { bones: TRUNK, turn: [17, 10, 6], side: 'own', from: 0.02, to: 0.9, hold: 0.45 },
          { bones: HEAD, turn: [-14, -14, 0], side: 'own', from: 0.1, to: 0.92, hold: 0.45 },
          { bones: ARML, turn: [-6, 0, -22], side: 'own', from: 0.06, to: 0.9, hold: 0.5 },
          { bones: FOREL, turn: [20, 34, 50], side: 'own', from: 0.08, to: 0.92, hold: 0.5 },
          { bones: ARMR, turn: [-18, 16, 14], side: 'own', from: 0.08, to: 0.92, hold: 0.5 },
          { bones: FORER, turn: [-10, 20, 10], side: 'own', from: 0.1, to: 0.94, hold: 0.5 },
        ],
      },
      { // the foot: all his weight is off it at once and on the other, and he stands there like a heron, a hand out to either side of him
        at: /^foot[LR]$/, over: 1.4,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [-0.045, 0.004, -0.01], to: 0.9, hold: 0.45 },
          { bones: TRUNK, turn: [-2, 0, 8], from: 0.03, to: 0.9, hold: 0.45 },
          { bones: HEAD, turn: [7, 5, -6], from: 0.06, to: 0.7, hold: 0.45 },
          { bones: ARMR, turn: [-4, 0, -20], side: 'own', from: 0.05, to: 0.88, hold: 0.4 },
          { bones: FOREL, turn: [-10, 0, 46], side: 'own', from: 0.08, to: 0.92, hold: 0.4 },
        ],
      },
    ],
  },
  later: [{ // "The total wrecking of a house by night": it has come to that, and the gentleman is gone out of it; he sits lower in his knees and breathes through his mouth.
    from: 1,
    breath: { every: 2.9, chest: 4.2, shoulders: 4.8, belly: 0.8, winded: 1 },
    shift: { every: [1.8, 4], over: 0.8, far: 0.032, list: 3.8, turn: 4.6 },
    gaze: { chest: 0.16, yaw: 60, up: 38, down: 34, hz: 3 },
  }],
  habits: [
    { // "Orne formulae and diagrams": the point goes over a small one on the ground before him, by itself
      every: [5, 10], over: 3.2, until: 1,
      does: [
        { bones: ARMR, turn: [9, 10, 0], side: 'own', hold: 0.6 },
        { bones: FORER, turn: [12, 0, 0], side: 'own', from: 0.03, hold: 0.6 },
        { bones: FORER, turn: [0, 13, 0], side: 'own', beats: 2, from: 0.16, to: 0.88 },
        { bones: FORER, turn: [-8, 0, 0], side: 'own', beats: 2, from: 0.25, to: 0.97 },
        { bones: HEAD, turn: [3, 3, 5], side: 'own', from: 0.08, hold: 0.5 },
      ],
    },
    { // he looks at the back of his own hand, for what ought to be there by now and is not
      every: [9, 17], over: 3.6, until: 1,
      does: [
        { bones: ARML, turn: [-46, -86, 0], side: 'own', hold: 0.5 },
        { bones: FOREL, turn: [-11, 49, 55], side: 'own', from: 0.02, hold: 0.52 },
        { bones: HANDL, turn: [3, -21, 6], side: 'own', from: 0.04, hold: 0.5 },
        { bones: FOREL, turn: [0, 0, 20], side: 'own', beats: 1, from: 0.28, to: 0.82 },
        { bones: HEAD, turn: [9, 5, 0], side: 'own', from: 0.08, to: 0.86, hold: 0.5 },
        { bones: TRUNK, turn: [1.5, -3, 0], side: 'own', hold: 0.5 },
      ],
    },
    { // "began to excite attention": a glance over the one shoulder and the other, for who else may be looking on
      every: [7, 14], over: 2.1,
      does: [
        { bones: HEAD, turn: [3, 16, 2], side: 'own', to: 0.5, hold: 0.5 },
        { bones: HEAD, turn: [2, -12, -2], side: 'own', from: 0.48, to: 0.96, hold: 0.45 },
        { bones: TRUNK, turn: [0, 3, 0], side: 'own', from: 0.04, to: 0.55, hold: 0.4 },
      ],
    },
    { // and the shoulder that has carried a sword so many years longer than another man's is eased
      every: [6, 12], over: 1.6,
      does: [
        { bones: /^clavR$/, turn: [0, -12, -13], side: 'own', beats: 1 },
        { bones: HEAD, turn: [0, -3, 9], side: 'own', from: 0.08, hold: 0.35 },
        { bones: TRUNK, turn: [-2, 0, 3], side: 'own', hold: 0.35 },
        { bones: HANDR, turn: [9, 0, 0], side: 'own', beats: 2, from: 0.25 },
      ],
    },
    { // In earnest he does not stand about: down into his knees, and the left hand up behind him.
      every: [0.3, 1], over: 7, from: 1,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.035, -0.012], side: 'own', hold: 0.75 },
        { bones: ARML, turn: [-40, 70, 18], side: 'own', hold: 0.8 },
        { bones: FOREL, turn: [-8, 42, 166], side: 'own', from: 0.02, hold: 0.8 },
        { bones: HANDL, turn: [12, 4, 0], side: 'own', from: 0.04, hold: 0.72 },
        { bones: FORER, turn: [-14, 0, 0], side: 'own', from: 0.03, hold: 0.7 },
        { bones: TRUNK, turn: [1.5, 3, 0], side: 'own', hold: 0.7 },
      ],
    },
  ],
};
