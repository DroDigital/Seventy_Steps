/**
 * Who goes about on the land, for its small lives to mind (2027-01-02): the investigator, and in a game for two whoever came with him. They knew of the investigator alone, and his companion stood in the
 * midst of the deer and not a head went up. Each of them minds whichever of the two is the nearer to it as it reckons: one who runs is noticed from farther off, one who stands still from nearer
 * (`noticed`). And what comes back does so before the eyes of neither. Presentation only. Pure: no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import type { Habit } from '../data/fauna';
import { BASK, DRINK_LIFE, FAUNA, HERD_LIFE, ROUND_LIFE } from '../data/lifeTuning';
import type { Life } from './critterLife';

/** Somebody on the land, and how fast they go, m/s. */
export interface Walker extends V3 {
  pace: number;
}

const JUMP = 3; // metres in a frame: a journey, and no run

/** Somebody is at `to` now, `dt` seconds after they were where `w` has them. */
export function follow(w: Walker, to: V3, dt: number): void {
  const step = Math.hypot(to.x - w.x, to.z - w.z);
  if (dt > 0) w.pace = step > JUMP ? 0 : w.pace * 0.8 + (step / dt) * 0.2;
  [w.x, w.y, w.z] = [to.x, to.y, to.z];
}

const NOTICE: Partial<Record<Habit, { readonly loud: number; readonly hushed: number }>> = { herd: HERD_LIFE, round: ROUND_LIFE, drinks: DRINK_LIFE, bask: BASK };

/** How many times as far off somebody is noticed who goes at `pace`, as each kind of life has it. */
export function noticed(habit: Habit, pace: number): number {
  const { loud, hushed } = NOTICE[habit] ?? FAUNA;
  return pace > 4 ? loud : pace < 0.5 ? hushed : 1;
}

/** Whom it minds most, and then the other, if there are two of them. */
export function mindsMost(l: Life, me: Walker, other: Walker | undefined): readonly [first: Walker, second: Walker | undefined] {
  if (!other || l.company?.herd.line) return [me, other]; // (what has no eyes feels the investigator's lantern; his companion's gives no light: rowLife.ts)
  const near = (w: Walker): number => Math.hypot(l.x - w.x, l.z - w.z) / noticed(l.def.habit, w.pace);
  return near(other) < near(me) ? [other, me] : [me, other];
}

/** Whether something is so of everybody who is about. */
export const ofAll = (me: XZ, other: XZ | undefined, is: (w: XZ) => boolean): boolean => is(me) && (!other || is(other));
