/**
 * "A sickened, sensitive shadow writhing in hands that are not hands": he has taken off his face, and what wore it has a hole there, and ten
 * hands. It is the same god as the one who showed the pictures, and has the same courtesies: pray go on; a crown set straight; an empty hand
 * turned out for you to look in. Only the hands that do them are the wrong ones, and there are too many, and there is no crown and no chin.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { many } from '../motionRigs';
import type { LegRig, Motion, MotionAdd, MotionStroke } from '../motionTypes';

// Its hands by what they are to it: on its left 0 (hangs wide), 2 (held before its breast: it had the face), 4 and 8 (on the floor), 6 (out of the
// hollow); on its right 1 (held out to you, palm up), 3 (low, ahead), 5 and 9 (on the floor), 7 (out of the hollow).
type Turn = MotionStroke['turn'];
type When = Pick<MotionStroke, 'from' | 'to' | 'hold' | 'beats'>;

const HIPS = /^hips$/;
const TRUNK = /^(spine|chest)$/;
const HOOD = /^hood$/;
const NONE: Turn = [0, 0, 0];

/** `along`: turned to the way a blow came. */
const body = (bones: RegExp, turn: Turn, when: When = {}, along = false, move?: Turn): MotionStroke => ({ bones, turn, side: 'own', ...when, ...(along && { along }), ...(move && { move }) });

/** One of its arms: the upper, then the fore, then the hand, each a little after the one that bears it. */
const arm = (k: number, up: Turn, fore: Turn, hand: Turn = NONE, { from = 0, to = 1, hold = 0.45 }: When = {}): readonly MotionStroke[] => {
  const over = to - from;
  return [
    { bones: new RegExp(`^up_${k}$`), turn: up, side: 'own', from, to: to - 0.06 * over, hold },
    { bones: new RegExp(`^fore_${k}$`), turn: fore, side: 'own', from: from + 0.04 * over, to: to - 0.03 * over, hold },
    { bones: new RegExp(`^hand_${k}$`), turn: hand, side: 'own', from: from + 0.08 * over, to, hold },
  ];
};

/** As it goes aside from a blow: said for one it goes to its left from. */
const flung = (bones: RegExp, turn: Turn, from: number, to: number): MotionStroke => ({ bones, turn, side: 'struck', from, to, hold: 0.12 });
const [SIDE, FAR] = ['struck', 'far'] as const; // (the hands on either side of it alike)

/** The Pharaoh's own gesture, by a hand that is not his: it is opened to you, palm up. */
const PRAY = (when: When = {}): readonly MotionStroke[] => arm(1, [-12, 8, -14], [-8, -24, 0], [10, -14, 0], when);

/** A hand out of the hollow is put up to where a crown would be, to set it straight. */
const CROWN = (when: When = {}): readonly MotionStroke[] => arm(6, [-60, 0, 0], [0, 0, 50], [0, 0, 30], when);

/** A hand is laid along a chin that it has not got. */
const CHIN = (when: When = {}): readonly MotionStroke[] => arm(2, [0, 0, 26], [-35, 0, 14], NONE, when);

/** The two in the hollow go to and fro as weed does, each in its own time: a blow is no affair of theirs. */
const SWAYS = (beats: number): readonly MotionStroke[] => [
  body(/^up_6$/, [-14, 12, 0], { beats }), body(/^fore_6$/, [0, 0, 26], { beats, from: 0.08 }),
  body(/^up_7$/, [-12, -14, 0], { beats: -beats, from: 0.05 }), body(/^fore_7$/, [-26, 0, 12], { beats: -beats, from: 0.14 }),
];

