/**
 * "Haven't you seen old Ephraim's soul glaring out of that she-devil's eyes": an old man's will that wears a young woman as it would a coat
 * cut for another. She stands straight and still, and his habits are in her: her right hand strokes a beard that is not there, and comes off
 * the breast empty; her left is still her own, and has to be taken down. Once the exchange is made he stoops in her, and enjoys it.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MAN } from '../motionKinds';
import { COLLAR, HEAD, man, TRUNK } from '../motionRigs';
import { shaped } from '../motionShapes';
import type { Motion, MotionHurt, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const NECK = /^neck$/;
const SKULL = /^head$/;
const JAW = /^jaw$/;
const CLAVL = /^clavL$/;
const CLAVR = /^clavR$/;
const ARML = /^armL$/;
const ARMR = /^armR$/;
const FOREL = /^foreL$/;
const FORER = /^foreR$/;
const HANDL = /^handL$/;
const HANDR = /^handR$/;

type Turn = readonly [number, number, number];
type Times = Pick<MotionStroke, 'from' | 'to' | 'hold'>;

/** One arm of hers brought somewhere (upper arm, forearm, hand): from the shoulder outward, each a little after the one that bears it. */
const reach = (side: 'L' | 'R', [arm, fore, hand]: readonly [Turn, Turn, Turn], { from = 0, to = 1, hold = 0.4 }: Times): MotionStroke[] => {
  const late = 0.03 * (to - from);
  return [
    { bones: side === 'L' ? ARML : ARMR, turn: arm, side: 'own', from, to, hold },
    { bones: side === 'L' ? FOREL : FORER, turn: fore, side: 'own', from: from + late, to, hold },
    { bones: side === 'L' ? HANDL : HANDR, turn: hand, side: 'own', from: from + 2 * late, to, hold },
  ];
};

/** One thing of several done one after the other, in its own share of the time. */
const part = (from: number, to: number, does: readonly MotionStroke[]): MotionStroke[] =>
  does.map((stroke) => ({ ...stroke, from: from + (to - from) * (stroke.from ?? 0), to: from + (to - from) * (stroke.to ?? 1) }));

/** And stays there as long as a loop goes round. */
const keeps = (side: 'L' | 'R', [arm, fore, hand]: readonly [Turn, Turn, Turn]): MotionStroke[] => [
  { bones: side === 'L' ? ARML : ARMR, turn: arm, side: 'own' },
  { bones: side === 'L' ? FOREL : FORER, turn: fore, side: 'own' },
  { bones: side === 'L' ? HANDL : HANDR, turn: hand, side: 'own' },
];

/** His own face comes up in hers ("she looked fiendishly like him at times"); less than nought: hers comes back from under it. */
const his = (much: number, times: Times): MotionStroke => shaped({ brow: much, glare: much, mouth: much, gaunt: much }, times);

/** The hand goes up to a chin and strokes down the breast, where his beard was: "the unkempt beard that never turned white". */
const STROKES_BEARD: readonly MotionStroke[] = [
  ...reach('R', [[-25, 11, 9], [-28, 42, 73], [-1, 29, -3]], { to: 1, hold: 0.64 }),
  ...reach('R', [[-42, -1, 5], [-1, 47, -30], [-1, -14, 0]], { from: 0.01, to: 0.33, hold: 0.15 }),
  ...reach('R', [[-40, -1, 5], [-1, 44, -28], [-1, -14, 0]], { from: 0.32, to: 0.6, hold: 0.1 }),
  { bones: HEAD, turn: [-3, 2, 3], side: 'own', from: 0.04, to: 0.58, hold: 0.5 },
];

/** And there is nothing in it: he looks at the palm. */
const EMPTY: readonly MotionStroke[] = [
  ...reach('R', [[-13, -19, 3], [-10, -14, -5], [-14, 2, 13]], { from: 0.58, to: 1, hold: 0.45 }),
  { bones: HEAD, turn: [7, -3, 4], side: 'own', from: 0.62, to: 0.97, hold: 0.45 },
  his(0.8, { from: 0.62, to: 1, hold: 0.5 }),
];

