/**
 * The damage the investigator's blows add up to on each foe, shown beside its bar as soulslikes do
 * (playtest round 14): a run of blows adds to one number, which holds a moment after the last lands,
 * then fades; and each bar's lost share lingers pale behind it before draining (the chip).
 */

import type { Entity } from '../core/ecs';
import type { Game } from '../systems/components';

const HOLD_MS = 1500; // the number stays this long after the last blow...
const FADE_MS = 500; // ...then fades
const CHIP_HOLD_MS = 450; // a bar's lost share waits this long...
const CHIP_RATE = 0.45; // ...then drains this share of the bar a second

/** A run of amounts added to one number: it holds `hold` ms after the last, then fades over `fade`; what comes after begins another. */
export interface Run {
  add(amount: number, now: number): void;
  /** The run's sum now, and how opaque it is (0: none). */
  total(now: number): readonly [sum: number, opacity: number];
}

export function createRun(hold: number, fade: number): Run {
  let [sum, at] = [0, -Infinity];
  return {
    add: (amount, now) => void ([sum, at] = [(now - at < hold + fade ? sum : 0) + amount, now]),
    total(now) {
      const age = now - at;
      return age >= hold + fade ? [0, 0] : [sum, age < hold ? 1 : 1 - (age - hold) / fade];
    },
  };
}

export interface Tally {
  /** The running total on `id` now, and how opaque it is (0: none). */
  total(id: Entity, now: number): readonly [text: string, opacity: number];
  /** The bar's chip for `id` at health share `share` now: the share it drains toward it from. */
  chip(id: Entity, share: number, now: number): number;
}

export function createTally(g: Game): Tally {
  const runs = new Map<Entity, Run>();
  const chips = new Map<Entity, { from: number; since: number; seen: number }>(); // the share it drains from, since when
  g.events.on('Hit', ({ attacker, target, damage }) => {
    if (target === g.player.id || damage <= 0 || (attacker !== g.player.id && g.ecs.c.combatant.has(attacker))) return; // player blows and non-combatant hazards (traps, blasts) tally on foe bars
    if (!runs.has(target)) runs.set(target, createRun(HOLD_MS, FADE_MS));
    runs.get(target)!.add(damage, performance.now());
  });
  return {
    total(id, now) {
      const [sum, opacity] = runs.get(id)?.total(now) ?? [0, 0];
      if (opacity > 0) return [String(sum), opacity];
      runs.delete(id);
      return ['', 0];
    },
    chip(id, share, now) {
      const c = chips.get(id);
      const drained = c ? c.from - (CHIP_RATE * Math.max(0, now - c.since - CHIP_HOLD_MS)) / 1000 : share;
      if (!c || drained <= share || now - c.seen > 2000) {
        chips.set(id, { from: share, since: now, seen: now }); // caught up (or first seen): the next loss drains from here
        return share;
      }
      c.seen = now;
      return drained;
    },
  };
}