/** It has nothing to see by: as it goes, its free hands are put out ahead of it by turns and feel the way, and the hollow goes from side to side. */
const GROPES = (round: number): readonly MotionAdd[] => {
  const turn = (bones: RegExp, by: Turn, from: number, beats = 1): MotionStroke => body(bones, by, { beats, from, to: 1 + from });
  return [{ from: 0, to: round, round: true, does: [
    turn(/^up_1$/, [-13, 14, 0], 0), turn(/^fore_1$/, [-16, 0, 0], 0.06), turn(/^hand_1$/, [16, 0, 0], 0.12),
    turn(/^up_0$/, [-12, -16, 0], 0.5), turn(/^fore_0$/, [-26, 0, 0], 0.57), turn(/^hand_0$/, [18, 0, 0], 0.64),
    body(/^fore_3$/, [-20, 0, 0]), turn(/^up_3$/, [-10, 14, 0], 0.3), turn(/^fore_3$/, [-20, 0, 0], 0.37), // (that one hangs low: it is carried a little higher than it waits)
    turn(/^fore_2$/, [10, 14, 0], 0.8),
    turn(HOOD, [0, 0, 7], 0.1), turn(HOOD, [0, 9, 0], 0.2), turn(TRUNK, [0, 0, 2.5], 0.02),
  ] }];
};

const LEGS = (numbers: readonly number[]): LegRig[] => many('palm#', 'up_#', 'hand_#', numbers, (k) => (k % 2 ? -1 : 1), 'fore_#');

