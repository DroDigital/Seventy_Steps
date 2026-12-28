/**
 * What it does of its own accord between its blows (docs/BOSS_MOTION.md): one weighs its sword, one lifts its chin, one snuffs the air. In
 * a fight few of them ever stand: they go round who they fight, and most of this is done as they go. Each habit comes round in its own
 * time, never quite the same, on one side or the other. Pure numbers, no Three.js.
 */

import type { MotionHabit } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import { drift } from './drift';
import { gestureOf, layActed, type Acted, type Gesture } from './gesture';
import type { Lay } from './stand';

interface Habit { spec: MotionHabit; gesture: Gesture; next: number; times: number }

export interface Habits { list: readonly Habit[]; acts: Acted[]; seed: number }

/** `seed`: the body's own, 0 to 1: no two begin alike. `root`: the time its size takes. */
export function habitsOf(model: CreatureModel, specs: readonly MotionHabit[], seed: number, root: number): Habits {
  return {
    acts: [], seed,
    list: specs.map((spec, k) => ({ spec, gesture: gestureOf(model, spec.does, spec.over * root), next: wait(spec, seed * 31 + k * 7.3) * root * 0.6, times: 0 })),
  };
}

const wait = ({ every: [least, most] }: MotionHabit, k: number): number => least + (most - least) * (0.5 + 0.5 * drift(k, 2));

/** `idle`: how far it is about no blow and no act, 0 to 1: no habit is begun otherwise, and one begun fades; `much`: how much of its life is on. */
export function layHabits(h: Habits, lay: Lay, move: Float32Array, dt: number, idle: number, much: number, root: number): void {
  h.list.forEach((habit, k) => {
    if (idle < 0.9) return;
    habit.next -= dt;
    if (habit.next > 0 || h.acts.length > 1) return;
    habit.times++;
    const say = h.seed * 31 + k * 7.3 + habit.times * 3.7;
    habit.next = habit.gesture.over + wait(habit.spec, say) * root;
    h.acts.push({ gesture: habit.gesture, at: 0, side: drift(say, 1) >= 0 ? 1 : -1, much: 0.85 + 0.15 * drift(say, 3) });
  });
  if (h.acts.length) layActed(h.acts, lay, move, dt, idle * much);
}
