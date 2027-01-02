/**
 * "A tall, slim figure with the young face of an antique Pharaoh", "around whose eyes there lurked the languid sparkle of capricious humour". He
 * stands, and nothing of him stirs but the hand with his instrument in it and his regard; he walks as at the head of a procession; and what he does
 * he shows you, with a lecturer's hands. He never braces himself, never strains and is never in a hurry. A blade is a remark of yours: he looks
 * where it went in, and then at you, and answers it with a courtesy.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { MAN } from '../motionKinds';
import { ARM, COLLAR, HEAD, man, TRUNK } from '../motionRigs';
import type { Motion, MotionHurt, MotionStroke } from '../motionTypes';

const HIPS = /^hips$/;
const [ARM_L, FORE_L, HAND_L] = [/^armL$/, /^foreL$/, /^handL$/];
const [ARM_R, FORE_R, HAND_R] = [/^armR$/, /^foreR$/, /^handR$/];
const WORKS = /^works$/; // the rings and bulbs of what he holds

/** The empty hand is opened to you, palm up: pray go on. `from`, `to`: of the whole gesture; `high`: it sets out from beside his face. */
const PRAY = (from: number, to: number, hold = 0.4, high = false): readonly MotionStroke[] => [
  { bones: ARM_L, turn: [-16, 0, 6], side: 'own', from, to: to - 0.08, hold },
  { bones: FORE_L, turn: high ? [50, 12, -30] : [-22, 14, -30], side: 'own', from: from + 0.03, to: to - 0.04, hold },
  { bones: HAND_L, turn: [-8, 10, -55], side: 'own', from: from + 0.07, to, hold },
];

/** His instrument is raised to his eyes, and he looks into it. */
const LOOKS_IN = (from: number, to: number, hold = 0.4): readonly MotionStroke[] => [
  { bones: ARM_R, turn: [-10, 0, 4], side: 'own', from, to: to - 0.06, hold },
  { bones: FORE_R, turn: [-20, 0, 0], side: 'own', from: from + 0.03, to: to - 0.02, hold },
  { bones: HEAD, turn: [5, -13, -3], side: 'own', from: from + 0.06, to: to - 0.04, hold },
  { bones: WORKS, turn: [0, 150, 0], side: 'own', from: from + 0.1, to, hold: 0.1 },
];

/** "Capricious humour": it shakes his shoulders, and no more of him. */
const LAUGHS: readonly MotionStroke[] = [
  { bones: COLLAR, turn: [0, 0, 7], side: 'pair', beats: 5, from: 0.32, to: 0.86 },
  { bones: TRUNK, turn: [1.6, 0, 0], side: 'own', beats: 5, from: 0.33, to: 0.87 },
  { bones: HEAD, turn: [-9, 0, 6], side: 'own', from: 0.34, hold: 0.35 },
];

type Turn = MotionStroke['turn'];
interface Reach { arm: Turn; fore: Turn; hand?: Turn }
/** What his empty hand goes through to where each answer has it: that is not the same way from his hip, where it waits at first, as from beside his face, where it waits later. */
type Hand = Readonly<Record<'crown' | 'robe' | 'skirt' | 'screen' | 'armL' | 'handL', Reach>>;
const LOW: Hand = {
  crown: { arm: [-88, 0, 22], fore: [-46, -20, 6] },
  robe: { arm: [-20, 0, -4], fore: [-40, -60, 0], hand: [-75, 0, 0] },
  skirt: { arm: [4, 0, 24], fore: [30, 0, 12] },
  screen: { arm: [-10, 0, -10], fore: [24, -50, 0] },
  armL: { arm: [-34, 0, 22], fore: [-10, 10, -40], hand: [0, 0, -50] },
  handL: { arm: [-58, 0, 14], fore: [2, 34, 0], hand: [50, 0, 0] },
};
const HIGH: Hand = {
  crown: { arm: [-72, 0, 18], fore: [10, 0, 0] },
  robe: { arm: [-20, 0, -10], fore: [-10, -20, 90], hand: [0, 0, 0] },
  skirt: { arm: [4, 0, 20], fore: [112, 0, 0] },
  screen: { arm: [-8, 0, -10], fore: [78, -58, 0] },
  armL: { arm: [-20, 0, 12], fore: [50, 14, -34], hand: [-6, 10, -40] },
  handL: { arm: [-44, 0, 14], fore: [70, 34, 0], hand: [50, 0, 0] },
};

