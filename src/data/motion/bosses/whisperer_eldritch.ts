/**
 * One of the Outer Ones: a light, hard, jointed thing held up by its wings, all its limbs hanging under it and coming after it. It is never
 * at rest: the wings buzz, the feelers go, the nippers work, one limb or another is drawn up and let down.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import type { Motion, MotionAdd, MotionStroke } from '../motionTypes';

const [ABDOMEN, FEELERS, WEB] = [/^abd[1-4]$/, /^feel[LMR]\d$/, /^wingF\d[LR]$/];

/** Both wings beaten over what the clip has them do, `beats` times: the right a little behind the left, their fingers last. `deg`: more than nought begins upward. */
const beat = (deg: number, beats: number, from: number, to: number, hold = 0.3): MotionStroke[] => {
  const late = (share: number): number => from + share * (to - from);
  return [
    { bones: /^wingArmL$/, turn: [0, 0, deg], side: 'own', from, to: late(0.94), beats, hold },
    { bones: /^wingArmR$/, turn: [0, 0, -deg], side: 'own', from: late(0.06), to, beats, hold },
    { bones: WEB, turn: [0, 0, deg * 0.45], side: 'pair', from: late(0.05), to, beats, hold },
  ];
};

/** A nipper opened (its finger is hinged like a crab's), and worked to and fro if there are `beats`. */
const gape = (deg: number, from: number, to: number, beats?: number, side: MotionStroke['side'] = 'pair'): MotionStroke => ({ bones: /^nipA[LR]$/, turn: [0, 0, -deg], side, from, to, beats });

const BEAT = 40; // frames from one stroke of its wings to the next, in both the loops it hangs in: they are up at 30 and down at 10

/**
 * What a stroke of the wings does to the rest of it, round after round of a loop `frames` long. Its clips had it sink as they beat down; it
 * is hauled up by that, and drops as they are lifted. Hauled, its head is pressed down and what hangs from it is drawn out straight under
 * it; let drop, all of that floats out and up, the ends last.
 */
