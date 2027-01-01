/**
 * "A sickened, sensitive shadow writhing in hands that are not hands": he has taken off his face, and what wore it has a hole there, and ten
 * hands. It is the same god as the one who showed the pictures, and has the same courtesies: pray go on; a crown set straight; an empty hand
 * turned out for you to look in. Only the hands that do them are the wrong ones, and there are too many, and there is no crown and no chin.
 * How it carries itself, and takes a wound (docs/BOSS_MOTION.md).
 */

import { BEAST } from '../motionKinds';
import { many } from '../motionRigs';
import type { LegRig, Motion, MotionStroke } from '../motionTypes';

// Its hands by what they are to it: on its left 0 (hangs wide), 2 (held before its breast: it had the face), 4 and 8 (on the floor), 6 (out of the
// hollow); on its right 1 (held out to you, palm up), 3 (low, ahead), 5 and 9 (on the floor), 7 (out of the hollow).
type Turn = MotionStroke['turn'];
type When = Pick<MotionStroke, 'from' | 'to' | 'hold' | 'beats'>;

const HIPS = /^hips$/;
const TRUNK = /^(spine|chest)$/;
const HOOD = /^hood$/;
const WHIRL = /^whirl$/; // the slow black wind in the hole
const NONE: Turn = [0, 0, 0];

const body = (bones: RegExp, turn: Turn, when: When = {}): MotionStroke => ({ bones, turn, side: 'own', ...when });

/** One of its arms: the upper, then the fore, then the hand, each a little after the one that bears it. */
const arm = (k: number, up: Turn, fore: Turn, hand: Turn = NONE, { from = 0, to = 1, hold = 0.45 }: When = {}): readonly MotionStroke[] => {
  const over = to - from;
  return [
    { bones: new RegExp(`^up_${k}$`), turn: up, side: 'own', from, to: to - 0.06 * over, hold },
    { bones: new RegExp(`^fore_${k}$`), turn: fore, side: 'own', from: from + 0.04 * over, to: to - 0.03 * over, hold },
    { bones: new RegExp(`^hand_${k}$`), turn: hand, side: 'own', from: from + 0.08 * over, to, hold },
  ];
};

/** The Pharaoh's own gesture, by a hand that is not his: it is opened to you, palm up. */
const PRAY = (when: When = {}): readonly MotionStroke[] => arm(1, [-12, 8, -14], [-8, -24, 0], [10, -14, 0], when);

/** A hand out of the hollow is put up to where a crown would be, to set it straight. */
const CROWN = (when: When = {}): readonly MotionStroke[] => arm(6, [-60, 0, 0], [0, 0, 50], [0, 0, 30], when);

/** A hand is laid along a chin that it has not got. */
const CHIN = (when: When = {}): readonly MotionStroke[] => arm(2, [0, 0, 26], [-10, -28, 10], [0, 0, 0], when);

const LEGS = (numbers: readonly number[]): LegRig[] => many('palm#', 'up_#', 'hand_#', numbers, (k) => (k % 2 ? -1 : 1), 'fore_#');

export const MOTION: Motion = {
  ...BEAST,
  rig: {
    hips: 'hips', trunk: ['spine', 'chest'], head: 'hood', legs: LEGS([4, 5, 8, 9]), limbs: /^(up|fore|hand)_[67]$/,
    arms: [0, 1, 2, 3].map((k) => ({ bones: [null, `up_${k}`, `fore_${k}`, `hand_${k}`] as const, side: k % 2 ? -1 : 1, swing: 0.5 })),
  },
  steps: { turn: { hips: 0.25, chest: 0.08, feet: 0.45 }, stride: [0.72, 1.32], lift: 0.09 },
  trails: { bones: /^tail[A-Z]+2$/, cloth: true }, // (the hem of what it wears lies on the floor all round it)
  carriage: { hips: 5, chest: 5, list: 3.5, sway: 0.016, bob: 0.013, arms: 8, elbow: 4 },
  breath: { every: 4.2, chest: 1.4, shoulders: 0, belly: 0.8, winded: 0.8 },
  gaze: { chest: 0.14, yaw: 46, up: 20, down: 44, hz: 0.85 },
  waves: [{ bones: /^(up|fore|hand)_[012367]$/, deg: 2.4, every: 3.8, late: 0.17, still: 0.1 }],
  soft: [
    { bones: /^hood$/, hz: 1.8, damp: 0.5, share: 0.22, most: 7 },
    { bones: /^hand_[012367]$/, hz: 2.8, damp: 0.38, share: 0.38, most: 16 },
    { bones: /^(th|in|mi|ri|pi|xx)[12]_[012367]$/, hz: 3.8, damp: 0.34, share: 0.45, most: 18 },
  ],
  hurt: {
    give: 1.3, pain: 0.3, guard: 1, looks: 0.8, dwells: 0.5, clip: 0.25, knock: { far: 0.03, hz: 0.9, damp: 1, tilt: 3 },
  },
  habits: [
    { every: [4, 8], over: 1.7, does: [...PRAY(), body(HOOD, [3, 0, 13], { from: 0.1, hold: 0.45 }), body(TRUNK, [2, -3, 0], { hold: 0.45 })] },
    { every: [7, 12], over: 1.7, does: [...CROWN(), body(HOOD, [0, 0, -9], { from: 0.05, to: 0.7, hold: 0.4 })] },
    { every: [8, 13], over: 2.2, does: [...CHIN({ hold: 0.6 }), body(HOOD, [4, 9, 14], { from: 0.08, hold: 0.55 })] },
    { every: [5, 9], over: 1.3, does: ['pi', 'mi', 'in'].map((f, i) => body(new RegExp(`^${f}1_4$`), [-26, 0, 0], { beats: 3, from: 0.07 * i, to: 0.79 + 0.07 * i })) },
  ],
};