/** "She was always stronger than I thought": her left hand has let go of the coat and crept to her own throat; his right takes it by the wrist and puts it back. */
const HER_HAND: readonly MotionStroke[] = [
  ...reach('L', [[-37, -13, -14], [-7, -43, -19], [-9, 12, 12]], { to: 0.64, hold: 0.45 }),
  { bones: HEAD, turn: [-5, -3, -4], side: 'own', from: 0.08, to: 0.42, hold: 0.4 },
  { bones: HEAD, turn: [9, 7, 3], side: 'own', from: 0.26, to: 0.92, hold: 0.5 },
  { bones: TRUNK, turn: [1, 3, 0], side: 'own', from: 0.24, to: 0.94, hold: 0.5 },
  his(1, { from: 0.28, to: 0.95, hold: 0.55 }),
  ...reach('R', [[-39, 29, 31], [-3, 30, 25], [5, 23, 2]], { from: 0.22, to: 1, hold: 0.55 }),
  ...reach('R', [[-15, -3, -15], [-7, 35, 26], [-10, -5, 6]], { from: 0.22, to: 0.64, hold: 0.12 }),
];

/** "She could make any dog howl by certain motions of her right hand": held out level before her, the palm to the floor, it goes round over what is not there, and a head is laid over to hear it. */
const dog = (beats: number, late: boolean): readonly MotionStroke[] => [
  ...reach('R', late ? [[-17, 28, -33], [-8, 30, 11], [1, -1, -8]] : [[-31, 29, -22], [-7, 33, -15], [1, 3, 0]], { hold: 0.6 }),
  { bones: ARMR, turn: [-7, 0, 0], side: 'own', beats, from: 0.18, to: 0.94 },
  { bones: FORER, turn: [0, 20, 0], side: 'own', beats, from: 0.14, to: 0.9 },
  { bones: HANDR, turn: [22, 0, 0], side: 'own', beats, from: 0.24, to: 0.94 },
  { bones: HEAD, turn: [5, -5, 10], side: 'own', from: 0.16, to: 0.95, hold: 0.5 },
];

/** The young body's own flinch, quick and out of his hands; and then he has hold of it again. `late`: once it is his for good, he is as slow about it as he is old,
 * and spares no hand for her wounds. */
