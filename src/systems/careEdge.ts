/**
 * The edge of the North Wharf in Zadok Allen's night (2026-12-29; movement.ts; docs/IN_YOUR_CARE.md 4.3). The pier is four metres broad, and the sea beside it is
 * past saving (waterFall.ts). Nobody is to lose this night by a roll that was a hand's breadth too long: while it lasts, a foot stops at the last plank, the
 * investigator's, his companion's, and those of whoever has come. Before it and after it the edge is an edge like any other. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { WHARF } from '../data/careNight';
import { DECK } from '../world/harbours';
import type { Game } from './components';

/** Keeps `at`, where a step from a height of `was` leads, on the planks. */
export function keptOnPlanks(g: Game, was: number, at: XZ): void {
  if (__DEMO__) return; // (it has no wharf)
  if (g.care?.id !== 'zadok' || g.care.over || was < DECK - 0.3 || at.x < WHARF.planks || at.x > WHARF.end + 1.5) return;
  const out = at.z - WHARF.middle;
  if (Math.abs(out) > WHARF.half + 1) return;
  if (Math.abs(out) > WHARF.half) at.z = WHARF.middle + Math.sign(out) * WHARF.half;
  at.x = Math.min(at.x, WHARF.end);
}
