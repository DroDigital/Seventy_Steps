/**
 * A heap of black jelly slung between two wings: it heaves and rolls on itself as it hangs, sags and is hauled up again by every beat, and
 * what trails from it (its strands, its smoke) comes late. The two wings do not beat to the frame together; the three-lobed eye stays on
 * you. How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { HANGING } from '../motionKinds';
import type { Motion, MotionAdd, MotionStroke } from '../motionTypes';
import { allAtOnce } from '../strokes';

const [ARM, WRIST, FINGERS] = [/^wing[LR]1$/, /^wing[LR]2$/, /^wing[LR][3-6][ab]$/];

/**
 * A beat of both wings laid over a clip: from the shoulder, the wrist after it and the fingers last, the right wing a little behind the left,
 * and the bulk hauled up by the stroke down. `deg`: less than nought begins with the stroke down.
 */
const beat = (deg: number, beats: number, from: number, to: number): MotionStroke[] => {
  const at = (late: number): number => from + late * (to - from);
  return [
    { bones: /^wingL1$/, turn: [0, 0, deg], side: 'own', from, to: at(0.93), beats, hold: 0.25 },
    { bones: /^wingR1$/, turn: [0, 0, -deg], side: 'own', from: at(0.06), to, beats, hold: 0.25 },
    { bones: /^wingL2$/, turn: [0, 0, deg * 0.55], side: 'own', from: at(0.05), to, beats, hold: 0.25 },
    { bones: /^wingR2$/, turn: [0, 0, -deg * 0.55], side: 'own', from: at(0.11), to, beats, hold: 0.25 },
    { bones: FINGERS, turn: [0, 0, deg * 0.3], side: 'pair', from: at(0.12), to, beats, hold: 0.25 },
    { bones: /^mass$/, turn: [0, 0, 0], move: [0, -deg / 900, 0], from: at(0.06), to, beats, hold: 0.25 },
  ];
};

/** What hangs under it dragged behind, joint after joint; and the webs of the wings shivering as they are held. */
const drag = (deg: number, from: number, to: number, beats?: number): MotionStroke => ({ bones: /^(skirt|drip\d)$/, turn: [deg, 0, deg * 0.3], side: 'own', from, to, beats, late: 0.05 });
const shiver = (deg: number, beats: number, from: number, to: number): MotionStroke => ({ bones: FINGERS, turn: [0, deg * 0.5, deg], side: 'pair', from, to, beats, late: 0.05 });

/**
 * What every stroke of the wings does to the bulk between them, round after round of a loop `frames` long in which they beat `beats` times,
 * from the top of the first. Its clips had it sink with them as they went down; it is hauled up by that, and sags again as they are
 * lifted. Hauled, all its lumps are left behind and drag at it, the last the furthest; let go, they ride up on it, and it rolls.
 */
const haul = (frames: number, beats: number): readonly MotionAdd[] => {
  const at = (peak: number): { from: number; to: number } => ({ from: (peak - 0.25) / beats, to: (peak - 0.25) / beats + 1 }); // (how far through a beat it is furthest, first)
  const late = 0.05 / beats;
  return [{ from: 0, to: frames, round: true, does: [
    { bones: /^mass$/, turn: [0, 0, 0], move: [0, 0.055, 0], beats, ...at(0.58) },
    { bones: /^mass$/, turn: [3, 0, 0], beats, ...at(0.2) },
    { bones: /^hood$/, turn: [3, 0, 0], beats, ...at(0.3) },
    { bones: /^fore$/, turn: [6, 0, 0], beats, ...at(0.3) },
    { bones: /^back$/, turn: [-6, 0, 0], beats, ...at(0.33) },
    { bones: /^side[LR]$/, turn: [0, 0, -6], side: 'pair', beats, ...at(0.3) },
    { bones: /^(skirt|drip\d)$/, turn: [5, 0, 0], beats, ...at(0.42), late },
  ] }];
};

