/**
 * What the thing in the night sky has left in the mind (2026-12-28; docs/OUTSIDENESS.md 6): a voice, seldom (data/whispers.ts), and now and
 * then something that is a little wrong (data/wrongs.ts). This decides when, and writes it down; `asSeen` only looks it up, so that nothing
 * flickers. Never in a fight, by an Elder Sign, after a death or when life is low. Pure: no Three.js.
 */

import { northSystem } from './byHand';
import type { Game } from './components';

/** Every step: whether anything is due. */
export function influenceSystem(g: Game): void {
  northSystem(g); // (and what is done against it, with the legs: byHand.ts)
}
