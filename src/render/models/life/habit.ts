/**
 * What it does of its own accord between its blows (docs/BOSS_MOTION.md): one weighs its sword, one lifts its chin, one snuffs the air. In
 * a fight few of them ever stand: they go round who they fight, and most of this is done as they go. Each habit comes round in its own
 * time, never quite the same, on one side or the other. Two may be under way at once, but never with the same limb: two gestures of one arm
 * are the sum of both, and neither (Charles Le Sorcier's hand over his head, 2026-12-31). The second waits till the first is done. And
 * while it speaks it has nothing else to do: none begins, and one that has hold of what its words move lets go of it. Pure numbers, no
 * Three.js.
 */

import { HABITS } from '../../../data/motion/motionTuning';
import type { MotionHabit } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import { drift } from './drift';
import { gestureOf, layActed, usedBy, type Acted, type Gesture } from './gesture';
import type { Lay } from './stand';

interface Habit {
  spec: MotionHabit;
  gesture: Gesture;
  uses: Readonly<Record<'1' | '-1', ReadonlySet<number>>>; // what it moves, done on its left and on its right
  next: number; // seconds until it is due
  times: number;
}

interface Due { habit: Habit; say: number; side: 1 | -1; uses: ReadonlySet<number> }

interface Doing extends Acted { uses: ReadonlySet<number> }

export interface Habits {
  list: readonly Habit[];
  acts: Doing[];
  seed: number;
  spoke: number; // seconds since it last said anything
}

/** `seed`: the body's own, 0 to 1: no two begin alike. `root`: the time its size takes. */
export function habitsOf(model: CreatureModel, specs: readonly MotionHabit[], seed: number, root: number): Habits {
  return {
    acts: [], seed, spoke: Infinity,
    list: specs.map((spec, k) => {
      const gesture = gestureOf(model, spec.does, spec.over * root);
      return { spec, gesture, uses: { '1': usedBy(gesture, 1), '-1': usedBy(gesture, -1) }, next: wait(spec, seed * 31 + k * 7.3) * root * 0.6, times: 0 };
    }),
  };
}

const wait = ({ every: [least, most] }: MotionHabit, k: number): number => least + (most - least) * (0.5 + 0.5 * drift(k, 2));

const shares = (a: ReadonlySet<number>, b: ReadonlySet<number>): boolean => {
  for (const use of a) if (b.has(use)) return true;
  return false;
};

/**
 * `idle`: how far it is about no blow and no act, 0 to 1: no habit is begun otherwise, and one begun fades; `much`: how much of its life is
 * on; `words`: what it moves as it speaks (null: it is silent).
 */
export function layHabits(h: Habits, lay: Lay, move: Float32Array, dt: number, idle: number, much: number, root: number, words: ReadonlySet<number> | null): void {
  h.spoke = words ? 0 : h.spoke + dt;
  if (idle >= 0.9) for (const habit of h.list) habit.next -= dt;
  if (idle >= 0.9 && h.acts.length < 2 && h.spoke >= HABITS.quiet * root) begin(h, root);
  if (words) for (const act of h.acts) if (!act.lets && shares(act.uses, words)) act.lets = HABITS.lets * root;
  if (h.acts.length) layActed(h.acts, lay, move, dt, idle * much);
}

/** The habit that has been due the longest is begun, of those that want nothing another has hold of. */
function begin(h: Habits, root: number): void {
  let first: Due | null = null;
  for (const [k, habit] of h.list.entries()) {
    if (habit.next > Math.min(0, first?.habit.next ?? 0)) continue;
    const say = h.seed * 31 + k * 7.3 + (habit.times + 1) * 3.7;
    const side = drift(say, 1) >= 0 ? 1 : -1;
    const uses = habit.uses[side];
    if (!h.acts.some((act) => shares(act.uses, uses))) first = { habit, say, side, uses };
  }
  if (!first) return;
  const { habit, say, side, uses } = first;
  habit.times++;
  habit.next = habit.gesture.over + wait(habit.spec, say) * root;
  h.acts.push({ gesture: habit.gesture, at: 0, side, much: 0.85 + 0.15 * drift(say, 3), uses });
}