export const MOTION: Motion = {
  ...BEAST,
  rig: { hips: 'hips', trunk: ['spine', 'chest'], head: 'hood', legs: LEGS([4, 5, 8, 9]), limbs: /^(up|fore|hand)_[012367]$/ },
  steps: { turn: { hips: 0, chest: 0, feet: 0.4 }, stride: [0.72, 1.32], lift: 0.09 }, // (its hips and the hollow stay on you, whichever way it goes: turned into its way as a beast is, it crossed its hands, and was hoisted up over them at every stride)
  trails: { bones: /^tail[A-Z]+2$/, cloth: true }, // (the hem of what it wears lies on the floor all round it)
  scuttles: /^creep_\d+$/, // (the small hands along that hem)
  carriage: { hips: 5, chest: 5, list: 3.5, sway: 0.016, bob: 0.013, arms: 0, elbow: 0 },
  breath: { every: 4.2, chest: 1.4, shoulders: 0, belly: 0.8, winded: 0.8 },
  shift: { every: [3, 7], over: 1, far: 0.03, list: 3, turn: 3 }, // (a tall thing on four hands: its weight goes from one pair to the other, and is seen to)
  gaze: { chest: 0.14, yaw: 46, up: 20, down: 44, hz: 0.85 },
  waves: [{ bones: /^(up|fore|hand)_[012367]$/, deg: 2.4, every: 3.8, late: 0.17, still: 0.1 }],
  soft: [
    { bones: /^hood$/, hz: 1.8, damp: 0.5, share: 0.22, most: 7 },
    { bones: /^hand_[012367]$/, hz: 2.8, damp: 0.38, share: 0.38, most: 16 },
    { bones: /^(th|in|mi|ri|pi|xx)[12]_[012367]$/, hz: 3.8, damp: 0.34, share: 0.45, most: 18 },
  ],
  slips: 1.2,
  aside: [ // all of it is heaved up off the floor and let down again: the hollow goes last, and every hand that is free is flung out behind it and comes past as it lands
    body(HIPS, NONE, { from: 0, to: 0.3, hold: 0.2 }, false, [0, -0.035, 0]), body(HIPS, NONE, { from: 0.16, to: 0.5, hold: 0.1 }, false, [0, 0.03, 0]), body(HIPS, NONE, { from: 0.4, to: 1, hold: 0.15 }, false, [0, -0.045, 0]),
    flung(TRUNK, [7, 0, 0], 0, 0.34), flung(HOOD, [6, 0, -15], 0.04, 0.5), flung(HOOD, [9, 0, 15], 0.44, 1), flung(TRUNK, [5, 0, 4], 0.42, 1),
    ...[SIDE, FAR].flatMap((side): readonly MotionStroke[] => [
      { ...flung(/^up_[012367]$/, [-10, 0, -24], 0.02, 0.5), side }, { ...flung(/^fore_[012367]$/, [-16, 0, -18], 0.06, 0.55), side },
      { ...flung(/^up_[012367]$/, [8, 0, 17], 0.44, 0.96), side }, { ...flung(/^fore_[012367]$/, [-10, 0, 14], 0.5, 1), side },
    ]),
  ],
  adds: {
    nyar_chaos: [
      { from: 62, to: 95, does: [body(HOOD, [-4, -12, 15], { hold: 0.4 }), ...SWAYS(1)] },
    ],
    nyar_grip: [
      { from: 2, to: 32, does: [body(HOOD, [0, 0, 15], { hold: 0.5 }), ...SWAYS(1)] },
      { // and if you are not in them, it looks to see what is
        from: 54, to: 86,
        does: [body(HOOD, [5, 0, -16], { hold: 0.45 }), ...arm(0, [0, 0, 8], [-10, 34, 0], NONE, { from: 0.06 }), ...arm(1, [0, 0, -6], [-6, -30, 0], NONE, { from: 0.1 }), ...arm(3, [0, 0, -8], [-12, -26, 0], NONE, { from: 0.02 })],
      },
    ],
    nyar_howl: [ // "the mad faceless god howls blindly": not at you, but all about it
      { from: 34, to: 76, does: [body(HOOD, [0, 28, 0], { beats: 1 }), body(HOOD, [0, 0, 19], { beats: 1.5 }), body(TRUNK, [0, -6, 3], { beats: 1, from: 0.06 }), ...SWAYS(2)] },
      { from: 66, to: 98, does: [body(HOOD, [0, 0, 26], { hold: 0.5 }), body(TRUNK, [-3, 0, 7], { hold: 0.45 })] }, // and then it listens
    ],
    nyar_maw: [{ // all of it goes round with what goes round in it; and the two in the hollow beckon
      from: 12, to: 80,
      does: [
        body(HOOD, [8, 0, 0], { beats: 2 }),
        body(HOOD, [0, 0, 12], { beats: 2, from: 0.1 }),
        body(TRUNK, [0, 0, -4], { beats: 2, from: 0.06 }),
        body(/^fore_[67]$/, [-38, 0, 0], { beats: 3 }),
        body(/^hand_[67]$/, [-40, 0, 0], { beats: 3, from: 0.04 }),
      ],
    }],
    nyar_maw_burst: [{ from: 60, to: 93, does: [body(HOOD, [-5, 0, 15], { hold: 0.45 }), body(TRUNK, [-3, 7, 0], { hold: 0.4 }), ...SWAYS(1)] }],
    nyar_stars: [{ // it has its hand out for you to look at them
      from: 56, to: 95,
      does: [...arm(1, [-4, 10, -4], [-52, 14, 0], [14, 0, 0], { hold: 0.4 }), ...arm(0, [-4, -10, 4], [-62, -14, 0], [14, 0, 0], { from: 0.07, hold: 0.4 }), body(HOOD, [-12, 9, 8], { from: 0.04, hold: 0.45 })],
    }],
    nyar_fist: [{ // four hands that were one come apart, and are shaken out
      from: 80, to: 113,
      does: [body(/^hand_[0-3]$/, [0, 26, 14], { beats: 3, from: 0.1 }), body(/^up_0$/, [0, 0, 14], { hold: 0.4 }), body(/^up_1$/, [0, 0, -14], { from: 0.05, hold: 0.4 }), body(HOOD, [4, 0, 15], { from: 0.05, hold: 0.45 })],
    }],
    nyar_unmask: [
      { from: 146, to: 176, does: [body(HOOD, [0, -7, 15], { hold: 0.45 }), body(TRUNK, [3, 0, 3], { hold: 0.45 })] }, // the face, and where it was, are laid to one side together
      { from: 176, to: 209, does: [...PRAY({ hold: 0.35 }), body(HOOD, [4, 0, -14], { from: 0.08, hold: 0.4 })] },
    ],
    stagger: [{ from: 0, to: 37, does: [body(HOOD, [0, 0, 17], { beats: 1 }), ...SWAYS(2), body(TRUNK, [0, -7, 0], { beats: 1, from: 0.05 })] }],
    death: [{ // "Every ending is a door, little sleeper": it shows you through it
      from: 10, to: 58,
      does: [...PRAY({ hold: 0.5 }), body(HOOD, [0, 0, 15], { from: 0.05, hold: 0.5 }), ...arm(0, [-10, 0, 10], [-50, 30, 0], NONE, { from: 0.1, hold: 0.45 })],
    }],
    walk: GROPES(84),
    run: GROPES(78),
  },
  hurt: { // Whatever was cut, the rest of its hands have something to say to it. There is no pain in any of it: there is nobody in there.
    give: 1.3, pain: 0.2, guard: 0, looks: 0.3, dwells: 0.3, slow: 0.72, clip: 0.15, knock: { far: 0.03, hz: 0.9, damp: 1, tilt: 3 },
    shrinks: [{ bones: /^(up|fore|hand)_[67]$/, by: 0.55 }],
    own: [
      { // the cloth caves in upon nothing; and four hands are turned out for you to see, as a conjurer's are: nobody here
        at: /^robe$/, over: 1.01,
        does: [
          body(TRUNK, [-11, 0, 0], { to: 0.3, hold: 0.25 }, true),
          { bones: HIPS, turn: NONE, move: [0, -0.02, -0.04], along: true, to: 0.9, hold: 0.3 },
          body(TRUNK, [9, 0, 0], { from: 0.12, hold: 0.3 }),
          body(HOOD, [-8, 0, 12], { from: 0.2, hold: 0.3 }),
          ...arm(0, [-6, 0, 6], [-98, 40, 0], [14, 0, 0], { from: 0.04, hold: 0.3 }),
          ...arm(1, [-4, 0, -6], [-44, -32, 0], [14, 0, 0], { from: 0.07, hold: 0.3 }),
          ...arm(2, [0, 0, 8], [-4, 40, 0], NONE, { from: 0.11, hold: 0.3 }),
          ...arm(3, [-4, 0, -6], [-76, -34, 0], [14, 0, 0], { from: 0.05, hold: 0.3 }),
        ],
      },
      { // the hollow is knocked askew as a hat is; the two hands that live in it come out, take it by the brim, and set it straight
        at: /^hood$/, over: 1.05,
        does: [
          body(HOOD, [-16, 0, 0], { to: 0.4, hold: 0.3 }, true),
          { bones: HOOD, turn: [0, -12, 17], to: 0.62, hold: 0.45 },
          { bones: HOOD, turn: [0, 4, -8], from: 0.58, hold: 0.3 },
          { bones: TRUNK, turn: [0, -5, 5], to: 0.7, hold: 0.3 },
          ...arm(6, [-44, 16, 0], [-20, -30, 34], [0, 0, 20], { from: 0.16, to: 0.9, hold: 0.3 }),
          ...arm(7, [-50, -14, 0], [-70, 0, -24], [-20, 0, 0], { from: 0.2, to: 0.94, hold: 0.3 }),
        ],
      },
      { // a curtsey, the hem held out to either side with the tips of the fingers
        at: /^skirt$/, over: 1.05,
        does: [
          { bones: HIPS, turn: [0, 0, 0], move: [0, -0.05, -0.02], from: 0.04, to: 0.94, hold: 0.3 },
          body(TRUNK, [9, 0, 0], { from: 0.08, hold: 0.3 }),
          body(HOOD, [-9, 0, -14], { from: 0.16, hold: 0.3 }),
          ...arm(0, [10, 0, 16], [26, 0, 22], [0, 0, 18], { from: 0.04, hold: 0.3 }),
          ...arm(3, [10, 0, -16], [26, 0, -20], [0, 0, -18], { from: 0.07, hold: 0.3 }),
        ],
      },
      { // it is turned half about by the shoulder, looks along that at the place, and the long hand, that hangs there, comes round and flicks at it as at a little dust
        at: /^cape$/, over: 1.1,
        does: [
          { bones: TRUNK, turn: [-3, 26, -5], along: true, to: 0.92, hold: 0.35 },
          { bones: HOOD, turn: [-6, 20, 14], from: 0.1, hold: 0.35 },
          ...arm(0, [-46, 0, 20], [-64, 30, 0], NONE, { from: 0.06, hold: 0.45 }),
          body(/^hand_0$/, [0, 30, 20], { from: 0.26, to: 0.84, beats: 3 }),
          ...arm(1, [26, -16, -14], [10, 0, 0], NONE, { from: 0.04, hold: 0.35 }),
        ],
      },
      { // the long one is flung behind it, and comes back shaken from the wrist, as a hand is that has touched a stove
        at: /^arm0$/, over: 1.01,
        does: [
          body(/^up_0$/, [34, 30, 0], { to: 0.42, hold: 0.35 }),
          body(TRUNK, [0, 13, 5], { to: 0.9, hold: 0.3 }),
          ...arm(0, [-14, 0, 14], [-66, 0, 0], NONE, { from: 0.3, hold: 0.3 }),
          body(/^hand_0$/, [0, 0, 34], { from: 0.42, to: 0.9, beats: 3 }),
          body(HOOD, [8, 14, -8], { from: 0.24, hold: 0.3 }),
        ],
      },
      { // the offered hand is beaten down, and is offered again, further: pray go on
        at: /^arm1$/, over: 1.01,
        does: [
          body(/^up_1$/, [34, 0, 0], { to: 0.34, hold: 0.25 }),
          ...arm(1, [-10, 6, -12], [2, -24, 0], [14, -10, 0], { from: 0.28, hold: 0.3 }),
          body(TRUNK, [8, -10, 4], { from: 0.2, hold: 0.3 }),
          body(HOOD, [0, 0, 16], { from: 0.3, hold: 0.3 }),
        ],
      },
      { // the one that had the face is put to the hollow, as a cut finger is to a mouth
        at: /^arm2$/, over: 1.01,
        does: [
          ...arm(2, [-14, -18, 30], [-36, -14, 22], [0, 0, 20], { from: 0.02, hold: 0.3 }),
          body(HOOD, [17, 9, 0], { from: 0.08, hold: 0.3 }),
          body(TRUNK, [3, 9, 0], { hold: 0.3 }),
        ],
      },
      { // that one is hidden behind its back; and another wags a finger at you
        at: /^arm3$/, over: 1.05,
        does: [
          ...arm(3, [14, -58, 0], [20, -66, 0], NONE, { hold: 0.45 }),
          body(TRUNK, [-3, -15, 0], { hold: 0.3 }),
          ...arm(1, [-20, 14, 0], [-46, 0, 0], NONE, { from: 0.14, hold: 0.3 }),
          body(/^fore_1$/, [0, 0, 20], { from: 0.28, to: 0.88, beats: 3 }),
          body(HOOD, [2, 8, 9], { from: 0.12, hold: 0.3 }),
        ],
      },
      { // it shakes its fingers out, one wrist gone quite loose
        at: /^hand0$/, over: 0.9,
        does: [...arm(0, [-10, 0, 8], [-46, 0, 0], [30, 0, 0], { hold: 0.3 }), body(/^hand_0$/, [0, 30, 0], { from: 0.12, to: 0.86, beats: 4 }), body(HOOD, [9, 11, 0], { from: 0.08, hold: 0.3 })],
      },
      { // it is turned over, and back, and over, as one who looks at a ring
        at: /^hand1$/, over: 1.05,
        does: [
          body(/^hand_1$/, [32, 0, 0], { to: 0.26, hold: 0.25 }),
          ...arm(1, [-16, 22, 0], [-22, 20, 0], NONE, { from: 0.1, hold: 0.3 }),
          body(/^hand_1$/, [0, 0, 58], { from: 0.22, to: 0.94, beats: 1.5 }),
          body(HOOD, [13, -12, 9], { from: 0.12, hold: 0.3 }),
        ],
      },
      { // it is held up above all the rest, out of your reach
        at: /^(hand2|face)$/, over: 1.01,
        does: [...arm(2, [-30, 0, 42], [-26, 34, 0], [-10, 0, 0], { hold: 0.3 }), body(TRUNK, [-5, -9, 7], { hold: 0.3 }), body(HOOD, [-9, 13, 0], { from: 0.1, hold: 0.3 })],
      },
      { // another takes it, and pats it
        at: /^hand3$/, over: 1.05,
        does: [
          ...arm(3, [-10, 18, 0], [-32, 10, 0], NONE, { hold: 0.3 }),
          ...arm(1, [12, 26, 6], [24, 14, 0], [30, 0, 0], { from: 0.08, hold: 0.3 }),
          body(/^fore_1$/, [13, 0, 0], { from: 0.28, to: 0.86, beats: 3 }),
          body(HOOD, [15, -12, 0], { from: 0.1, hold: 0.3 }),
          body(TRUNK, [5, -8, 0], { hold: 0.3 }),
        ],
      },
      { // swallowed, arm and all; and the other looks out to see who knocked
        at: /^(arm|hand)6$/, over: 0.94,
        does: [body(HOOD, [-13, -12, 8], { to: 0.9, hold: 0.3 }), ...arm(7, [-34, -20, 0], [-74, 0, 0], NONE, { from: 0.16, hold: 0.3 }), body(/^hand_7$/, [0, 0, 24], { from: 0.34, to: 0.88, beats: 2 })],
      },
      {
        at: /^(arm|hand)7$/, over: 0.94,
        does: [body(HOOD, [-13, 12, -8], { to: 0.9, hold: 0.3 }), ...arm(6, [-34, 24, 0], [-26, 20, 20], NONE, { from: 0.16, hold: 0.3 }), body(/^hand_6$/, [0, 0, 24], { from: 0.34, to: 0.88, beats: 2 })],
      },
      { // the two in front give, and it goes down on them as one does who has missed a stair; a hand above goes out to catch it
        at: /^arm[45]$/, over: 0.94,
        does: [
          { bones: HIPS, turn: [7, 0, 0], move: [0.03, -0.055, 0.02], to: 0.94, hold: 0.3 },
          { bones: TRUNK, turn: [11, -6, -5], from: 0.02, to: 0.96, hold: 0.3 },
          body(HOOD, [-22, 0, 0], { from: 0.08, hold: 0.3 }),
          { bones: /^up_[03]$/, turn: [-18, 0, 12], from: 0.04, hold: 0.3 },
          { bones: /^fore_[03]$/, turn: [-22, 0, 8], from: 0.08, hold: 0.3 },
          { bones: /^up_[12]$/, turn: [0, 0, -30], side: 'far', from: 0.08, hold: 0.3 },
        ],
      },
      { // one at the side: it lists over on that, and every arm of the other side is flung up for balance
        at: /^arm[89]$/, over: 0.98,
        does: [
          { bones: HIPS, turn: [0, 0, -6], move: [0.035, -0.035, 0], to: 0.94, hold: 0.3 },
          { bones: TRUNK, turn: [0, 0, -9], to: 0.95, hold: 0.3 },
          { bones: HOOD, turn: [0, 0, 16], from: 0.08, hold: 0.3 },
          { bones: /^up_[0123]$/, turn: [-10, 0, -38], side: 'far', from: 0.05, hold: 0.3 },
          { bones: /^fore_[0123]$/, turn: [-16, 0, -16], side: 'far', from: 0.1, hold: 0.3 },
        ],
      },
      { // the fingers under the hem: it bends over sideways with all of its back, to look what is under there
        at: /^creeps$/, over: 1.05,
        does: [
          { bones: HIPS, turn: NONE, move: [-0.03, 0, 0], to: 0.94, hold: 0.5 },
          { bones: TRUNK, turn: [7, 4, -12], from: 0.03, to: 0.96, hold: 0.3 },
          { bones: HOOD, turn: [12, 6, -16], from: 0.08, hold: 0.3 },
          { bones: /^up_[03]$/, turn: [-10, 0, 20], from: 0.04, hold: 0.3 },
          { bones: /^up_[12]$/, turn: [0, 0, -18], side: 'far', from: 0.1, hold: 0.42 },
        ],
      },
      { // its fingers, trodden on, in front: it takes them from under your foot and bends aside over them, its hollow still on you, and another hand is shaken at you
        at: /^hand[45]$/, over: 1.05,
        does: [
          { bones: HIPS, turn: NONE, move: [-0.03, 0.01, -0.03], to: 0.94, hold: 0.3 },
          { bones: TRUNK, turn: [5, 9, -9], from: 0.02, to: 0.96, hold: 0.3 },
          { bones: HOOD, turn: [-16, -4, 17], from: 0.07, to: 0.9, hold: 0.35 },
          ...arm(1, [-22, 10, 0], [-58, 0, 0], NONE, { from: 0.06, hold: 0.45 }),
          body(/^hand_1$/, [0, 0, 32], { from: 0.2, to: 0.9, beats: 3 }),
        ],
      },
      { // and at the side: it draws itself up to its whole height at the liberty, and looks down that hollow at you, its free hands spread
        at: /^hand[89]$/, over: 1.1,
        does: [
          { bones: HIPS, turn: [-4, 0, 0], move: [-0.02, 0.045, -0.02], to: 0.94, hold: 0.35 },
          { bones: TRUNK, turn: [-10, 0, -3], from: 0.02, to: 0.96, hold: 0.35 },
          body(HOOD, [-14, 0, 0], { from: 0.05, to: 0.66, hold: 0.35 }),
          body(HOOD, [12, 0, 9], { from: 0.5, hold: 0.3 }),
          ...arm(0, [-8, -6, 22], [-58, 20, 0], [16, 0, 0], { from: 0.1, hold: 0.4 }),
          ...arm(3, [-8, 6, -22], [-50, -20, 0], [16, 0, 0], { from: 0.14, hold: 0.4 }),
        ],
      },
    ],
  },
  habits: [
    { // a floor is a thing to be read: it goes down over its front hands, and the low one is drawn across the boards with its fingers running, and back
      every: [5, 9], over: 2.6,
      does: [
        body(HIPS, [5, 0, 0], { to: 0.94, hold: 0.45 }, false, [-0.03, -0.03, 0.01]), body(TRUNK, [7, -6, 4], { from: 0.03, hold: 0.45 }), body(HOOD, [-16, 8, 13], { from: 0.1, hold: 0.45 }),
        ...arm(3, [-20, 0, 0], [12, 0, 0], [-16, 0, 0], { hold: 0.55 }), body(/^up_3$/, [0, 24, 0], { from: 0.14, to: 0.94, beats: 1.5 }), body(/^(in|mi|ri|pi|xx)1_3$/, [26, 0, 0], { from: 0.16, to: 0.92, beats: 6 }),
      ],
    },
    { // and at its side the long one goes down to see what it is standing on, as a hand does that gropes for a dropped ring
      every: [6, 10], over: 2.4,
      does: [
        ...arm(0, [22, 0, 20], [34, 0, 10], [-20, 0, 0], { hold: 0.5 }), body(/^fore_0$/, [0, 26, 0], { from: 0.2, to: 0.9, beats: 2 }),
        body(HIPS, [0, 0, -5], { to: 0.94, hold: 0.45 }, false, [0.03, -0.03, -0.01]), body(TRUNK, [5, 10, -8], { from: 0.03, hold: 0.45 }), body(HOOD, [-6, 16, 8], { from: 0.08, hold: 0.45 }),
      ],
    },
    { every: [3, 6], over: 1.7, does: [...PRAY(), body(HOOD, [3, 0, 13], { from: 0.1, hold: 0.45 }), body(TRUNK, [2, -3, 0], { hold: 0.45 })] },
    { every: [6, 10], over: 1.7, does: [...CROWN(), body(HOOD, [0, 0, -9], { from: 0.05, to: 0.7, hold: 0.4 })] },
    { every: [6, 11], over: 2.2, does: [...CHIN({ hold: 0.6 }), body(HOOD, [4, 9, 14], { from: 0.08, hold: 0.55 })] },
    { every: [7, 12], over: 2.2, does: [...arm(0, [-16, -22, 0], [-62, 0, 0], NONE, { hold: 0.6 }), body(/^hand_0$/, [0, 0, 55], { from: 0.2, to: 0.9, beats: 1 }), body(HOOD, [10, 13, -6], { from: 0.07, hold: 0.55 })] }, // it turns a hand over, as one who looks at a ring
  ],
};