/** A wound: first what the blow does to him, at once; then, as he sees what it was, what he makes of it. `hand`: from where his empty hand sets out. */
const hurt = (hand: Hand): MotionHurt => ({
  give: 1.35, back: 0.8, damp: 1.3, pain: 0.12, guard: 0, looks: 0.9, dwells: 0.35, slow: 1, clip: 0.3, knock: { far: 0.036, hz: 0.9, damp: 1, tilt: 2.5 },
  own: [
    // (none of these is a pose he is left in: while it lasts he is laughing at it, without a sound, and his chin is up again before his hand is done)
    { at: /^(robe|sleeves|screen|instrument|arm[LR])$/, over: 1.7, does: LAUGHS },
    { at: /^(skirt|legs|hand[LR])$/, over: 1.7, does: [{ bones: HEAD, turn: [-8, 0, 5], side: 'own', from: 0.48, hold: 0.35 }, { bones: TRUNK, turn: [-3.5, 0, 0], side: 'own', from: 0.5, hold: 0.3 }, { bones: HAND_L, turn: [0, 0, 11], side: 'own', beats: 2, from: 0.36, to: 0.9 }] },
    { // his face is turned from you as on a coin, and he leaves you the look of it; and it comes back with the chin up
      at: /^head$/, not: /^crown$/, over: 1.6,
      does: [
        { bones: HEAD, turn: [-3, -24, 4], to: 0.72, hold: 0.68 },
        { bones: HEAD, turn: [-9, 4, 0], from: 0.55, to: 1, hold: 0.3 },
        { bones: TRUNK, turn: [-2, -8, 3], to: 0.8, hold: 0.62 },
      ],
    },
    { // the pshent is knocked askew, whichever way the blow had it; it comes to rest over the side his hand is free on, and he puts that up and sets it straight
      at: /^crown$/, over: 1.8,
      does: [
        { bones: /^pshent$/, turn: [-5, 0, 14], to: 0.28, hold: 0.3 },
        { bones: /^pshent$/, turn: [-4, 0, -17], side: 'own', from: 0.1, to: 0.74, hold: 0.62 },
        { bones: HEAD, turn: [2, 0, -7], side: 'own', from: 0.08, to: 0.68, hold: 0.6 },
        { bones: ARM_L, turn: hand.crown.arm, side: 'own', from: 0.12, to: 0.92, hold: 0.46 },
        { bones: FORE_L, turn: hand.crown.fore, side: 'own', from: 0.13, to: 0.94, hold: 0.46 },
        { bones: TRUNK, turn: [-2, 0, -3], side: 'own', from: 0.06, to: 0.9, hold: 0.55 },
      ],
    },
    { // he goes back before it, and makes a bow of it, his hand to his breast
      at: /^robe$/, over: 1.7,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.012, -0.05], along: true, to: 0.94, hold: 0.62 },
        { bones: TRUNK, turn: [-9, 0, 0], along: true, to: 0.3, hold: 0.2 },
        { bones: TRUNK, turn: [15, 0, 0], side: 'own', from: 0.1, to: 0.94, hold: 0.42 },
        { bones: HEAD, turn: [4, 0, 7], side: 'own', from: 0.16, to: 0.9, hold: 0.5 },
        { bones: ARM_L, turn: hand.robe.arm, side: 'own', from: 0.08, to: 0.96, hold: 0.5 },
        { bones: FORE_L, turn: hand.robe.fore, side: 'own', from: 0.09, to: 0.98, hold: 0.5 },
        { bones: HAND_L, turn: hand.robe.hand!, side: 'own', from: 0.12, hold: 0.5 },
      ],
    },
    { // the linen is struck: his hip goes from under it, and he holds it out of your way with two fingers
      at: /^skirt$/, over: 1.6,
      does: [
        { bones: TRUNK, turn: [9, 0, 0], along: true, to: 0.26, hold: 0.2 },
        { bones: HIPS, turn: [0, -16, 0], side: 'own', move: [-0.045, 0, -0.02], to: 0.94, hold: 0.68 },
        { bones: TRUNK, turn: [7, 10, -5], side: 'own', from: 0.02, to: 0.96, hold: 0.55 },
        { bones: ARM_L, turn: hand.skirt.arm, side: 'own', from: 0.06, hold: 0.5 },
        { bones: FORE_L, turn: hand.skirt.fore, side: 'own', from: 0.08, hold: 0.5 },
      ],
    },
    { // the light behind it: he turns it from you, and holds the curtain to
      at: /^screen$/, over: 1.6,
      does: [
        { bones: HIPS, turn: [0, 32, 0], side: 'own', move: [0, 0, -0.06], to: 0.9, hold: 0.5 },
        { bones: TRUNK, turn: [7, 24, 0], side: 'own', from: 0.02, to: 0.94, hold: 0.45 },
        { bones: HEAD, turn: [0, -32, 0], side: 'own', from: 0.05, hold: 0.5 },
        { bones: ARM_L, turn: hand.screen.arm, side: 'own', from: 0.06, hold: 0.5 },
        { bones: FORE_L, turn: hand.screen.fore, side: 'own', from: 0.08, hold: 0.5 },
      ],
    },
    { // it takes that shoulder with it, and he lets it take him, half about, as a partner in a dance would
      at: /^sleeves$/, over: 1.6,
      does: [
        { bones: TRUNK, turn: [-8, 0, 0], along: true, to: 0.28, hold: 0.2 },
        { bones: HIPS, turn: [0, 14, 0], to: 0.92, hold: 0.58 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, 0, -0.03], along: true, to: 0.94, hold: 0.62 },
        { bones: TRUNK, turn: [0, 24, -5], along: true, to: 0.95, hold: 0.6 },
        { bones: COLLAR, turn: [0, 10, -8], to: 0.9, hold: 0.6 },
        { bones: ARM, turn: [24, 0, 18], from: 0.02, to: 0.96, hold: 0.5 },
        { bones: HEAD, turn: [0, -14, 6], from: 0.04, hold: 0.5 },
      ],
    },
    { // the arm is turned over, and held out for you to see where
      at: /^armL$/, over: 1.7,
      does: [
        { bones: FORE_L, turn: [34, 0, 0], along: true, to: 0.2, hold: 0.2 },
        { bones: TRUNK, turn: [2, 12, 4], side: 'own', to: 0.95, hold: 0.6 },
        { bones: ARM_L, turn: hand.armL.arm, side: 'own', from: 0.08, hold: 0.5 },
        { bones: FORE_L, turn: hand.armL.fore, side: 'own', from: 0.08, hold: 0.5 },
        { bones: HAND_L, turn: hand.armL.hand!, side: 'own', from: 0.14, hold: 0.4 },
        { bones: HEAD, turn: [6, 14, 0], side: 'own', from: 0.08, to: 0.6, hold: 0.4 },
      ],
    },
    { // what he holds is lifted out of your reach, as from a child
      at: /^armR$/, over: 1.6,
      does: [
        { bones: FORE_R, turn: [30, 0, 0], along: true, to: 0.2, hold: 0.2 },
        { bones: TRUNK, turn: [-4, -13, -6], side: 'own', to: 0.95, hold: 0.6 },
        { bones: ARM_R, turn: [-24, -20, -22], side: 'own', from: 0.08, hold: 0.55 },
        { bones: FORE_R, turn: [-14, 0, 0], side: 'own', from: 0.1, hold: 0.55 },
        { bones: HEAD, turn: [0, 10, 9], side: 'own', from: 0.08, hold: 0.5 },
      ],
    },
    { // the hand is given you, its back uppermost, as if you had asked to kiss it
      at: /^handL$/, over: 1.7,
      does: [
        { bones: HAND_L, turn: [40, 0, 0], along: true, to: 0.17, hold: 0.2 },
        { bones: FORE_L, turn: [24, 0, 0], along: true, to: 0.19, hold: 0.2 },
        { bones: TRUNK, turn: [3, -13, 0], side: 'own', from: 0.03, hold: 0.55 },
        { bones: ARM_L, turn: hand.handL.arm, side: 'own', from: 0.08, hold: 0.5 },
        { bones: FORE_L, turn: hand.handL.fore, side: 'own', from: 0.08, hold: 0.5 },
        { bones: HAND_L, turn: hand.handL.hand!, side: 'own', from: 0.12, hold: 0.5 },
        { bones: HEAD, turn: [-5, 6, -9], side: 'own', from: 0.12, hold: 0.45 },
      ],
    },
    { // he has it up to the light at once, and turns it, to hear whether anything is broken
      at: /^instrument$/, over: 1.8,
      does: [
        { bones: TRUNK, turn: [-7, 17, 4], side: 'own', to: 0.95, hold: 0.5 },
        { bones: ARM_R, turn: [-38, 0, -16], side: 'own', from: 0.05, hold: 0.55 },
        { bones: FORE_R, turn: [-32, 0, 0], side: 'own', from: 0.07, hold: 0.5 },
        { bones: HAND_R, turn: [0, 0, 12], side: 'own', beats: 3, from: 0.24, to: 0.7 },
        { bones: WORKS, turn: [0, 320, 0], side: 'own', to: 0.98, hold: 0 },
        { bones: HEAD, turn: [4, -14, -11], side: 'own', from: 0.08, hold: 0.55 },
      ],
    },
    { // the fingers that hold it: he has that hand out to the side of him and turns it over and back, as one who looks at a ring
      at: /^handR$/, over: 1.7,
      does: [
        { bones: FORE_R, turn: [26, 0, 0], along: true, to: 0.2, hold: 0.2 },
        { bones: TRUNK, turn: [2, -14, -3], side: 'own', to: 0.95, hold: 0.6 },
        { bones: ARM_R, turn: [-16, -26, 0], side: 'own', from: 0.08, hold: 0.55 },
        { bones: FORE_R, turn: [-16, 0, 0], side: 'own', from: 0.1, hold: 0.55 },
        { bones: HAND_R, turn: [0, 48, 0], side: 'own', from: 0.16, to: 0.96, beats: 1 },
        { bones: HEAD, turn: [7, -10, -9], side: 'own', from: 0.1, hold: 0.5 },
      ],
    },
    { // the knee gives, and he makes a reverence of it, his hands held out from him and his back quite straight
      at: /^legs$/, over: 1.6,
      does: [
        { bones: HIPS, turn: [0, 0, 0], move: [0.02, -0.075, -0.02], to: 0.95, hold: 0.58 },
        { bones: TRUNK, turn: [4, 7, 0], from: 0.02, to: 0.96, hold: 0.5 },
        { bones: HEAD, turn: [7, 0, 6], from: 0.08, hold: 0.45 },
        { bones: ARM_L, turn: [0, 0, 28], side: 'own', from: 0.04, hold: 0.5 },
        { bones: ARM_R, turn: [0, 0, -22], side: 'own', from: 0.07, hold: 0.5 },
      ],
    },
  ],
});