const hurtOf = (late: boolean): MotionHurt => ({
  give: late ? 1.2 : 1.1, back: late ? 1 : 1.15, pain: 0.9, guard: late ? 0.2 : 1.15, looks: 0.35, slow: late ? 1.05 : 0.92, clip: 0.4, knock: { far: 0.03, hz: late ? 1.2 : 1.4, damp: 0.6, tilt: 3.5 },
  own: [
    // At first it is his face that the blow brings up in hers; at the last, for as long as it hurts, it is hers again.
    { over: 1.2, does: [late ? his(-0.9, { to: 0.7, hold: 0.5 }) : his(1, { from: 0.35, to: 1, hold: 0.5 })] },
    { // the head stays where it was knocked to, the eyes on you; and is put back with a jerk
      at: /^head$/, not: JAW, over: 1.35,
      does: [
        { bones: HEAD, turn: [0, 4, 13], from: 0.04, to: 0.8, hold: 0.62 },
        { bones: HEAD, turn: [-4, 0, -6], from: 0.66, to: 1, hold: 0.2 },
        { bones: JAW, turn: [13, 0, 0], to: 0.4, hold: 0.3 },
        ...(late ? reach('L', [[-55, -9, -8], [-25, -57, -47], [-17, -22, -9]], { from: 0.24, to: 0.94, hold: 0.45 }) : []), // (at the last it is her own hand that goes to it)
      ],
    },
    { // the jaw hangs; and is shut
      at: JAW, over: 1.1,
      does: [
        { bones: JAW, turn: [20, 10, 0], to: 0.72, hold: 0.6 },
        { bones: HEAD, turn: [-9, -8, 0], to: 0.6, hold: 0.4 },
        { bones: HEAD, turn: [6, 3, 0], from: 0.55, to: 1, hold: 0.3 },
      ],
    },
    { // the breath goes out of her, her shoulders come in over it; and he draws her up taller than she was. An old man coughs it out
      at: /^chest$/, over: 1.3,
      does: [
        { bones: TRUNK, turn: [5, 0, 0], along: true, from: 0.05, to: 0.6, hold: 0.45 },
        { bones: COLLAR, turn: [0, -11, 6], side: 'pair', from: 0.03, to: 0.58, hold: 0.45 },
        { bones: JAW, turn: [14, 0, 0], from: 0.02, to: 0.5, hold: 0.45 },
        ...(late
          ? [
            ...reach('R', [[2, 24, 12], [14, 30, 40], [3, 33, -2]], { from: 0.08, to: 0.95, hold: 0.5 }), // (low, or struck from behind she would seem to wave)
            { bones: TRUNK, turn: [4, 0, 0], beats: 2, from: 0.44, to: 0.96 } as const,
            { bones: HEAD, turn: [7, 0, 0], beats: 2, from: 0.47, to: 1 } as const,
          ]
          : [
            { bones: TRUNK, turn: [-5, 0, 0], from: 0.56, to: 1, hold: 0.3 } as const,
            { bones: HEAD, turn: [-5, 0, 0], from: 0.6, to: 1, hold: 0.3 } as const,
          ]),
      ],
    },
    { // she is doubled up, her knees together, an arm across
      at: /^hips$/, over: 1.25,
      does: [
        { bones: TRUNK, turn: [8, 0, 0], along: true, from: 0.04, to: 0.9, hold: 0.45 },
        { bones: TRUNK, turn: [5, 0, 0], from: 0.05, to: 0.9, hold: 0.45 },
        { bones: HEAD, turn: [-5, 0, 5], from: 0.1, to: 0.94, hold: 0.45 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.045, -0.03], along: true, to: 0.9, hold: 0.45 },
        ...(late ? reach('R', [[-8, 24, 12], [-2, 24, 20], [5, 23, 2]], { from: 0.06, to: 0.94, hold: 0.5 }) : []),
      ],
    },
    { // the cloth is twitched back out of your reach
      at: /^coat$/, over: 1,
      does: [
        { bones: TRUNK, turn: [0, 9, 0], from: 0.05, to: 0.85, hold: 0.4 },
        { bones: HEAD, turn: [8, 0, 5], from: 0.1, to: 0.8, hold: 0.4 },
      ],
    },
    { // the left is hers, and nothing to him: the shoulder drops, the arm swings dead from it, and he has not looked away. (At first he takes hold of it, lest it let go of the coat.)
      at: /^armL$/, over: 1.3,
      does: [
        ...(late ? [] : reach('L', [[6, 1, -2], [14, 14, 18], [-4, 14, 6]], { from: 0.02, to: 0.96, hold: 0.55 })),
        { bones: CLAVL, turn: late ? [0, 9, -16] : [0, -4, -9], side: 'own', from: 0.03, to: 0.9, hold: 0.5 },
        { bones: ARML, turn: [late ? 16 : 4, 0, 0], side: 'own', beats: 2, from: 0.1, to: 0.96 },
        { bones: TRUNK, turn: late ? [0, 9, -8] : [1, -6, -4], side: 'own', from: 0.02, to: 0.88, hold: 0.45 },
        { bones: ARMR, turn: [0, 0, late ? 16 : 0], side: 'own', from: 0.03, to: 0.9, hold: 0.45 },
        { bones: HEAD, turn: [0, -7, 9], side: 'own', from: 0.08, to: 0.92, hold: 0.5 },
      ],
    },
    { // the right he needs: it is snatched behind her, and she stands between you and it
      at: /^armR$/, over: 1.3,
      does: [
        { bones: CLAVR, turn: [0, -12, -6], side: 'own', to: 0.8, hold: 0.5 },
        { bones: TRUNK, turn: [2, -17, 0], side: 'own', from: 0.01, to: 0.9, hold: 0.55 },
        { bones: HIPS, turn: [0, 0, 0], move: [0.02, -0.02, -0.02], side: 'own', to: 0.9, hold: 0.45 },
        { bones: ARMR, turn: [32, 0, 4], side: 'own', from: 0.06, to: 0.88, hold: 0.5 },
        { bones: FORER, turn: [-14, 0, 0], side: 'own', from: 0.12, to: 0.88, hold: 0.45 },
        { bones: HEAD, turn: [0, 17, 4], side: 'own', from: 0.05, to: 0.94, hold: 0.5 },
      ],
    },
    { // knocked off what it held, it flaps back
      at: /^foreL$/, over: 1.1,
      does: [
        { bones: FOREL, turn: [-8, 22, 16], side: 'own', from: 0.02, to: 0.8, hold: 0.4 },
        { bones: FOREL, turn: [-10, 0, 9], side: 'own', beats: 2, from: 0.2, to: 0.98 },
        { bones: TRUNK, turn: [2, 9, 0], side: 'own', to: 0.85, hold: 0.45 },
        { bones: HEAD, turn: [3, -6, -7], side: 'own', from: 0.08, hold: 0.45 },
      ],
    },
    { // it is hugged to her breast, and she bends over it
      at: /^foreR$/, over: 1.4,
      does: [
        { bones: ARMR, turn: [14, 0, -16], side: 'own', to: 0.3, hold: 0.2 },
        ...reach('R', late ? [[-8, 25, 12], [4, 31, 50], [3, 33, -2]] : [[-22, 11, 9], [-22, 42, 73], [-1, 29, -3]], { from: 0.12, to: late ? 0.86 : 0.97, hold: 0.52 }),
        { bones: TRUNK, turn: [7, 9, 0], side: 'own', from: 0.02, to: 0.9, hold: 0.5 },
        { bones: HEAD, turn: [6, 0, 7], side: 'own', from: 0.08, to: 0.86, hold: 0.5 },
      ],
    },
    { // her fingers sting, and she shakes them; he looks on, as at somebody else's
      at: /^handL$/, over: 1.1,
      does: [
        { bones: FOREL, turn: [-24, 16, 8], side: 'own', from: 0.02, to: 0.9, hold: 0.4 },
        { bones: HANDL, turn: [26, 0, 0], side: 'own', beats: 3, from: 0.06, to: 0.95 },
        { bones: HEAD, turn: [7, 9, 0], side: 'own', from: 0.08, to: 0.8, hold: 0.4 },
        { bones: TRUNK, turn: [3, 5, 4], side: 'own', to: 0.8, hold: 0.4 },
      ],
    },
    { // held up before her eyes, and every finger tried: what else would he raise storms with?
      at: /^handR$/, over: 1.55,
      does: [
        { bones: ARMR, turn: [16, 0, -18], side: 'own', to: 0.28, hold: 0.2 },
        ...reach('R', [[late ? -20 : -34, -8, 12], [-38, 28, 68], [-15, 31, 10]], { from: 0.13, to: late ? 0.84 : 0.94, hold: 0.5 }),
        { bones: HANDR, turn: [9, 0, 12], side: 'own', beats: 3, from: 0.3, to: 0.86 },
        { bones: HEAD, turn: [7, -6, 5], side: 'own', from: 0.1, to: 0.9, hold: 0.5 },
        { bones: TRUNK, turn: [4, 6, 0], side: 'own', to: 0.85, hold: 0.45 },
      ],
    },
    { // that knee goes from under her
      at: /^thigh[LR]$/, over: 1.2,
      does: [
        { bones: HIPS, turn: [0, 0, -4], move: [0.025, -0.06, -0.01], to: 0.9, hold: 0.42 },
        { bones: TRUNK, turn: [7, 6, -4], from: 0.04, to: 0.92, hold: 0.45 },
        { bones: HEAD, turn: [-3, 0, 6], from: 0.1, hold: 0.4 },
      ],
    },
    { // she is off it at once, over onto the other, an arm flung out for balance
      at: /^shin[LR]$/, over: 1.1,
      does: [
        { bones: HIPS, turn: [0, 0, 5], move: [-0.05, -0.02, 0], to: 0.9, hold: 0.42 },
        { bones: TRUNK, turn: [1, 0, 8], from: 0.03, to: 0.9, hold: 0.42 },
        { bones: /^arm[LR]$/, turn: [0, 0, -40], side: 'far', from: 0.06, to: 0.88, hold: 0.4 },
        { bones: ARMR, turn: [0, 0, -36], side: 'struck', from: 0.04, to: 0.9, hold: 0.45 }, // (and not both of them)
        { bones: HEAD, turn: [3, 4, -10], from: 0.08, to: 0.94, hold: 0.4 },
      ],
    },
    { // and draws the foot in under the coat, and looks down for what did it
      at: /^foot[LR]$/, over: 1.1,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [-0.02, -0.01, -0.04], to: 0.9, hold: 0.42 },
        { bones: TRUNK, turn: [9, 0, 0], from: 0.04, to: 0.88, hold: 0.45 },
        { bones: HEAD, turn: [13, 6, 0], from: 0.06, to: 0.8, hold: 0.45 },
      ],
    },
  ],
});

