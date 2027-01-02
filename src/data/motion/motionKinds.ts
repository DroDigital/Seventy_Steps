/**
 * How each kind of body carries itself (docs/BOSS_MOTION.md): what a man, a giant, a beast on four feet, a mass without a bone in it or a
 * thing that hangs in the air has in common with its kind. Each creature's own file (bosses/)
 * starts from its kind's and says where it differs, and why.
 */

import type { Motion, MotionSoft, MotionWince } from './motionTypes';
import { beast, man } from './motionRigs';

/** A man's fingers, by whichever names his model gives them. */
export const FINGERS = /^(th|f1|f2|ix|md|rg|pk|tb|in|mi|ri|pi)[1-3]?[LR]$/;

/** What follows on, of a man: his head a little, his arms from the shoulder and the elbow, his hands more, his fingers most. */
export const MAN_SOFT: readonly MotionSoft[] = [
  { bones: /^head$/, hz: 2.4, damp: 0.55, share: 0.22, most: 9 },
  { bones: /^arm[LR]$/, hz: 1.25, damp: 0.44, share: 0.2, most: 11 },
  { bones: /^fore[LR]$/, hz: 1.9, damp: 0.42, share: 0.26, most: 13 },
  { bones: /^hand[LR]$/, hz: 3.6, damp: 0.42, share: 0.4, most: 17 },
  { bones: FINGERS, hz: 4.6, damp: 0.36, share: 0.45, most: 18 },
];

/** What follows on, of a beast: its head a little; its tail, that comes last; its ears. */
export const HEAD_SOFT: MotionSoft = { bones: /^head$/, hz: 2.8, damp: 0.5, share: 0.2, most: 9 };
export const TAIL_SOFT: MotionSoft = { bones: /^tail\d$/, hz: 2.2, damp: 0.3, share: 0.35, most: 16 };
export const EAR_SOFT: MotionSoft = { bones: /^ear/, hz: 5, damp: 0.3, share: 0.5, most: 22 };

/** It cries out: its mouth comes open as it is struck. `deg`: how far; `over`: seconds. */
export const cries = (deg: number, over: number): MotionWince => ({ over, does: [{ bones: /^jaw$/, turn: [deg, 0, 0], to: 0.85 }] });

/** A man, or what is made like one. */
export const MAN: Motion = {
  rig: man(),
  steps: { turn: { hips: 0.55, chest: 0.16, feet: 0.62 }, stride: [0.72, 1.32] },
  carriage: { hips: 7, chest: 6, list: 4, sway: 0.013, bob: 0.011, arms: 17, elbow: 16 },
  breath: { every: 4.2, chest: 3, shoulders: 3.4, belly: 0.6, winded: 1.1 },
  shift: { every: [2.8, 6.5], over: 1.25, far: 0.031, list: 4.2, turn: 3.8 },
  gaze: { chest: 0.2, yaw: 58, up: 38, down: 34, hz: 1.9 },
  lean: { start: 0.42, pace: 3.4, most: 10 },
  drive: { back: 0.03, down: 0.018, pitch: 5, twist: 9 },
  casts: { much: 1 },
  late: { head: 1.4, fore: 1.4, hand: 2.6, digits: 4.2 },
  soft: MAN_SOFT,
  hurt: { looks: 0.5 },
};

/** One made like a man and many times his size: more of him goes into each step, his look comes round slowly and mostly down. (That all of it takes him longer is his height's doing: motionTuning.ts.) */
export const GIANT: Motion = {
  ...MAN,
  carriage: { hips: 8, chest: 7.5, list: 5, sway: 0.018, bob: 0.013, arms: 16, elbow: 12 },
  breath: { every: 4.4, chest: 2.6, shoulders: 2.6, belly: 1, winded: 0.9 },
  shift: { every: [2.8, 6], over: 1.5, far: 0.028, list: 3.8, turn: 3.2 },
  gaze: { chest: 0.16, yaw: 46, up: 22, down: 48, hz: 1.5 },
  lean: { start: 0.3, pace: 4, most: 9 },
  drive: { back: 0.028, down: 0.022, pitch: 5, twist: 9 },
  casts: { much: 0.7 },
  hurt: { looks: 0.6, slow: 1.1 },
};

/** A beast on four feet. */
export const BEAST: Motion = {
  rig: beast(),
  steps: { turn: { hips: 0.32, chest: 0.12, feet: 0.55 }, stride: [0.7, 1.35] },
  carriage: { hips: 5, chest: 4, list: 3, sway: 0.012, bob: 0.014, arms: 0, elbow: 0, arch: 9 },
  breath: { every: 2.6, chest: 1.5, shoulders: 1, belly: 0.8, winded: 1.6 },
  shift: { every: [3, 7], over: 1, far: 0.018, list: 2, turn: 1.6 },
  gaze: { chest: 0.1, yaw: 62, up: 40, down: 34, hz: 2.2 },
  lean: { start: 0.3, pace: 2, most: 8 },
  drive: { back: 0.045, down: 0.035, pitch: 4, twist: 0 },
  casts: { much: 0.9, step: 0 },
  late: { head: 1.2, fore: 0, hand: 0, digits: 0 },
  soft: [HEAD_SOFT],
  hurt: { guard: 0, looks: 0.5 },
};

/** A mass with no bone in it: it has no feet to plant and no breath to draw, it swells and lolls, and is thrown the way it goes. */
export const MASS: Motion = {
  steps: { turn: { hips: 0, chest: 0, feet: 0 }, stride: [0.85, 1.25], any: true },
  lean: { start: 0.45, pace: 4, most: 10 },
  drive: { back: 0.03, down: 0.035, pitch: 6, twist: 0 },
  casts: { much: 0.8, step: 0 },
  hurt: { guard: 0, pain: 0.6 },
};

/** What hangs in the air: it wanders where it is, lies over into its way and swings back as it stops. */
export const HANGING: Motion = {
  steps: null,
  lean: { start: 0.65, pace: 8, most: 14 },
  hover: { far: 0.012, up: 0.018, every: 6 },
  darts: true,
  casts: { much: 0.9, step: 0 },
  hurt: { guard: 0, knock: { far: 0.06, hz: 0.9, damp: 0.55, tilt: 9, drop: 0.015 } },
};