export const MOTION: Motion = {
  ...MAN,
  rig: man([0.4, 0.2]),
  carriage: { hips: 6, chest: 4.5, list: 3.4, sway: 0.012, bob: 0.008, arms: 12, elbow: 8 },
  breath: null,
  shift: null,
  gaze: { chest: 0.08, yaw: 60, up: 36, down: 38, hz: 0.6, keep: 0.1, throws: 1 },
  lean: { start: 0.24, pace: 2.6, most: 6 },
  slips: 0.12, // (he stands aside for a blow, as for someone in a doorway)
  aside: [ // (his hip goes out of your way first, his shoulders come after it, and what he holds is carried over as if it were full)
    { bones: HIPS, turn: [0, 0, -7], side: 'struck', to: 0.7, hold: 0.3 },
    { bones: TRUNK, turn: [0, 9, 6], from: 0.06, to: 0.95, hold: 0.35 },
    { bones: HEAD, turn: [0, -12, 6], from: 0.12, hold: 0.4 },
  ],
  still: { share: 0, why: 'his stillness is quite complete, and no breath moves the robe: a hand and his regard are all of him that stirs' },
  casts: { // upright in all of it, his weight let onto one hip; where another strains after what he has let go, he leans back to see how it does
    much: 1,
    step: 0.4,
    poses: {
      throw: [
        { at: 0.5, ahead: -0.008, aside: -0.014, lean: 3, turn: -14, tilt: -3, cock: 5 },
        { at: 1, ahead: 0.02, aside: 0.01, lean: 4, turn: 14, tilt: 2, cock: 0 },
        { at: 2, ahead: -0.012, aside: 0.018, lean: -6, turn: 6, tilt: 5, nod: -2, cock: -11, off: 10 },
        { at: 2.6, ahead: -0.004, aside: 0.006, lean: -2, cock: -5 },
      ],
      call: [
        { at: 0.5, aside: -0.012, up: 0.004, lean: -3, turn: -6, tilt: -3, cock: 5 },
        { at: 1, aside: 0.02, up: 0.004, lean: -5, turn: 10, tilt: 5, cock: -9 },
        { at: 2, aside: 0.022, lean: -4, turn: 12, tilt: 5, nod: 3, cock: -10 },
        { at: 2.6, aside: 0.006, turn: 3, cock: -4 },
      ],
      ray: [ // the light goes round the hall out of him, and he goes round with it, as one who shows a view
        { at: 0.6, aside: -0.012, lean: 3, turn: -12, cock: 4 },
        { at: 1, aside: 0.014, lean: -4, turn: 24, tilt: 4, cock: -8 },
        { at: 2, aside: -0.014, lean: -5, turn: -22, tilt: -4, cock: 8 },
        { at: 2.5, aside: -0.004, lean: 2, turn: -6, cock: 3 },
      ],
      stare: [ // he bends down to you, a little to the one side of you and then to the other, to see you better
        { at: 0.5, lean: -3, nod: -2, cock: -4 },
        { at: 1, ahead: 0.012, aside: 0.016, lean: 8, tilt: 5, nod: 2, cock: 10 },
        { at: 1.5, ahead: 0.03, aside: -0.012, up: -0.008, lean: 14, tilt: -4, turn: 6, nod: 1, cock: -12 },
        { at: 2, ahead: 0.034, aside: -0.014, up: -0.01, lean: 16, tilt: -4, turn: 7, nod: 1, cock: -15 },
        { at: 2.5, ahead: 0, lean: -3, cock: -5 },
      ],
      pass: [ // he turns on his heel
        { at: 0.6, turn: 18, cock: 5 },
        { at: 1, turn: -30, cock: -4 },
        { at: 2, turn: -14, lean: -3, cock: -8 },
        { at: 2.6, turn: -3, cock: -3 },
      ],
    },
    blows: {
      nyar_pharaoh: [ // drawn up as a dead king stands in his case; and his brow is bent on you
        { at: 0.6, ahead: -0.01, up: 0.008, lean: -6, nod: -5 },
        { at: 0.9, ahead: -0.012, up: 0.01, lean: -8, nod: -6 },
        { at: 1, ahead: -0.004, lean: 6, nod: 5 },
        { at: 1.6, ahead: -0.022, up: -0.014, lean: 17, nod: 10 },
        { at: 2, ahead: -0.022, up: -0.014, lean: 17, nod: 10 },
        { at: 2.6, lean: 3, nod: -3, cock: 6 },
      ],
      nyar_dream: [ // he hands them down with a bow, as one hands somebody down from a carriage
        { at: 0.6, up: 0.005, lean: -5, turn: -12, tilt: -3 },
        { at: 1, ahead: -0.014, lean: 9, turn: 10, tilt: 5 },
        { at: 2, ahead: -0.026, up: -0.02, lean: 18, turn: 16, tilt: 7, nod: 3, cock: -7 },
        { at: 2.6, lean: 3, turn: 3, cock: -7 },
      ],
    },
  },
  adds: {
    // Seven seconds, and for more than half of them nothing at all. Then the one thing: at first the empty hand is opened to you and his head inclined, pray begin; and once he has shown his pictures, a look into what he holds.
    idle: [{
      from: 190, to: 410,
      does: [
        { bones: HIPS, turn: [0, 5, 0], move: [0.022, -0.004, 0], side: 'own', hold: 0.6 }, // (his weight let onto the one hip for it)
        { bones: TRUNK, turn: [1.5, 6, -3], side: 'own', from: 0.03, hold: 0.55 },
        { bones: WORKS, turn: [0, 200, 0], side: 'own', hold: 0 },
        { bones: ARM_L, turn: [-15, 0, 6], side: 'own', to: 0.92, hold: 0.5 },
        { bones: FORE_L, turn: [-20, 14, -20], side: 'own', from: 0.03, to: 0.96, hold: 0.5 },
        { bones: HAND_L, turn: [-8, 8, -38], side: 'own', from: 0.07, hold: 0.5 },
        { bones: HEAD, turn: [6, 0, 11], side: 'own', from: 0.1, to: 0.96, hold: 0.45 },
      ],
    }],
    'idle@1': [{ from: 232, to: 408, does: LOOKS_IN(0, 1) }],
    speak: [ // a mellow voice: he opens a thing before you, and holds up another to be looked at
      {
        from: 6, to: 84,
        does: [ // (so that it is the same gift from his hip, and from beside his face, where that hand waits once his pictures are shown)
          { bones: ARM_L, turn: [-15, 0, 6], side: 'own', to: 0.92, hold: 0.4 },
          { bones: FORE_L, turn: [-12, 20, -34], side: 'own', from: 0.03, to: 0.96, hold: 0.4 },
          { bones: HAND_L, turn: [-8, 10, -50], side: 'own', from: 0.07, hold: 0.4 },
          { bones: HEAD, turn: [5, 0, 7], side: 'own', from: 0.1, hold: 0.35 },
          { bones: TRUNK, turn: [1, 5, 0], side: 'own', hold: 0.4 },
        ],
      },
      { from: 80, to: 164, does: [...LOOKS_IN(0, 1).filter(({ bones }) => bones !== WORKS), { bones: TRUNK, turn: [0, -4, 0], side: 'own', hold: 0.4 }] }, // (its rings are let be: they would jerk from word to word)
    ],
    arrive: [
      { // what he has put together is turned about before his eyes, and the rest of him is bent to it a little
        from: 222, to: 340,
        does: [
          { bones: TRUNK, turn: [5, -6, 0], side: 'own', hold: 0.55 },
          { bones: HEAD, turn: [6, -5, -6], side: 'own', from: 0.06, hold: 0.5 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.016, 0, 0], side: 'own', hold: 0.5 },
        ],
      },
      { // "Ah. You came. I did so hope you would": and he has a bow for you, with the hand that is empty
        from: 330, to: 462,
        does: [
          { bones: TRUNK, turn: [13, 4, 0], side: 'own', from: 0.04, to: 0.9, hold: 0.4 },
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.01, -0.03], side: 'own', from: 0.02, to: 0.92, hold: 0.4 },
          { bones: HEAD, turn: [4, 0, 8], side: 'own', from: 0.12, hold: 0.45 },
          { bones: ARM_L, turn: [-4, 0, 20], side: 'own', from: 0.06, to: 0.94, hold: 0.45 },
          { bones: FORE_L, turn: [-10, 50, -24], side: 'own', from: 0.1, to: 0.97, hold: 0.45 },
          { bones: HAND_L, turn: [-4, 14, -50], side: 'own', from: 0.14, hold: 0.45 },
        ],
      },
    ],
    'phase@1': [
      { // the hand goes up, and he with it; and it is dark
        from: 14, to: 84,
        does: [
          { bones: TRUNK, turn: [-4, 8, 4], side: 'own', to: 0.9, hold: 0.45 },
          { bones: HEAD, turn: [-4, 8, 0], side: 'own', from: 0.08, hold: 0.45 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.018, 0, 0], side: 'own', hold: 0.45 },
        ],
      },
      { // he looks down at what is on it, as at a thing he is fond of
        from: 98, to: 168,
        does: [
          { bones: TRUNK, turn: [8, 9, 0], side: 'own', to: 0.94, hold: 0.5 },
          { bones: HIPS, turn: [0, 0, 0], move: [0.02, 0, -0.022], side: 'own', to: 0.96, hold: 0.55 },
          { bones: HEAD, turn: [13, 0, 5], side: 'own', from: 0.08, hold: 0.45 },
          { bones: ARM_L, turn: [-10, 0, -6], side: 'own', from: 0.06, hold: 0.45 },
        ],
      },
      { // and at you, to see how you like it
        from: 150, to: 232,
        does: [
          { bones: TRUNK, turn: [3, -9, -4], side: 'own', from: 0.04, to: 0.94, hold: 0.45 },
          { bones: HIPS, turn: [0, 0, 0], move: [-0.02, 0, 0], side: 'own', hold: 0.5 },
          { bones: HEAD, turn: [2, 4, 14], side: 'own', from: 0.12, hold: 0.45 },
          { bones: ARM_R, turn: [-14, 0, -10], side: 'own', from: 0.06, to: 0.9, hold: 0.45 },
          { bones: FORE_L, turn: [-14, 0, -24], side: 'own', from: 0.14, hold: 0.4 },
        ],
      },
    ],
    phase: [{ // he bends to it with all of his back, as one does who takes off his hat to somebody (his hands and his head go with that: they have hold of each other)
      from: 34, to: 112,
      does: [
        { bones: TRUNK, turn: [-4, 4, 0], side: 'own', to: 0.5, hold: 0.4 },
        { bones: TRUNK, turn: [11, 0, 0], side: 'own', from: 0.34, hold: 0.4 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.012, -0.03], side: 'own', from: 0.3, hold: 0.4 },
      ],
    }, { // folded up to a parcel of his own linen he is not still in it: it is turned about, and wrung, and something in there is at all its corners
      from: 116, to: 204,
      does: [
        { bones: HIPS, turn: [0, 150, 0], side: 'own', hold: 0 },
        { bones: HIPS, turn: [16, 0, 20], side: 'own', beats: 2.5, late: 0.05 },
        { bones: TRUNK, turn: [0, 24, 14], side: 'own', beats: 4, late: 0.06 },
        { bones: /^(hips|spine|chest|tail\w+)$/, turn: [0, 0, 0], size: [0.3, 0.3, 0.3], side: 'own', beats: 6, late: 0.01 },
      ],
    }],
    stagger: [ // he finds that he has been moved, and it delights him
      { from: 0, to: 24, does: [{ bones: TRUNK, turn: [-9, 0, 0], side: 'own', to: 0.96, hold: 0.45 }, { bones: HEAD, turn: [-11, 0, 0], side: 'own', from: 0.06, hold: 0.45 }, { bones: ARM_L, turn: [0, 0, 16], side: 'own', hold: 0.4 }] },
      { from: 14, to: 34, does: [{ bones: HEAD, turn: [5, 0, 10], side: 'own', hold: 0.35 }, { bones: TRUNK, turn: [6, 0, 0], side: 'own', from: 0.05, to: 0.95, hold: 0.3 }] },
    ],
    death: [{ // "Every ending is a door, little sleeper": he bows you through it, his instrument held wide
      from: 24, to: 74,
      does: [
        { bones: TRUNK, turn: [14, 0, 0], side: 'own', from: 0.04, hold: 0.5 },
        { bones: HIPS, turn: [0, 0, 0], move: [0, -0.025, -0.045], side: 'own', hold: 0.5 },
        { bones: ARM_R, turn: [10, 0, -26], side: 'own', from: 0.08, hold: 0.45 },
        { bones: HEAD, turn: [-20, 0, 9], side: 'own', from: 0.16, hold: 0.5 }, // (and out of his bow he is looking at you)
      ],
    }],
    summon: [{ // the hand is held out to them higher, and he has his face from it: he knows who comes
      from: 6, to: 70,
      does: [
        { bones: ARM_L, turn: [-34, 0, 40], side: 'own', from: 0.02, to: 0.95, hold: 0.5 },
        { bones: FORE_L, turn: [-26, 0, 0], side: 'own', from: 0.06, hold: 0.5 },
        { bones: HEAD, turn: [2, -14, 0], side: 'own', from: 0.12, to: 0.96, hold: 0.5 },
        { bones: ARM_R, turn: [16, 0, 0], side: 'own', from: 0.1, hold: 0.45 },
      ],
    }],
    nyar_glare: [
      { from: 2, to: 33, does: [{ bones: HEAD, turn: [-6, -26, 0], side: 'own', hold: 0.5 }, { bones: TRUNK, turn: [-2, -8, 0], side: 'own', from: 0.04, hold: 0.45 }] }, // something else amuses him
      { from: 48, to: 81, does: [{ bones: HEAD, turn: [0, 0, 13], side: 'own', hold: 0.4 }, { bones: ARM_R, turn: [-12, 0, -6], side: 'own', from: 0.05, hold: 0.35 }] },
    ],
    nyar_sparks: [{ // you are to see where they go
      from: 40, to: 86,
      does: [
        ...PRAY(0, 1, 0.45),
        { bones: HEAD, turn: [6, 15, 0], side: 'own', from: 0.06, hold: 0.4 },
        { bones: TRUNK, turn: [2, 4, 0], side: 'own', hold: 0.45 },
        { bones: ARM_R, turn: [0, -14, 8], side: 'own', hold: 0.5 }, // (what he holds up is clear of his crown)
      ],
    }],
    nyar_instruments: [{ from: 44, to: 77, does: [{ bones: HEAD, turn: [0, 0, 11], side: 'own', hold: 0.4 }, ...PRAY(0.04, 1, 0.35), { bones: ARM_R, turn: [4, -20, 0], side: 'own', hold: 0.45 }] }],
    nyar_pharaoh: [{ // his empty hand is laid across his breast, and what he holds before the other shoulder, as they all lie
      from: 2, to: 38,
      does: [
        { bones: ARM_R, turn: [-10, 0, -5], side: 'own', hold: 0.5 }, // (this one holds what it holds before its shoulder, as theirs do the flail)
        { bones: ARM_L, turn: [-16, -10, 0], side: 'own', hold: 0.5 },
        { bones: FORE_L, turn: [-30, -30, 0], side: 'own', from: 0.04, hold: 0.5 },
      ],
    }, { // the hand stays laid across his breast, as the dead have theirs, until they are risen
      from: 30, to: 79,
      does: [
        { bones: ARM_L, turn: [-8, 0, -4], side: 'own', hold: 0.6 },
        { bones: FORE_L, turn: [-16, -50, 0], side: 'own', from: 0.03, hold: 0.58 },
        { bones: HEAD, turn: [4, 0, -5], side: 'own', from: 0.16, hold: 0.5 },
      ],
    }],
    nyar_fan: [{ from: 4, to: 40, does: [{ bones: TRUNK, turn: [0, -10, -4], side: 'own', hold: 0.5 }, { bones: HEAD, turn: [0, 6, 0], side: 'own', from: 0.05, hold: 0.45 }, { bones: ARM_L, turn: [8, 0, 10], side: 'own', from: 0.08, hold: 0.45 }] }],
    nyar_fan_2: [{ from: 24, to: 59, does: [{ bones: TRUNK, turn: [3, -9, 0], side: 'own', hold: 0.4 }, { bones: HEAD, turn: [4, 6, 11], side: 'own', from: 0.08, hold: 0.4 }, { bones: ARM_R, turn: [14, 0, -10], side: 'own', from: 0.04, hold: 0.4 }] }],
    nyar_eye: [{ // what he holds is put behind him, and his hand is at his breast: there is only you
      from: 8, to: 84,
      does: [
        { bones: ARM_R, turn: [22, 0, -10], side: 'own', hold: 0.55 },
        { bones: ARM_L, turn: [-10, 0, -4], side: 'own', from: 0.05, hold: 0.5 },
        { bones: FORE_L, turn: [-30, -40, 0], side: 'own', from: 0.08, hold: 0.5 },
      ],
    }],
    nyar_screen: [{ // the one arm rises as the other sinks, after the light
      from: 44, to: 104,
      does: [
        { bones: ARM_L, turn: [0, 0, 13], side: 'own', beats: 1 },
        { bones: ARM_R, turn: [0, 0, 13], side: 'own', beats: 1, from: 0.05 },
        { bones: HEAD, turn: [0, -12, 0], side: 'own', beats: 1, from: 0.08 },
      ],
    }],
  },
  hurt: hurt(LOW),
  later: [{ from: 1, hurt: hurt(HIGH) }], // (from the pictures on his hand waits by his face)
  habits: [ // He stands as he stands. But as he walks he lectures: the empty hand turns out to show you; he looks into what he carries; and he inclines his crown to the one side, to people who are not there.
    { every: [3, 6], over: 2.4, until: 1, does: PRAY(0, 1) },
    { every: [3, 6], over: 2.4, from: 1, does: PRAY(0, 1, 0.4, true) },
    { every: [5, 9], over: 2.6, does: LOOKS_IN(0, 1) },
    { every: [6, 11], over: 2.4, does: [{ bones: HEAD, turn: [7, 26, 0], hold: 0.4 }, { bones: TRUNK, turn: [2, 6, 0], from: 0.03, hold: 0.4 }] },
  ],
};