export const MOTION: Motion = {
  ...HANGING,
  rig: { hips: 'mass', trunk: [], hung: ['skirt'], head: 'hood', follows: 0.09 },
  lean: { start: 0.7, pace: 12, most: 18 },
  hover: { far: 0.022, up: 0.034, every: 4.2 },
  gaze: { chest: 0.22, yaw: 44, up: 20, down: 14, hz: 1.2 }, // (looking further down than this the eye goes under the lumps below it, or is seen as a slit)
  waves: [
    { bones: FINGERS, deg: 5, every: 2.7, late: 0.2 },
    { bones: /^wing[LR][12]$/, deg: 3.4, every: 3.9, late: 0.15 },
    { bones: /^(fore|back|side[LR]|skirt)$/, deg: 8, every: 3.4, late: 0.2 },
    { bones: /^(wisp|drip)\d$/, deg: 8, every: 2.6, late: 0.2 },
  ],
  swells: [
    { bones: /^(mass|fore|back|side[LR]|skirt)$/, much: 0.1, every: 3.4, late: 0.22 },
    { bones: /^hood$/, much: 0.045, every: 3.4, late: 0.22 },
  ],
  soft: [
    { bones: /^hood$/, hz: 2, damp: 0.42, share: 0.35, most: 10 },
    { bones: WRIST, hz: 3, damp: 0.45, share: 0.18, most: 11 },
    { bones: FINGERS, hz: 2.5, damp: 0.34, share: 0.34, most: 18 },
    { bones: /^(fore|back|side[LR])$/, hz: 2.4, damp: 0.24, share: 0.4, most: 11 }, // (jelly: it shakes on)
    { bones: /^skirt$/, hz: 1.7, damp: 0.26, share: 0.55, most: 17 },
    { bones: /^(wisp|drip)\d$/, hz: 1.5, damp: 0.28, share: 0.8, most: 30 },
  ],
  adds: { // no wing-beat is held in the air like a picture: it treads the air under every threat, and must haul itself up again after every blow
    idle: haul(240, 3),
    walk: haul(96, 2),
    run: haul(60, 2),
    turn: haul(80, 2),
    haunter_stoop: [
      { from: 10, to: 46, does: [ // hung high over you: the bulk rolls to one side and back, the eye laid over
        { bones: /^mass$/, turn: [0, 9, 8], move: [0.02, 0.012, -0.01], beats: 1, to: 0.9 },
        { bones: /^hood$/, turn: [-8, -4, 8], from: 0.15, to: 0.85, hold: 0.35 },
        drag(-14, 0.1, 1),
        ...beat(-11, 1.5, 0.2, 0.9),
        shiver(5, 3, 0.4, 0.95),
      ] },
      { from: 57, to: 108, does: [ // it has come down with all its weight, slops on, and labours up again
        { bones: /^mass$/, turn: [-7, 8, 6], move: [0, -0.02, 0.012], beats: 1.5 },
        { bones: /^hood$/, turn: [-9, 0, -8], from: 0.08, to: 0.7, beats: 1 },
        drag(16, 0.04, 0.9, 1.5),
        ...beat(-19, 2.5, 0.06, 1),
      ] },
    ],
    haunter_plunge: [
      { from: 5, to: 37, does: [
        { bones: /^mass$/, turn: [-6, -9, -9], move: [-0.018, 0.014, -0.012], beats: 1, to: 0.92 },
        { bones: /^hood$/, turn: [-4, 5, -12], from: 0.15, to: 0.9, hold: 0.35 },
        drag(-15, 0.08, 1),
        ...beat(-12, 1.5, 0.08, 0.85),
        shiver(5, 3, 0.35, 0.95),
      ] },
      { from: 48, to: 98, does: [
        { bones: /^mass$/, turn: [-8, -9, -7], move: [0, -0.02, 0.012], beats: 1.5 },
        { bones: /^hood$/, turn: [-9, 0, 8], from: 0.08, to: 0.7, beats: 1 },
        drag(16, 0.04, 0.9, 1.5),
        ...beat(-19, 2.5, 0.08, 1),
      ] },
    ],
    haunter_talon: [
      { from: 6, to: 35, does: [
        { bones: /^mass$/, turn: [-5, 0, -7], move: [0, 0.01, -0.012], to: 0.95, hold: 0.25 },
        { bones: /^hood$/, turn: [-3, 0, 10], from: 0.2, hold: 0.3 },
        drag(-13, 0.1, 1),
        shiver(6, 3, 0.35, 1),
      ] },
      { from: 44, to: 93, does: [ // carried on round by the stroke, and rocks back
        { bones: /^mass$/, turn: [0, 13, 9], move: [0, -0.018, 0], beats: 1.5 },
        { bones: /^hood$/, turn: [-6, -9, -9], from: 0.06, to: 0.75, beats: 1 },
        drag(14, 0.04, 0.9, 1.5),
        ...beat(-15, 1.5, 0.1, 1),
      ] },
    ],
    haunter_wingbeat: [
      { from: 5, to: 27, does: [
        { bones: /^mass$/, turn: [-8, 0, 0], move: [0, -0.012, -0.014], to: 0.95, hold: 0.3 },
        { bones: /^hood$/, turn: [3, 0, -9], from: 0.2, hold: 0.3 },
        drag(-14, 0.1, 1),
        shiver(6, 2.5, 0.3, 1),
      ] },
      { from: 36, to: 80, does: [ // the beat has thrown it back and up; it sinks out of that and rocks
        { bones: /^mass$/, turn: [-11, 0, 6], move: [0, 0.028, -0.026], beats: 1 },
        { bones: /^hood$/, turn: [9, 6, 0], from: 0.05, to: 0.7, beats: 1 },
        drag(20, 0.03, 0.95, 1.5),
        ...beat(-16, 1.5, 0.12, 1),
      ] },
    ],
    haunter_snuff: [
      { from: 4, to: 28, does: [
        { bones: /^mass$/, turn: [-9, 0, 5], move: [0, 0.01, -0.014], hold: 0.35 },
        { bones: /^hood$/, turn: [-8, 0, -10], from: 0.12, hold: 0.35 },
        drag(-15, 0.1, 1),
        shiver(5, 2, 0.15, 0.75),
      ] },
      { from: 32, to: 61, does: [ // thrown up by its own stroke, and a smaller one to stay there
        { bones: /^mass$/, turn: [-9, 8, -7], move: [0, 0.024, -0.012], beats: 1 },
        { bones: /^hood$/, turn: [8, -9, 9], from: 0.08, beats: 1 },
        drag(20, 0.04, 1, 1.5),
        ...beat(-20, 1, 0.3, 1),
      ] },
    ],
    haunter_foetor: [
      { from: 12, to: 39, does: [ // it draws itself full
        { bones: /^mass$/, turn: [-8, 0, 6], move: [0, 0.014, -0.014], hold: 0.35 },
        { bones: /^hood$/, turn: [-9, 0, 9], from: 0.12, hold: 0.35 },
        drag(-14, 0.1, 1),
        shiver(7, 3, 0.3, 1),
      ] },
      { from: 40, to: 96, does: [ // and heaves the reek out of itself, three times over
        { bones: /^mass$/, turn: [8, 0, 0], move: [0, -0.01, 0.018], beats: 3 },
        { bones: /^mass$/, turn: [0, 7, 7], beats: 1 },
        { bones: /^hood$/, turn: [-9, 0, 7], from: 0.05, beats: 3 },
        { bones: /^fore$/, turn: [13, 0, 0], from: 0.03, beats: 3 },
        drag(-14, 0.05, 1, 3),
        ...beat(-16, 3, 0.03, 1),
      ] },
    ],
    haunter_eclipse: [
      { from: 10, to: 42, does: [ // wrapped in its wings it draws the dark in, shuddering
        { bones: /^mass$/, turn: [7, 0, -6], move: [0, -0.022, 0], to: 0.92, hold: 0.45 },
        { bones: /^hood$/, turn: [-3, 0, 9], from: 0.12, to: 0.92, hold: 0.4 },
        { bones: /^(fore|back|side[LR])$/, turn: [0, 7, 5], from: 0.2, beats: 3.5 },
        shiver(6, 3.5, 0.2, 0.95),
      ] },
      { from: 45, to: 102, does: [ // and stands over you with all of it spread, heaving
        { bones: /^mass$/, turn: [-6, 9, 8], move: [0.014, 0.014, 0], beats: 1.5 },
        { bones: /^hood$/, turn: [7, -9, -11], from: 0.06, beats: 1 },
        drag(17, 0.04, 1, 1.5),
        ...beat(-14, 2, 0, 1),
        shiver(7, 4, 0, 0.7),
      ] },
    ],
    arrive: [
      { from: 14, to: 86, does: [ // it hangs folded, a thing not yet awake, stirring in its wings
        { bones: /^mass$/, turn: [5, 8, 7], move: [0.012, -0.014, 0], beats: 1.5 },
        { bones: /^hood$/, turn: [-3, -10, 9], from: 0.1, to: 0.85, beats: 1 },
        { bones: /^(fore|back|side[LR])$/, turn: [7, 0, 6], from: 0.05, beats: 2.5, late: 0.06 },
        drag(13, 0.05, 1, 1.5),
        shiver(7, 4, 0.15, 0.9),
      ] },
      { from: 84, to: 130, does: [
        { bones: /^mass$/, turn: [-8, -7, -6], move: [0, 0.018, -0.01], beats: 1 },
        { bones: /^hood$/, turn: [-6, 0, -9], from: 0.08, to: 0.9, hold: 0.3 },
        drag(16, 0.05, 1, 1.5),
        ...beat(-10, 1.5, 0.2, 1),
      ] },
    ],
    phase: [
      { from: 6, to: 62, does: [ // the light has hurt it: the bulk writhes, one lump against the next
        { bones: /^mass$/, turn: [3, 7, 9], move: [0.012, -0.014, 0], beats: 2.5 },
        { bones: /^(fore|back|side[LR])$/, turn: [-4, 3, 5], from: 0.04, beats: 3.5, late: 0.06 },
        { bones: /^hood$/, turn: [4, 5, 10], from: 0.06, beats: 2 },
        drag(17, 0.05, 1, 2.5),
        shiver(8, 5, 0.1, 1),
      ] },
      { from: 60, to: 110, does: [
        { bones: /^mass$/, turn: [-7, -7, -7], move: [0, 0.02, 0], beats: 1.5 },
        { bones: /^hood$/, turn: [-7, 8, 9], from: 0.06, beats: 1 },
        drag(15, 0.05, 1, 1.5),
        ...beat(-13, 1.5, 0.05, 1),
      ] },
    ],
    stagger: [
      { from: 1, to: 34, does: [ // one wing gives before the other and it slews round over it
        { bones: /^mass$/, turn: [0, 12, -13], move: [-0.02, -0.022, -0.01], hold: 0.25 },
        { bones: /^hood$/, turn: [-10, 9, 16], from: 0.06, beats: 1 },
        { bones: /^wingL1$/, turn: [0, 0, 16], side: 'own', to: 0.8, hold: 0.25 },
        { bones: /^wingL2$/, turn: [0, 0, -14], side: 'own', from: 0.08, to: 0.9, hold: 0.25 },
        { bones: /^wingR[12]$/, turn: [0, 0, 13], side: 'own', from: 0.05, to: 0.95, hold: 0.25, late: 0.06 },
        drag(-18, 0.05, 1, 1.5),
      ] },
    ],
    death: [
      { from: 4, to: 40, does: [ // it flings itself up out of the light...
        { bones: /^mass$/, turn: [-7, 10, 9], beats: 1.5 },
        { bones: /^hood$/, turn: [-9, -10, -11], from: 0.05, beats: 2 },
        drag(-17, 0.05, 1, 1.5),
        shiver(9, 4, 0.1, 1),
      ] },
      { from: 36, to: 80, does: [ // ...and goes down on one side, slopping to rest
        { bones: /^mass$/, turn: [5, 0, 11], move: [0.02, 0, 0], beats: 1.5 },
        { bones: /^hood$/, turn: [-4, 8, 13], from: 0.06, beats: 1.5 },
        { bones: /^(fore|back|side[LR])$/, turn: [8, 0, 7], from: 0.1, beats: 2.5, late: 0.06 },
        { bones: /^wingL[12]$/, turn: [0, 0, -13], side: 'own', from: 0.05, to: 0.9, hold: 0.3, late: 0.06 },
        { bones: /^wingR[12]$/, turn: [0, 0, 12], side: 'own', from: 0.2, to: 1, beats: 1.5, late: 0.06 },
      ] },
    ],
    speak: [
      { from: 0, to: 60, does: [ // what it says is worked out of the whole lump
        { bones: /^fore$/, turn: [10, 0, 0], beats: 2 },
        { bones: /^hood$/, turn: [-6, 0, 6], from: 0.06, beats: 1 },
        { bones: /^side[LR]$/, turn: [0, 0, 8], side: 'pair', from: 0.1, beats: 1.5 },
      ] },
    ],
  },
  hurt: { // the blackness is driven in where it was struck and shakes from there; all of it goes over the way the blow drove, the wing on that side snatched up out of it and the other sinking; it drops, off its beat, and has to beat itself up again
    clip: 0.2, guard: 0, pain: 1.6, give: 1.3, looks: 0.2, knock: { far: 0.09, hz: 1.15, damp: 0.42, tilt: 21, drop: 0.05, spin: 8 },
    dent: { bones: /^(mass|fore|back|side[LR]|skirt)$/, push: 0.062, girth: 0.17, reach: 0.3, speed: 2.4, hz: 1.9, damp: 0.2 },
    shy: [{ bones: /^wing[LR][12]$/, deg: 32, reach: 1.1 }],
    own: [
      { at: /^mass$/, over: 1.5, does: [
        ...allAtOnce([ // (the lumps of it close upon the blade)
          { bones: /^fore$/, turn: [-24, 0, 0], to: 0.46, hold: 0.4 },
          { bones: /^side[LR]$/, turn: [0, -18, 0], side: 'pair', to: 0.46, hold: 0.4 },
          { bones: /^(mass|fore|back)$/, turn: [0, 0, 0], size: [-0.1, -0.1, -0.1], side: 'own', to: 0.4, hold: 0.4 },
        ], 0.06, 0.3),
        { bones: /^(mass|fore|back)$/, turn: [0, 0, 0], size: [0.1, 0.1, 0.1], side: 'own', from: 0.34, to: 0.7, hold: 0.15 },
        { bones: ARM, turn: [0, 0, -15], side: 'pair', to: 0.34, hold: 0.3 },
        { bones: FINGERS, turn: [0, 0, 14], side: 'pair', from: 0.02, to: 0.36, hold: 0.3 },
        { bones: /^mass$/, turn: [0, 0, 0], move: [0, -0.11, -0.02], from: 0.1, to: 0.7, hold: 0.2 }, // (nothing bears it while its wings are out of their beat: it falls, a pace off the floor, before they have it again)
        drag(-22, 0.1, 0.8),
        ...beat(-38, 2, 0.3, 1),
      ] },
      { at: /^head$/, over: 1.35, does: [ // struck about the eye: that is snatched back and shaken, and both wings are snapped before it
        { bones: /^hood$/, turn: [-34, 0, 0], to: 0.5, hold: 0.45 },
        { bones: /^hood$/, turn: [0, 15, 9], from: 0.08, to: 0.6, beats: 2.5, hold: 0.2 },
        { bones: /^eyeA$/, turn: [0, 0, 0], side: 'own', size: [0, -0.74, 0], to: 0.46, hold: 0.55 }, // (its three lobes are pinched to slits, one after another, and burn up again wider than they were)
        { bones: /^eyeB$/, turn: [0, 0, 0], side: 'own', size: [0, -0.74, 0], from: 0.015, to: 0.54, hold: 0.55 },
        { bones: /^eyeC$/, turn: [0, 0, 0], side: 'own', size: [0, -0.74, 0], from: 0.03, to: 0.6, hold: 0.55 },
        { bones: /^eye[ABC]$/, turn: [0, 0, 0], side: 'own', size: [0.35, 0.35, 0.2], from: 0.56, to: 1, hold: 0.15 },
        { bones: ARM, turn: [0, -36, 0], side: 'pair', to: 0.5, hold: 0.45 },
        { bones: WRIST, turn: [0, -30, -10], side: 'pair', from: 0.03, to: 0.54, hold: 0.45 },
        ...beat(-22, 1.5, 0.5, 1),
      ] },
    ],
  },
  habits: [ // The wings are shaken out; the hood with the burning eye in it is laid over; the bulk swings round under them.
    { every: [2.5, 5.5], over: 1, does: [{ bones: ARM, turn: [0, 0, 14], side: 'pair', beats: 2.5 }, { bones: /^wing[LR](2|[3-6][ab])$/, turn: [0, 0, 6], side: 'pair', beats: 2.5, late: 0.06 }] },
    { every: [3.5, 7.5], over: 2.2, does: [{ bones: /^hood$/, turn: [4, 11, 17], hold: 0.5 }] },
    { every: [4, 8], over: 2.6, does: [{ bones: /^mass$/, turn: [0, 13, 10], beats: 1 }, { bones: /^(skirt|drip\d)$/, turn: [11, 0, 5], beats: 1, from: 0.1, late: 0.05 }] },
  ],
};
