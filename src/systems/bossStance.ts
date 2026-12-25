/**
 * A horror's stance as blows wear it down (data/bossStance.ts): a heavy blow counts in full, a light one for little and never to the end, and
 * either for more once the horror's own blow is over. Pure: no Three.js.
 */

import type { MoveDef } from '../data/moves';
import { STANCE } from '../data/bossStance';
import type { Actor, Poise } from './components';

/** How a blow bears on the stance of the horror it lands on. */
export interface Bearing {
  heavy: boolean;
  recovery: boolean; // the horror's own blow is over, and it is coming back from it
}

/** The frame after which a move of its own has nothing left to land (0 for one that lands nothing). */
export const spentAt = (d: MoveDef): number =>
  Math.max(
    0, d.hit?.window[1] ?? 0, d.sweep?.window[1] ?? 0, d.barrage?.window[1] ?? 0, d.pull?.window[1] ?? 0, d.effect?.window[1] ?? 0,
    d.volley?.frame ?? 0, d.shot?.frame ?? 0, d.marks?.frame ?? 0, d.wave?.frame ?? 0, d.pool?.frame ?? 0, d.cloud?.frame ?? 0,
  );

/** Whether a horror is coming back from a blow of its own (not between two links of a chain). */
export function recovering(a: Actor): boolean {
  const d = a.move === null ? undefined : a.moves[a.move];
  return !!d && !d.then && spentAt(d) > 0 && a.frame >= spentAt(d);
}

/** Takes `poise` off the stance; true when it breaks, and it is whole again behind the break. */
export function wearStance(po: Poise, poise: number, by: Bearing): boolean {
  const weight = poise * (by.heavy ? 1 : STANCE.light) * (by.recovery ? STANCE.recovery : 1);
  po.value = by.heavy ? po.value - weight : Math.max(Math.min(po.value, STANCE.floor), po.value - weight);
  if (po.value > 0) return false;
  po.value = po.max;
  return true;
}
