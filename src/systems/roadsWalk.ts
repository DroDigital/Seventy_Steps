/**
 * The gifts and the prices of both roads that have a time or a place of their own, a step at a time (2027-01-02; docs/OUTSIDENESS.md 7.2, 8.2): the low note, the dose in his coat, what is put
 * by for him, who waits by a road, and what is said the first time of each. All the others are a number in somebody else's rule (bothRoads.ts). For whoever is on neither road each of them
 * looks at a table and goes. Pure: no Three.js.
 */

import { dogsBark } from './beasts';
import { coatDose, registerCoat } from './coatDose';
import type { Game } from './components';
import { feelsPrices } from './bothRoads';
import { lanternLit } from './lanternLight';
import { lowNote } from './lowNote';
import { taint } from './outsideness';
import { putBy, registerPutBy } from './putBy';
import { feel, saysFelt } from './roadsFelt';
import { registerWaits, waitsForHim } from './waitsForHim';

export function roadsSystem(g: Game): void {
  if (!g.overworld) return;
  lowNote(g);
  coatDose(g);
  putBy(g);
  waitsForHim(g);
  dogsBark(g);
  if (g.frame % 60 === 0 && taint(g, 'unlit') && !lanternLit(g)) feel(g, 'unlit'); // (what he sees then is the picture's: render/roadSights.ts)
  saysFelt(g);
}

/** Call once per game, after the steps of both roads are taken on at a rest (book.ts, standing.ts). */
export function registerRoadsGifts(g: Game): void {
  registerCoat(g);
  registerPutBy(g);
  registerWaits(g);
  feelsPrices(g);
}
