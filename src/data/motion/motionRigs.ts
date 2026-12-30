/**
 * What each kind of body's bones are to its motion (docs/BOSS_MOTION.md): the men and women of the tales, the beasts that go on four
 * feet, and those built like nothing else. Data only: the names are the models' own (public/creatures/models, `bones` and `anchors`).
 */

import type { ArmRig, LegRig, MotionRig } from './motionTypes';

const BOTH = [1, -1] as const;

/** A man's bones, by what they are: for what he does with them of his own accord. */
export const HEAD = /^(neck|head)$/;
export const TRUNK = /^(spine|chest)$/;
export const COLLAR = /^clav[LR]$/;
export const ARM = /^arm[LR]$/;
export const FORE = /^fore[LR]$/;
export const HAND = /^hand[LR]$/;

/** An arm on each side. */
export const arms = (shoulder: string | null, upper: string, fore: string, hand: string, swing: readonly [left: number, right: number] = [1, 1]): ArmRig[] =>
  BOTH.map((side) => ({ bones: [shoulder, upper, fore, hand], side, swing: swing[side === 1 ? 0 : 1] }));

/** A leg on each side, from the anchor its foot stands on. */
export const legs = (foot: string, from: string, to: string, knee?: string): LegRig[] => BOTH.map((side) => ({ foot, from, to, side, knee }));

/** Many legs, each of one number, where `#` stands. */
export const many = (foot: string, from: string, to: string, numbers: readonly number[], side: (k: number) => 1 | -1 | 0, knee?: string): LegRig[] => {
  const of = (name: string, k: number): string => name.replace('#', String(k));
  return numbers.map((k) => ({ foot: of(foot, k), from: of(from, k), to: of(to, k), knee: knee && of(knee, k), side: side(k) }));
};

/** Of legs counted along a body: the odd ones on its left. */
export const odd = (k: number): 1 | -1 => (k % 2 ? 1 : -1);

/** `n` numbers, from `from` on. */
export const run = (n: number, from = 0): number[] => Array.from({ length: n }, (_, k) => from + k);

/** A man's, and all that is made like one. `swing`: how much of a free arm's swing each arm has, the left first. */
export const man = (swing?: readonly [number, number]): MotionRig => ({
  hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head',
  arms: arms('clav*', 'arm*', 'fore*', 'hand*', swing), legs: legs('foot*', 'thigh*', 'foot*'),
});

/** A beast's on four feet: its forelegs under its shoulders, no arm hanging. `paw`: the bone at each foreleg's end; `hand`: the anchor under it. */
export const beast = (paw = 'paw*', hand = 'hand*', arm = 'arm*'): MotionRig => ({
  hips: 'hips', trunk: ['spine', 'chest'], neck: ['neck'], head: 'head',
  legs: [...legs(hand, arm, paw), ...legs('foot*', 'thigh*', 'foot*')],
});