export const MOTION: Motion = {
  ...MAN,
  skin: [{ of: /^(arm|chest)/, not: /^thigh/ }],
  rig: man([0.12, 0.5]), // (her left is not free for anything: it is his right that goes to a wound)
  carriage: { hips: 8, chest: 6, list: 4.5, sway: 0.013, bob: 0.01, arms: 16, elbow: 14 },
  breath: { every: 4.6, chest: 2.1, shoulders: 2.4, winded: 1.1 },
  shift: { every: [4, 8.5], over: 1.4, far: 0.024, list: 3.8, turn: 3.2 },
  gaze: { chest: 0.1, yaw: 60, up: 38, down: 34, hz: 1.1, keep: 0.15 },
  casts: {
    much: 1,
    blows: {
      ephraim_stare: [ // "the same blazing vision": not a knee gives. She is only drawn up taller, and then all of her comes forward behind the eyes
        { at: 0.35, ahead: -0.008, up: 0.004, lean: -4, nod: -2, raise: 3 },
        { at: 1, ahead: 0.008, up: 0.002, lean: 2, turn: 3, nod: 3, cock: 4, raise: 5, off: 3 },
        { at: 2, ahead: 0.03, up: -0.008, lean: 11, turn: 7, nod: 5, cock: 11, raise: 9, off: 6, reach: -6 },
        { at: 2.5, ahead: 0, up: 0, lean: -3, turn: 0, nod: -2, cock: 3, raise: 2, off: 0, reach: 0 },
      ],
      ephraim_storm: [ // "able to raise thunderstorms": up on it to her whole height, and it is pulled down out of the sky with her back
        { at: 0.4, ahead: -0.006, up: 0.004, lean: -5, turn: -7, tilt: -3, nod: -8, raise: 5, off: 6, reach: -8 },
        { at: 0.9, ahead: -0.012, up: 0.006, lean: -9, turn: -12, tilt: -5, nod: -12, raise: 8, off: 9, reach: -14, shake: 0.6 },
        { at: 1, ahead: 0.008, up: -0.012, lean: 5, turn: 8, tilt: 2, nod: 0, raise: 2, off: 9, reach: -12 },
        { at: 2, ahead: 0.014, up: -0.02, lean: 9, turn: 13, tilt: 3, nod: 3, cock: 4, off: 8, reach: -10 },
        { at: 2.5, up: -0.004, lean: 0, turn: 4, nod: -4, cock: 10, raise: 2, off: 2, reach: 0 },
      ],
      ephraim_drawn: [ // he draws it hand over hand like a net, and rocks with it
        { at: 0.6, ahead: 0.01, lean: 4, turn: -5, raise: 3 },
        { at: 1, ahead: 0.014, up: -0.006, lean: 7, turn: -7, cock: 4, raise: 4 },
        { at: 1.5, ahead: -0.018, up: -0.014, lean: -5, turn: 7, tilt: 3, nod: -2, cock: 8, raise: 7, shake: 0.5 },
        { at: 2, ahead: 0.012, up: -0.008, lean: 5, turn: -4, tilt: -2, cock: 3, raise: 5 },
        { at: 2.5, ahead: 0, up: 0, lean: 2, turn: 0, cock: 0 },
      ],
    },
  },
  adds: {
    // The coat was Edward's, and is too big for her: as long as she is Asenath to look at, her left hand holds it shut before her. (As he stands bent in her it hangs.)
    idle: [{ from: 0, to: 480, round: true, does: keeps('L', [[-11, -2, 3], [-31, -37, -49], [6, -27, -10]]) }],
    'idle@1': [],
    turn: [{ from: 0, to: 46, round: true, does: keeps('L', [[-9, -4, -2], [-28, -35, -51], [3, -27, -8]]) }],
    'turn@1': [],
    walk: [{ from: 0, to: 60, round: true, does: keeps('L', [[-2, 1, 0], [-29, -36, -64], [3, -25, -7]]) }],
    'walk@1': [{ from: 0, to: 68, round: true, does: [ // he goes over onto each foot like a sack, and her arm swings from the shoulder as it likes
      { bones: TRUNK, turn: [1, 0, -2.5], side: 'own', beats: 1 },
      { bones: HEAD, turn: [1.5, 0, -5], side: 'own', beats: 1, from: 0.08, to: 1.08 },
    ] }],
    run: [{ from: 0, to: 42, round: true, does: [
      ...keeps('L', [[6, -4, -20], [-28, -17, -58], [5, -27, -5]]),
      { bones: ARMR, turn: [4, 0, 12], side: 'own' },
    ] }],
    'run@1': [{ from: 0, to: 42, round: true, does: [ // he has no use for her left: it hangs, and is dragged along; his right is held out before him and hardly swings, and bent double he goes after it
      { bones: ARML, turn: [12, 15, -23], side: 'own' },
      { bones: FOREL, turn: [30, 17, -13], side: 'own' },
      { bones: HANDL, turn: [-2, 7, -17], side: 'own' },
      { bones: ARMR, turn: [9, 0, 0], side: 'own' },
      { bones: ARMR, turn: [28, 0, 0], side: 'own', beats: 1, from: -0.25, to: 0.75 },
      { bones: FORER, turn: [10, 0, 0], side: 'own', beats: 1, from: -0.25, to: 0.75 },
      { bones: TRUNK, turn: [3, 0, 0], side: 'own' },
      { bones: HEAD, turn: [-3, 0, 0], side: 'own' },
      { bones: TRUNK, turn: [1, 0, -3], side: 'own', beats: 1 },
      { bones: HEAD, turn: [2, 0, -5], side: 'own', beats: 1, from: 0.08, to: 1.08 },
    ] }],
    speak: [{ from: 0, to: 48, round: true, does: [ // he talks with the one hand; her head goes along with it a little late
      { bones: ARMR, turn: [-9, 0, 0], side: 'own', beats: 1 },
      { bones: FORER, turn: [-26, 15, 0], side: 'own', beats: 1, from: 0.05, to: 1.05 },
      { bones: HANDR, turn: [16, 0, -12], side: 'own', beats: 1, from: 0.14, to: 1.14 },
      { bones: HEAD, turn: [2.5, 0, 7], side: 'own', beats: 1, from: 0.2, to: 1.2 },
      { bones: TRUNK, turn: [1.6, 2, 0], side: 'own', beats: 1, from: 0.1, to: 1.1 },
    ] }],
    arrive: [
      { // she hangs there as a coat hangs on its peg, with nobody in it
        from: 2, to: 96,
        does: [
          { bones: TRUNK, turn: [4, 0, 2], side: 'own', hold: 0.62 },
          { bones: HEAD, turn: [6, 0, -7], side: 'own', from: 0.03, hold: 0.62 },
          { bones: COLLAR, turn: [0, -7, -6], side: 'pair', from: 0.02, to: 0.97, hold: 0.6 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.012, -0.012, 0], side: 'own', hold: 0.6 },
          { bones: TRUNK, turn: [0, 2, 2.5], side: 'own', beats: 1, from: 0.1, to: 0.94 },
        ],
      },
      { // and is put on: it goes up through her joint by joint, past straight, and a neck is tried
        from: 72, to: 128,
        does: [
          { bones: TRUNK, turn: [-5, 0, -2], side: 'own', from: 0.05, to: 0.8, hold: 0.3 },
          { bones: CLAVL, turn: [0, 4, 11], side: 'own', from: 0.1, to: 0.62, hold: 0.25 },
          { bones: CLAVR, turn: [0, -4, -11], side: 'own', from: 0.2, to: 0.76, hold: 0.25 },
          { bones: HEAD, turn: [-3, 0, 8], side: 'own', from: 0.3, to: 1, hold: 0.3 },
          his(1, { from: 0.25, to: 1, hold: 0.5 }),
        ],
      },
      { // then the hand, held up before her and turned over, as a glove is
        from: 96, to: 150,
        does: [
          ...reach('R', [[-38, -8, 12], [-38, 28, 68], [-15, 31, 10]], { hold: 0.5 }),
          { bones: FORER, turn: [0, 10, 24], side: 'own', beats: 1, from: 0.24, to: 0.86 },
          { bones: HEAD, turn: [5, -5, 0], side: 'own', from: 0.22, to: 0.84, hold: 0.4 },
        ],
      },
    ],
    phase: [
      { from: 0, to: 110, does: reach('L', [[6, 1, -2], [18, 22, 29], [-4, 16, 6]], { hold: 0.92 }) }, // (the coat is let go)
      { // what has hold of her head wrings all of her with it
        from: 10, to: 46,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0.022, -0.02, 0], side: 'own', beats: 1.5 },
          { bones: TRUNK, turn: [0, 5, 4], side: 'own', beats: 1.5, from: 0.05 },
        ],
      },
      { // and he draws her about him by the lapels, and sets his shoulders in her
        from: 104, to: 150,
        does: [
          ...reach('R', [[-15, 16, 7], [-35, 34, 58], [-17, 33, 13]], { to: 0.92, hold: 0.45 }),
          ...reach('L', [[-22, -9, -8], [-33, -42, -53], [-18, -31, -12]], { from: 0.08, hold: 0.45 }),
          { bones: CLAVR, turn: [0, -4, -8], side: 'own', from: 0.26, to: 0.78, hold: 0.25 },
          { bones: CLAVL, turn: [0, 4, 8], side: 'own', from: 0.4, to: 0.94, hold: 0.25 },
          { bones: TRUNK, turn: [-2, 0, 0], side: 'own', from: 0.26, to: 0.9, hold: 0.35 },
          { bones: HEAD, turn: [3, 0, -9], side: 'own', from: 0.22, to: 0.66, hold: 0.25 },
          { bones: HEAD, turn: [-3, 0, 9], side: 'own', from: 0.5, hold: 0.3 },
        ],
      },
    ],
    'stagger@1': [{ from: 0, to: 34, does: [ // as his hold on her is broken, the face is hers
      his(-0.9, { from: 0, to: 1, hold: 0.6 }),
      { bones: TRUNK, turn: [0, 6, 5], side: 'own', hold: 0.35 },
      { bones: HEAD, turn: [0, 6, 9], side: 'own', from: 0.1, hold: 0.35 },
    ] }],
    stagger: [{ from: 0, to: 34, does: [
      { bones: TRUNK, turn: [0, 6, 5], side: 'own', hold: 0.35 },
      { bones: HEAD, turn: [0, 6, 9], side: 'own', from: 0.1, hold: 0.35 },
      his(1, { from: 0.5, to: 1, hold: 0.3 }),
    ] }],
    death: [
      { // "Give her back her name": her own hand comes to her breast, and the face that goes down in the coat is hers
        from: 2, to: 46,
        does: [
          ...reach('L', [[-22, -3, 3], [-43, -49, -58], [-15, -31, -9]], { to: 0.94, hold: 0.45 }),
          { bones: TRUNK, turn: [-4, 4, 0], side: 'own', to: 0.5, hold: 0.3 },
          { bones: HEAD, turn: [-7, 0, 9], side: 'own', from: 0.05, to: 0.7, hold: 0.35 },
        ],
      },
      { from: 8, to: 260, does: [his(-1, { hold: 0.9 })] },
      { from: 48, to: 190, does: [{ bones: HEAD, turn: [5, 0, 7], side: 'own', hold: 0.6 }] },
    ],
    ephraim_stare: [
      { // what the eyes take hold of, the hand closes on, low down at her side
        from: 4, to: 82,
        does: [
          ...reach('R', [[-2, 17, -6], [-22, 28, -13], [-5, 8, -4]], { hold: 0.55 }),
          { bones: HANDR, turn: [-22, 0, 0], side: 'own', from: 0.3, to: 0.96, hold: 0.45 },
          his(1, { from: 0.05, to: 1, hold: 0.7 }),
        ],
      },
    ],
    ephraim_storm: [
      { // the hand is held out over what it called down, and shakes with it; and she hears it go over the roof
        from: 47, to: 96,
        does: [
          { bones: FORER, turn: [3, 0, 4], side: 'own', beats: 5, to: 0.62 },
          { bones: HEAD, turn: [-5, -6, 0], side: 'own', from: 0.1, hold: 0.5 },
          { bones: HANDR, turn: [20, 0, 0], side: 'own', from: 0.3, to: 0.9, hold: 0.3 },
          { bones: CLAVL, turn: [0, 0, 7], side: 'own', from: 0.25, to: 0.85, hold: 0.3 },
        ],
      },
    ],
    ephraim_hold: [{ // "The hand on your shoulder is his, and it is not": her left comes over and pulls it off
      from: 44, to: 88,
      does: [
        ...reach('L', [[-50, -35, 11], [-43, -14, 18], [17, -16, 19]], { to: 0.9, hold: 0.28 }),
        { bones: HEAD, turn: [5, 4, 10], side: 'own', to: 0.66, hold: 0.45 },
        { bones: HEAD, turn: [-3, 5, -6], side: 'own', from: 0.52, hold: 0.3 },
        { bones: TRUNK, turn: [-3, 5, 0], side: 'own', from: 0.25, hold: 0.35 },
      ],
    }],
    ephraim_knock_3: [{ // three knocks, and a pause: he listens at the door
      from: 37, to: 53,
      does: [
        { bones: HEAD, turn: [0, 6, -10], side: 'own', hold: 0.5 },
        { bones: TRUNK, turn: [2, 2, -2], side: 'own', from: 0.05, hold: 0.45 },
      ],
    }],
    ephraim_knock_5: [{ // she hangs over the last of it, and is hauled upright by the shoulders
      from: 46, to: 88,
      does: [
        { bones: TRUNK, turn: [5, -3, 0], side: 'own', to: 0.6, hold: 0.35 },
        { bones: HEAD, turn: [-4, 0, 9], side: 'own', from: 0.04, to: 0.7, hold: 0.4 },
        { bones: CLAVR, turn: [0, -5, -14], side: 'own', from: 0.3, to: 0.84, hold: 0.25 },
        { bones: CLAVL, turn: [0, 5, 14], side: 'own', from: 0.42, hold: 0.25 },
        { bones: HEAD, turn: [-4, 0, -7], side: 'own', from: 0.5, hold: 0.3 },
      ],
    }],
    ephraim_drawn: [{ // and holds the breast of the coat open for what comes
      from: 6, to: 74,
      does: [
        ...reach('L', [[-22, -3, 3], [-43, -49, -58], [-15, -31, -9]], { hold: 0.6 }),
        { bones: FOREL, turn: [0, 9, 0], side: 'own', beats: 2, from: 0.2, to: 0.9 },
      ],
    }],
    ephraim_drawn_out: [
      { // "a shivering motion" goes out of her from the shoulders up
        from: 22, to: 54,
        does: [
          { bones: TRUNK, turn: [0, 4, 2], side: 'own', beats: 4 },
          { bones: HEAD, turn: [0, 5, 3], side: 'own', beats: 4, from: 0.08, to: 1 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.014, 0], side: 'own', hold: 0.4 },
        ],
      },
      { // and a hand goes to the face, to feel whose it is
        from: 27, to: 71,
        does: [
          ...reach('L', [[-55, -9, -8], [-25, -57, -47], [-17, -22, -9]], { hold: 0.42 }),
          { bones: HEAD, turn: [5, 4, 5], side: 'own', from: 0.14, hold: 0.4 },
        ],
      },
    ],
  },
  hurt: hurtOf(false),
  habits: [
    { // what his hands are about, one after the other and never two at once: the beard, her own left hand, the motions that make dogs howl
      every: [1.5, 4], over: 17, until: 1,
      does: [...part(0, 0.21, [...STROKES_BEARD, ...EMPTY]), ...part(0.36, 0.63, HER_HAND), ...part(0.79, 0.97, dog(3, false))],
    },
    { // for a breath it is he that stands there, and then she is drawn up straight over him again
      every: [8, 15], over: 2.8, until: 1,
      does: [
        { bones: TRUNK, turn: [6, 0, 0], side: 'own', hold: 0.5 },
        { bones: NECK, turn: [7, 0, 0], side: 'own', from: 0.04, hold: 0.5 },
        { bones: SKULL, turn: [-16, 0, 4], side: 'own', from: 0.08, hold: 0.48 },
        { bones: COLLAR, turn: [0, -5, 9], side: 'pair', from: 0.03, to: 0.96, hold: 0.45 },
        his(1, { from: 0.02, to: 1, hold: 0.6 }),
      ],
    },
    { // At the last he has it to himself: the beard with relish, and a chuckle; and her hand comes up at his face
      every: [1, 3], over: 15, from: 1,
      does: [
        ...part(0, 0.2, [
          ...reach('R', [[-26, 25, 7], [-1, 31, 60], [3, 33, -2]], { hold: 0.64 }),
          ...reach('R', [[-28, 1, 0], [7, 32, -2], [-8, -9, -1]], { from: 0.02, to: 0.4, hold: 0.1 }),
          ...reach('R', [[-28, 1, 0], [7, 32, -2], [-8, -9, -1]], { from: 0.4, to: 0.78, hold: 0.1 }),
          { bones: HEAD, turn: [-3, 0, 8], side: 'own', from: 0.1, to: 0.96, hold: 0.5 },
          { bones: COLLAR, turn: [0, 0, 6], side: 'pair', beats: 4, from: 0.5, to: 0.95 },
          { bones: TRUNK, turn: [2, 0, 0], side: 'own', beats: 4, from: 0.52, to: 0.97 },
          { bones: JAW, turn: [8, 0, 0], side: 'own', from: 0.48, to: 0.96, hold: 0.5 },
        ]),
        ...part(0.36, 0.6, [
          ...reach('L', [[-21, -12, 2], [-9, -23, -21], [20, -35, -2]], { hold: 0.62 }),
          ...reach('L', [[-34, 3, -10], [-16, -34, -26], [-37, 13, -7]], { to: 0.56, hold: 0.45 }),
          ...reach('R', [[-41, 37, 35], [5, 9, -7], [16, 26, -1]], { from: 0.22, to: 1, hold: 0.55 }),
          ...reach('R', [[-24, -10, -2], [9, 30, 31], [-20, 3, 2]], { from: 0.22, to: 0.56, hold: 0.1 }),
          { bones: HEAD, turn: [-3, -12, 7], side: 'own', from: 0.06, to: 0.5, hold: 0.4 },
          { bones: HEAD, turn: [7, 8, 0], side: 'own', from: 0.38, to: 0.96, hold: 0.45 },
          { bones: TRUNK, turn: [3, 3, 0], side: 'own', from: 0.3, to: 0.95, hold: 0.45 },
          his(-0.9, { from: 0.03, to: 0.46, hold: 0.45 }),
        ]),
        ...part(0.76, 0.96, dog(4, true)),
      ],
    },
  ],
  later: [{
    from: 1, // an old man's pace and an old man's breath, in a body that has neither
    carriage: { hips: 6, chest: 5, list: 6.5, sway: 0.018, bob: 0.013, arms: 12, elbow: 6 },
    breath: { every: 3.4, chest: 3.2, shoulders: 4.4, belly: 0.8, winded: 1.3 },
    shift: { every: [3, 6.5], over: 1.5, far: 0.028, list: 4.6, turn: 3.6 },
    gaze: { chest: 0.1, yaw: 60, up: 38, down: 34, hz: 1.4, keep: 0.15 },
    hurt: hurtOf(true),
  }],
};