const heave = (frames: number): readonly MotionAdd[] => {
  const beats = frames / BEAT;
  const from = (peak: number): { from: number; to: number } => ({ from: (peak - BEAT / 4) / frames, to: (peak - BEAT / 4) / frames + 1 }); // (the frame at which it is furthest, first)
  const late = 2.5 / frames;
  return [{ from: 0, to: frames, round: true, does: [
    { bones: /^thorax$/, turn: [0, 0, 0], move: [0, 0.026, 0], beats, ...from(11) },
    { bones: /^thorax$/, turn: [-2.4, 0, 0], beats, ...from(0) },
    { bones: /^head$/, turn: [3.4, 0, 0], beats, ...from(0) },
    { bones: ABDOMEN, turn: [-2.6, 0, 0], beats, ...from(17), late },
    { bones: /^leg[BC][LR][1-3]$/, turn: [-2.6, 0, 3.6], side: 'pair', beats, ...from(18), late },
    { bones: /^legA[LR][1-3]$/, turn: [-1.8, 0, 2.2], side: 'pair', beats, ...from(16), late },
  ] }];
};

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'thorax', trunk: [], hung: ['abd1', 'abd2', 'abd3', 'abd4'], head: 'head', limbs: /^(leg[ABC][LR]\d|nip[ABC][LR]|abd\d)$/, follows: 0.05 },
  skin: [
    { of: /^feel[LMR]\d$/, not: /^thorax$/, folds: 5 },
    { of: /^head$/, not: /^thorax$/, folds: 3 },
    { of: /^wing/, not: /^thorax$/, folds: 4 },
  ],
  bends: [{ bones: /^feel[LMR]\d$/, most: 22 }],
  hover: { far: 0.017, up: 0.024, every: 3.2 },
  gaze: { chest: 0.3, yaw: 32, up: 22, down: 26, hz: 2.2 }, // (it has no face to turn on you: further than this the rings of its head part from those of its neck)
  lean: { start: 0.75, pace: 17, most: 21 },
  waves: [
    { bones: ABDOMEN, deg: 4, every: 3.4, late: 0.17, deeper: 1.15 },
    { bones: /^legA[LR][1-3]$/, deg: 4.5, every: 3.3, late: 0.2, still: 0.1 },
    { bones: /^leg[BC][LR][1-3]$/, deg: 7.5, every: 2.6, late: 0.22, still: 0.2 },
    { bones: /^leg[ABC][LR]1$/, deg: 3.6, every: 1.15, late: 0.3, still: 0.1 }, // (its wings shake what hangs from it)
    { bones: /^leg[BC][LR]3$/, deg: 6, every: 1.45, late: 0.3, still: 0.1 },
  ],
  swells: [{ bones: ABDOMEN, much: 0.045, every: 1.5, late: 0.13, tall: 0.4 }],
  soft: [
    { bones: /^head$/, hz: 3, damp: 0.5, share: 0.25, most: 9 },
    { bones: ABDOMEN, hz: 2.6, damp: 0.34, share: 0.3, most: 11 },
    { bones: /^(legA[LR][23]|nipA[LR])$/, hz: 3.6, damp: 0.42, share: 0.2, most: 10 }, // (what it strikes with it has a hold of)
    { bones: /^(leg[BC][LR][123]|nip[BC][LR])$/, hz: 2.8, damp: 0.3, share: 0.42, most: 18 },
  ],
  adds: {
    // (In the game it hangs and goes in this one loop.) What is free of its limbs is carried well out behind it, and every stroke of the wings throws it on.
    fly: [...heave(80), { from: 0, to: 80, round: true, does: [
      { bones: /^legB[LR]1$/, turn: [11, 0, 8], side: 'pair' },
      { bones: /^legC[LR]1$/, turn: [15, 0, 4], side: 'pair' },
      { bones: /^thorax$/, turn: [0, 0, 0], move: [0, 0.022, 0.018], beats: 2, from: 0.04, to: 1.04 },
      { bones: /^thorax$/, turn: [4, 0, 0], beats: 2, from: -0.06, to: 0.94 },
    ] }],
    idle: heave(160),
    // It puts its head out at you and lays it over, one nipper before it; and with the voice its wings buzz and its hanging body throbs.
    whisperer_buzz: [
      { from: 2, to: 86, does: [
        { bones: /^thorax$/, turn: [13, 7, 10], move: [0, -0.012, 0.03], hold: 0.45 },
        { bones: /^head$/, turn: [3, 3, 6], from: 0.08, hold: 0.45 },
        { bones: ABDOMEN, turn: [-8, 0, 4], from: 0.05, hold: 0.45, late: 0.03 },
        { bones: /^legAL1$/, turn: [-26, -12, 0], side: 'own', from: 0.06, hold: 0.4 },
        { bones: /^legAL3$/, turn: [-24, 0, -10], side: 'own', from: 0.1, hold: 0.4 },
        { bones: /^legAR[12]$/, turn: [5, 0, 9], side: 'own', from: 0.1, hold: 0.4 },
        { bones: /^leg[BC]L[13]$/, turn: [-12, 0, -9], side: 'own', from: 0.08, hold: 0.4, late: 0.04 },
        { bones: FEELERS, turn: [-7, 5, 0], side: 'own', beats: 4, from: 0.12, hold: 0.4, late: 0.05 },
      ] },
      { from: 20, to: 60, does: [
        ...beat(8, 7, 0, 1, 0.6),
        { bones: /^thorax$/, turn: [2, 7, 5], move: [0.012, 0, 0], beats: 1, hold: 0.4 },
        { bones: /^head$/, turn: [0, -3, 3], beats: 1, from: 0.08, hold: 0.4 },
        { bones: /^legA[LR]1$/, turn: [-9, 7, 0], side: 'own', beats: 1.5, from: 0.04, hold: 0.4 },
        { bones: ABDOMEN, turn: [-4, 0, 0], beats: 5, hold: 0.6, late: 0.04 },
        { bones: /^head$/, turn: [1.5, 2, 0], beats: 7, hold: 0.6 },
        gape(11, 0.1, 1, 4),
      ] },
      { from: 8, to: 66, does: [ // (and it fills for that: limb after limb is drawn up under it, the head swells as it puts on its colours; and it is all let go of at once)
        { bones: /^leg[BC][LR]1$/, turn: [-40, 0, -12], side: 'pair', from: 0.05, hold: 0.25, late: 0.07 },
        { bones: /^leg[BC][LR]3$/, turn: [-46, 0, -8], side: 'pair', from: 0.1, hold: 0.3, late: 0.06 },
        { bones: /^head$/, turn: [0, 0, 0], size: [0.13, 0.1, 0.13], hold: 0.5 },
        { bones: /^head$/, turn: [0, 0, 0], size: [0.05, 0.07, 0.05], beats: 5, from: 0.2, hold: 0.6 },
      ] },
      { from: 62, to: 92, does: [...beat(-20, 1, 0, 1), { bones: /^leg[BC][LR][13]$/, turn: [16, 0, 9], side: 'pair', hold: 0.1, late: 0.04 }] },
    ],
    // It coils away from the nipper that is held out, everything that hangs swung the other way; and is carried round after it, limbs flung wide.
    whisperer_shear: [
      { from: 0, to: 31, does: [
        { bones: /^thorax$/, turn: [-4, -3, -5], move: [0.014, -0.018, -0.02], side: 'own', hold: 0.3 },
        { bones: /^head$/, turn: [2, 5, 6], side: 'own', from: 0.06, hold: 0.3 },
        { bones: /^legAR1$/, turn: [-6, 0, -15], side: 'own', from: 0.1, hold: 0.3 },
        { bones: ABDOMEN, turn: [-4, 0, 9], side: 'own', from: 0.08, hold: 0.25, late: 0.04 },
        { bones: /^leg[BC][LR]1$/, turn: [-12, 0, 13], side: 'own', from: 0.1, hold: 0.2 },
        { bones: /^leg[BC][LR]3$/, turn: [-26, 0, 0], side: 'own', from: 0.16, hold: 0.2 },
        gape(9, 0.3, 0.96, 1.5),
      ] },
      { from: 37, to: 77, does: [
        { bones: /^thorax$/, turn: [4, 13, 11], move: [-0.012, -0.025, 0.012], side: 'own', hold: 0.1 },
        { bones: /^head$/, turn: [0, -6, -8], side: 'own', from: 0.05, hold: 0.15 },
        { bones: ABDOMEN, turn: [0, 0, -11], side: 'own', beats: 1, hold: 0.1, late: 0.05 },
        { bones: /^leg[BC][LR]1$/, turn: [8, 0, 22], side: 'pair', from: 0.02, hold: 0.1 },
        { bones: /^leg[BC][LR][23]$/, turn: [0, 0, 12], side: 'pair', from: 0.08, hold: 0.1, late: 0.05 },
        ...beat(13, 2, 0.12, 1),
      ] },
    ],
    // It hangs over you treading the air, one nipper higher than the other and both working; and what it has shut them on it hauls at.
    whisperer_seize: [
      { from: 2, to: 38, does: [
        { bones: /^thorax$/, turn: [-4, 8, 8], move: [0, 0.012, -0.014], side: 'own', hold: 0.3 },
        { bones: /^head$/, turn: [4, -4, -8], side: 'own', from: 0.08, hold: 0.3 },
        { bones: /^legAR1$/, turn: [-14, 0, -15], side: 'own', from: 0.05, hold: 0.25 },
        { bones: /^legAL1$/, turn: [8, 0, -14], side: 'own', from: 0.1, hold: 0.25 },
        { bones: ABDOMEN, turn: [-7, 0, 6], side: 'own', from: 0.1, hold: 0.25, late: 0.03 },
        { bones: /^leg[BC][LR]3$/, turn: [-20, 0, 0], side: 'own', beats: 1, from: 0.1, late: 0.06 },
        gape(15, 0.15, 0.95, 2.5),
        ...beat(-12, 1.5, 0.12, 0.92),
      ] },
      { from: 45, to: 92, does: [
        { bones: /^thorax$/, turn: [-9, 6, 6], move: [0, 0.012, -0.02], side: 'own', beats: 2, hold: 0.25 },
        { bones: /^head$/, turn: [5, 0, 7], side: 'own', from: 0.04, hold: 0.3 },
        { bones: /^leg[BC][LR]1$/, turn: [-26, 0, -14], side: 'pair', from: 0.02, to: 0.8, hold: 0.25, late: 0.04 },
        { bones: /^leg[BC][LR]3$/, turn: [-32, 0, -10], side: 'pair', from: 0.06, to: 0.85, hold: 0.25 },
        { bones: ABDOMEN, turn: [-10, 0, 0], from: 0.03, to: 0.85, hold: 0.25, late: 0.03 },
        ...beat(15, 2.5, 0.05, 1),
      ] },
    ],
    // As it hangs to fall its head goes down after you; and it has to beat its way up again, all that hangs from it thrown on past it.
    whisperer_stoop: [
      { from: 3, to: 43, does: [
        { bones: /^thorax$/, turn: [3, 6, 9], side: 'own', beats: 1, hold: 0.3 },
        { bones: /^head$/, turn: [7, 0, 5], side: 'own', from: 0.3, hold: 0.3 },
        { bones: /^leg[BC][LR]1$/, turn: [-16, 0, -8], side: 'pair', beats: 1.5, late: 0.05 },
        { bones: ABDOMEN, turn: [-6, 0, 0], beats: 1.5, late: 0.04 },
        gape(13, 0.35, 1, 1.5),
      ] },
      { from: 54, to: 101, does: [
        { bones: /^thorax$/, turn: [-8, -7, -8], move: [0, -0.035, 0.012], side: 'own', to: 0.7, hold: 0.1 },
        { bones: /^head$/, turn: [5, 4, 7], side: 'own', from: 0.03, to: 0.8, hold: 0.2 },
        { bones: /^leg[BC][LR]1$/, turn: [-24, 0, 14], side: 'pair', beats: 1, hold: 0.1, late: 0.05 },
        { bones: /^leg[BC][LR][23]$/, turn: [-16, 0, 6], side: 'pair', beats: 1.5, from: 0.05, late: 0.05 },
        { bones: ABDOMEN, turn: [-9, 0, 5], beats: 1, hold: 0.1, late: 0.05 },
        ...beat(-17, 2.5, 0.02, 0.95),
      ] },
    ],
    // The head thrown back with every feeler up, one nipper over the other; it buzzes with all of its body, and lets itself down.
    summon: [
      { from: 2, to: 76, does: [
        { bones: /^thorax$/, turn: [-9, -4, -8], move: [0, 0.02, 0], side: 'own', from: 0.06, hold: 0.35 },
        { bones: /^head$/, turn: [-6, 0, -5], side: 'own', from: 0.1, hold: 0.35 },
        { bones: FEELERS, turn: [-7, 5, 0], side: 'own', beats: 4, from: 0.12, hold: 0.35, late: 0.05 },
        { bones: /^legAL1$/, turn: [-16, 0, 12], side: 'own', from: 0.08, hold: 0.35 },
        { bones: /^legAR1$/, turn: [12, 0, 10], side: 'own', from: 0.14, hold: 0.35 },
        { bones: /^leg[BC][LR]1$/, turn: [-10, 0, 14], side: 'pair', from: 0.1, hold: 0.35, late: 0.05 },
        { bones: ABDOMEN, turn: [-8, 0, -5], from: 0.08, hold: 0.35, late: 0.03 },
      ] },
      { from: 18, to: 58, does: [
        ...beat(9, 7, 0, 1, 0.6),
        { bones: /^thorax$/, turn: [-4, 5, 5], move: [0, 0.014, 0], beats: 1.5, hold: 0.4 },
        { bones: /^legA[LR]1$/, turn: [-10, 0, 8], side: 'own', beats: 1.5, from: 0.06, hold: 0.4 },
        { bones: ABDOMEN, turn: [3, 0, 4], beats: 5, hold: 0.6, late: 0.04 },
        gape(14, 0, 1, 5),
      ] },
    ],
    // As it is out: the head shaken free, one great limb let down before the other, the wings shaken out.
    whisperer_unfold: [
      { from: 52, to: 104, does: [
        { bones: /^head$/, turn: [4, 6, 8], beats: 2.5, hold: 0.3 },
        { bones: /^thorax$/, turn: [0, 6, 9], side: 'own', beats: 1.5, hold: 0.3 },
        { bones: /^legAL1$/, turn: [-20, -10, 0], side: 'own', from: 0.1, hold: 0.3 },
        { bones: /^legAR1$/, turn: [-6, 0, -14], side: 'own', from: 0.3, hold: 0.2 },
        { bones: /^leg[BC][LR]3$/, turn: [-20, 0, 0], beats: 1.5, from: 0.2, side: 'own', late: 0.05 },
        gape(16, 0.1, 0.9, 3),
      ] },
      { from: 100, to: 176, does: [
        { bones: /^head$/, turn: [-3, -4, -7], from: 0.05, hold: 0.3 },
        { bones: ABDOMEN, turn: [-8, 0, 6], beats: 2, late: 0.05 },
        { bones: /^leg[BC][LR]1$/, turn: [-14, 0, 9], beats: 2.5, side: 'pair', late: 0.05 },
        ...beat(9, 6, 0.3, 0.95, 0.5),
      ] },
    ],
    // Its guard broken: the wings are out of time, it goes over and drops, and every limb is thrown out.
    stagger: [
      { from: 0, to: 34, does: [
        { bones: /^thorax$/, turn: [-6, 10, 15], move: [0.01, -0.05, -0.02], to: 0.9, hold: 0.1 },
        { bones: /^head$/, turn: [-3, -5, -9], from: 0.04, hold: 0.15 },
        { bones: /^wingArmL$/, turn: [0, 0, -30], side: 'own', beats: 1.5, hold: 0.2 },
        { bones: /^wingArmR$/, turn: [0, 0, -26], side: 'own', beats: 1, from: 0.05, hold: 0.2 },
        { bones: /^leg[ABC][LR]1$/, turn: [-14, 0, 20], side: 'pair', from: 0.03, hold: 0.15 },
        { bones: /^leg[ABC][LR]3$/, turn: [-22, 0, 14], side: 'pair', from: 0.1, hold: 0.15 },
        { bones: ABDOMEN, turn: [-6, 0, 10], from: 0.05, hold: 0.15, late: 0.05 },
      ] },
    ],
    // Dying it is thrown over on one wing, and goes down on its limbs shaking; and it gets up from there on two wings that are no longer together.
    death: [
      { from: 2, to: 30, does: [
        { bones: /^thorax$/, turn: [0, 9, 13], side: 'own', hold: 0.25 },
        { bones: /^head$/, turn: [0, -4, -8], from: 0.06, beats: 1.5, hold: 0.3 },
        { bones: /^leg[ABC][LR]1$/, turn: [-14, 0, 12], beats: 2, side: 'own', hold: 0.3, late: 0.05 },
        { bones: /^leg[ABC][LR]3$/, turn: [-20, 0, 0], beats: 2, from: 0.05, side: 'own', hold: 0.3 },
        { bones: /^wingArmR$/, turn: [0, 0, 24], side: 'own', from: 0.1, beats: 1.5, hold: 0.3 },
      ] },
      { from: 24, to: 52, does: [
        { bones: /^head$/, turn: [2, 5, 9], beats: 3, hold: 0.3 },
        { bones: /^thorax$/, turn: [0, 0, -7], side: 'own', hold: 0.3 },
        { bones: /^leg[BC][LR]1$/, turn: [9, 0, 8], beats: 3, side: 'own', hold: 0.3 },
        { bones: ABDOMEN, turn: [-4, 0, 7], beats: 2, late: 0.05, hold: 0.3 },
        gape(18, 0, 1, 2.5),
      ] },
      { from: 44, to: 80, does: [
        { bones: /^thorax$/, turn: [3, -5, -10], side: 'own', beats: 1, hold: 0.2 },
        { bones: /^head$/, turn: [5, 0, 7], from: 0.1, hold: 0.3 },
        { bones: /^wingArmL$/, turn: [0, 0, 12], side: 'own', from: 0.1, hold: 0.3 }, // (that one is held half up, and no longer goes with the other)
        { bones: ABDOMEN, turn: [-3, 0, -8], beats: 1, late: 0.06, hold: 0.2 },
        { bones: /^leg[ABC][LR]1$/, turn: [10, 0, 9], beats: 1.5, from: 0.08, side: 'own', late: 0.05, hold: 0.2 },
      ] },
    ],
  },
  hurt: { // it weighs little and stands on nothing: a blow drives the whole of it through the air and it swings back under its wings; what was struck is snatched in, and the rest answers for it
    give: 1.3, guard: 0, looks: 0.6, slow: 0.85, draws: 0.8, knock: { far: 0.075, hz: 1, damp: 0.45, tilt: 6, drop: 0.05, spin: 19 },
    shy: [{ bones: /^leg[ABC][LR][1-3]$/, deg: 12, reach: 1 }, { bones: FEELERS, deg: 16, reach: 0.6 }],
    own: [
      { at: /^body$/, over: 1.2, does: [ // it shuts over the place like a hand, abdomen and limbs and all, and its wings miss a beat: it drops
        { bones: /^thorax$/, turn: [2, 0, 0], move: [0, -0.035, 0], from: 0.05, to: 0.75, hold: 0.2 },
        { bones: ABDOMEN, turn: [-15, 0, 0], from: 0.03, to: 0.85, hold: 0.3, late: 0.02 },
        { bones: /^leg[ABC][LR]1$/, turn: [-16, 0, -14], side: 'pair', to: 0.8, hold: 0.3 },
        { bones: /^leg[ABC][LR]3$/, turn: [-38, 0, -16], side: 'pair', from: 0.03, to: 0.85, hold: 0.3 },
        { bones: /^wingArm[LR]$/, turn: [0, 14, -24], side: 'pair', to: 0.4, hold: 0.1 },
        ...beat(16, 3, 0.35, 1),
      ] },
      { at: /^head$/, over: 1.2, does: [ // the head shaken, and both nippers up before it as a crab has them
        { bones: /^head$/, turn: [2, 2, 3], beats: 2.5, hold: 0.2 },
        { bones: /^thorax$/, turn: [0, 9, 12], beats: 2.5, from: 0.04, hold: 0.2 },
        { bones: /^legA[LR]1$/, turn: [-52, 0, -8], side: 'pair', from: 0.04, to: 0.85, hold: 0.35 },
        { bones: /^legA[LR]3$/, turn: [-32, 0, -10], side: 'pair', from: 0.08, to: 0.88, hold: 0.35 },
        gape(18, 0.1, 0.8, 3),
        ...beat(13, 2.5, 0.1, 1),
      ] },
      { at: /^feelers$/, over: 1.1, does: [ // they are whipped away from it with the head, writhing, and one nipper is brought to them
        { bones: /^head$/, turn: [-11, 4, 7], along: true, to: 0.7, hold: 0.25 },
        { bones: /^thorax$/, turn: [-7, 0, 4], to: 0.75, hold: 0.25 },
        { bones: FEELERS, turn: [-24, 8, 10], beats: 3, side: 'pair', hold: 0.3, late: 0.05 },
        { bones: /^legA[LR]1$/, turn: [-46, -22, -6], from: 0.08, to: 0.9, hold: 0.3 },
        { bones: /^legA[LR]3$/, turn: [-40, 0, -12], from: 0.12, to: 0.92, hold: 0.3 },
      ] },
      { at: /^tail$/, over: 1.3, does: [ // it is whipped in under it, and lashes; all of it goes up on end over that, its wings beaten down and before it, and its head bent to see
        { bones: ABDOMEN, turn: [-17, 0, 0], to: 0.5, hold: 0.2, late: 0.01 },
        { bones: ABDOMEN, turn: [-6, 0, 15], beats: 2, hold: 0.2, late: 0.05 },
        { bones: /^thorax$/, turn: [-24, 0, 0], move: [0, 0.05, -0.02], from: 0.02, to: 0.85, hold: 0.58 },
        { bones: /^head$/, turn: [26, 0, 0], from: 0.1, to: 0.9, hold: 0.58 },
        { bones: /^wingArm[LR]$/, turn: [0, -22, -44], side: 'pair', from: 0.02, to: 0.6, hold: 0.58 },
        { bones: /^leg[BC][LR]1$/, turn: [-22, 0, 12], side: 'pair', beats: 3, hold: 0.2 },
        { bones: /^leg[BC][LR]3$/, turn: [-26, 0, 0], side: 'pair', beats: 3, from: 0.05, hold: 0.2 },
      ] },
      { at: /^nipper[LR]$/, over: 1.2, does: [ // it is snatched in to the breast, snapping, and all of it spun about, that shoulder and its wing behind it and the other nipper put out at you
        { bones: /^legA[LR]1$/, turn: [32, 0, 20], to: 0.24, hold: 0.05 },
        { bones: /^legA[LR]1$/, turn: [-20, -14, -26], from: 0.12, to: 0.88, hold: 0.35 },
        { bones: /^legA[LR]3$/, turn: [-62, 0, -20], from: 0.06, to: 0.88, hold: 0.35 },
        gape(20, 0.05, 0.9, 4, 'struck'),
        { bones: /^legA[LR]1$/, turn: [-46, 0, 20], side: 'far', from: 0.12, to: 0.95, hold: 0.4 },
        gape(26, 0.12, 0.95, undefined, 'far'),
        { bones: /^thorax$/, turn: [0, 34, -6], from: 0.02, to: 0.9, hold: 0.58 },
        { bones: /^head$/, turn: [0, -22, 0], from: 0.05, to: 0.9, hold: 0.58 },
        { bones: /^wingArm[LR]$/, turn: [0, 30, -34], from: 0.02, to: 0.85, hold: 0.58 },
        { bones: /^wingArm[LR]$/, turn: [0, 0, 14], side: 'far', from: 0.02, to: 0.85, hold: 0.58 },
      ] },
      { at: /^limb[LR]$/, over: 1.1, does: [ // it is drawn up tight under it; it goes over on that side with the wing let down, and the other wing, straight up, has the whole of it to hold
        { bones: /^legB[LR]1$/, turn: [-52, 0, -14], from: 0.03, to: 0.88, hold: 0.55 },
        { bones: /^legB[LR]3$/, turn: [-80, 0, -14], from: 0.05, to: 0.9, hold: 0.55 },
        { bones: /^leg([BC][LR]|A[LR])1$/, turn: [-15, 0, 10], side: 'far', beats: 2.5, hold: 0.2 },
        { bones: /^thorax$/, turn: [5, 0, -25], move: [0.02, -0.03, 0], from: 0.02, to: 0.88, hold: 0.58 },
        { bones: /^head$/, turn: [0, 0, 18], from: 0.08, to: 0.9, hold: 0.58 },
        { bones: /^wingArm[LR]$/, turn: [0, 0, -40], to: 0.85, hold: 0.58 },
        { bones: /^wingArm[LR]$/, turn: [0, 0, 22], side: 'far', from: 0.05, to: 0.9, hold: 0.58 },
        { bones: ABDOMEN, turn: [-13, 0, 0], from: 0.12, to: 0.95, hold: 0.3, late: 0.03 },
      ] },
      { at: /^hind[LR]$/, over: 1.1, does: [ // it is tipped on its head by that, both wings thrown up behind it; and it kicks out with the limb, again and again
        { bones: /^legC[LR]1$/, turn: [28, 0, 46], beats: 2.5, hold: 0.45 },
        { bones: /^legC[LR]3$/, turn: [-56, 0, 0], beats: 2.5, from: 0.05, hold: 0.4 },
        { bones: /^leg[BC][LR]1$/, turn: [24, 0, 10], side: 'far', from: 0.04, to: 0.85, hold: 0.35 },
        { bones: ABDOMEN, turn: [11, 0, -9], from: 0.03, to: 0.9, hold: 0.35, late: 0.03 },
        { bones: /^thorax$/, turn: [30, 0, 8], from: 0.02, to: 0.85, hold: 0.58 },
        { bones: /^head$/, turn: [-18, 0, 0], from: 0.1, to: 0.9, hold: 0.58 },
        { bones: /^wingArm[LR]$/, turn: [0, 26, 12], side: 'pair', from: 0.02, to: 0.8, hold: 0.58 },
      ] },
      { at: /^wing$/, over: 1.4, does: [ // that one is snatched in and folded, it goes over on that side and sinks, clutching at the air
        { bones: /^wingArm[LR]$/, turn: [0, 14, -32], to: 0.24, hold: 0.1 },
        { bones: /^wingArm[LR]$/, turn: [0, 36, -20], from: 0.08, hold: 0.4 },
        { bones: WEB, turn: [0, 24, 0], from: 0.04, hold: 0.4, late: 0.03 },
        { bones: /^thorax$/, turn: [0, 0, -17], move: [0.012, -0.045, 0], to: 0.85, hold: 0.3 },
        { bones: /^head$/, turn: [0, 0, 8], from: 0.06, to: 0.9, hold: 0.3 },
        { bones: /^leg[ABC][LR]1$/, turn: [-20, 0, 24], from: 0.06, to: 0.9, hold: 0.25 },
      ] },
      { at: /^wing$/, over: 1.4, does: [ // and the other beats for two
        { bones: /^wingArm[LR]$/, turn: [0, 0, 24], side: 'far', beats: 6, hold: 0.4 },
        { bones: ABDOMEN, turn: [-4, 0, 9], hold: 0.25, late: 0.05 },
      ] },
    ],
  },
  habits: [ // The feelers go; the wings buzz and are still; the head is laid over further than a head goes; the nippers work; it wipes its feelers through one of them; a limb is drawn up and let down.
    { every: [2, 4.5], over: 1.1, does: [{ bones: FEELERS, turn: [-11, 10, 0], side: 'own', beats: 2, late: 0.06 }] },
    { every: [3, 6.5], over: 0.9, does: [{ bones: /^wingArm[LR]$/, turn: [0, 0, 12], side: 'pair', beats: 5 }, { bones: WEB, turn: [0, 0, 6], side: 'pair', beats: 5, late: 0.04 }] },
    { every: [3.5, 7.5], over: 1.7, does: [{ bones: /^head$/, turn: [0, 6, 9], hold: 0.6 }, { bones: /^thorax$/, turn: [0, 3, 8], from: 0.03, hold: 0.55 }] },
    { every: [3, 6], over: 1, does: [gape(24, 0, 1, 2.5, 'struck'), { bones: /^legA[LR]3$/, turn: [-14, 0, 0], beats: 1 }] },
    { every: [8, 15], over: 2.2, does: [{ bones: /^legAL1$/, turn: [-34, -26, -8], side: 'own', hold: 0.4 }, { bones: /^legAL3$/, turn: [-44, 0, -14], side: 'own', from: 0.06, hold: 0.4 }, { bones: /^legAL2$/, turn: [-9, 0, 0], side: 'own', beats: 2.5, from: 0.25, to: 0.8 }, { bones: /^head$/, turn: [5, 6, -5], side: 'own', from: 0.12, hold: 0.4 }] },
    { every: [2.5, 5], over: 1.3, does: [{ bones: /^legB[LR]1$/, turn: [-14, 0, -7] }, { bones: /^legB[LR]3$/, turn: [-32, 0, 0], from: 0.08 }] },
    { every: [3, 6], over: 1.2, does: [{ bones: /^legC[LR]1$/, turn: [-12, 0, 9] }, { bones: /^legC[LR]3$/, turn: [-30, 0, 0], from: 0.1 }] },
  ],
};
