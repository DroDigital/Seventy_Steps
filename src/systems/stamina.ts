/**
 * Stamina rules (spec §3B): regen waits after spending, and a blocked
 * hit that empties the bar breaks the guard. Every action that costs stamina may spend beyond
 * the bar, but only while the bar is above empty: a debt must recover before the next one starts,
 * so debts never stack.
 */

import { SIM, STAMINA } from '../data/tuning';
import type { Stamina } from './components';

export type StaminaMode = 'idle' | 'guard' | 'broken' | 'sprint';

/** Entities without stamina (enemies) can always act. */
export const canAfford = (s: Stamina | undefined, cost: number): boolean => !s || s.value >= cost;

/** Whether an action may start: a costing one needs a bar above empty (it may overdraw it), a free one needs no debt. */
export const canStart = (s: Stamina | undefined, cost: number): boolean => (cost > 0 ? !s || s.value > 0 : canAfford(s, 0));

/** Keeps the winded mark: a bar too low for a step's drain leaves them winded until it is back to `STAMINA.sprintResume`. Called each step as the bar recovers (vitals.ts), whether or not a run is asked for, so a recovery is not missed by a run asked for later. */
export function windedAfter(p: { winded?: boolean }, s: Stamina | undefined): void {
  if (!s) return;
  if (s.value < STAMINA.sprintDrain / SIM.hz) p.winded = true;
  else if (s.value >= Math.min(s.max, STAMINA.sprintResume)) p.winded = false;
}

/** Whether a run may go on this step: not while winded, so a run held through an empty bar lets it recover instead of spending each sliver as it comes. */
export function mayRun(p: { winded?: boolean }, s: Stamina | undefined): boolean {
  windedAfter(p, s);
  return !p.winded;
}

export function spend(s: Stamina, cost: number, allowDebt = false): void {
  // Other drains cannot erase a debt or send it further below zero.
  s.value = allowDebt ? s.value - cost : Math.min(s.value, 0) + Math.max(0, s.value - cost);
  s.delay = STAMINA.regenDelay;
}

/** Takes a blocked hit's stamina damage; true when it empties the bar (guard break). */
export function absorb(s: Stamina, amount: number): boolean {
  if (amount <= 0) return false; // a hallucination has no guard pressure, even against an empty bar
  s.value = Math.min(s.value, 0) + Math.max(0, s.value - amount);
  s.delay = Math.max(s.delay, STAMINA.guardDelay); // a block cannot shorten an action's recovery
  return s.value <= 0;
}

/** Sprint drains (`run`: the share of its cost a keepsake leaves); recovery waits after spending, slows while guarding, and stops during a guard break. `pace` also scales recovery for a mind Unmoored. */
export function tickStamina(s: Stamina, mode: StaminaMode, dt: number, pace = 1, run = 1): void {
  if (mode === 'sprint') {
    s.value = Math.min(s.value, 0) + Math.max(0, s.value - STAMINA.sprintDrain * run * dt);
    s.delay = Math.max(s.delay, STAMINA.sprintDelay); // a short beat after the run ends; the longer one an action has just begun is not cut short by it
    return;
  }
  if (s.delay > 0) {
    s.delay--;
    return;
  }
  if (mode === 'broken') return;
  s.value = Math.min(s.max, s.value + (s.regen ?? STAMINA.regen) * dt * pace * (mode === 'guard' ? STAMINA.guardRegen : 1));
}
