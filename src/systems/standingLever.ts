/**
 * The other road by hand, for whoever builds or shows it (2027-01-02; docs/OUTSIDENESS.md 8): the developer's console (developerCommands.ts: `stands`, `stands <step>`) and the
 * address `?stands=<step>`. As the lever of the tall man's path (outsideLever.ts) it sets no number: it writes the names, the lands and the steps that play could have come to, so that
 * whatever reads the step sees a journey that was made. A step is written without a word, as if it had long been so: no event goes out, and nothing of its first morning is played.
 * Pure: no Three.js.
 */

import { CONFIDED, standingKey, stoodKey, turnedKey } from '../data/outsideKeys';
import { REGIONS } from '../data/regions';
import { SPEAKERS } from '../data/speakers';
import { STANDING, STANDING_IDS, type Standing } from '../data/standing';
import type { Game } from './components';
import { claim, outsideStage, remeasure } from './outsideness';
import { setStage } from './outsideLever';
import { namesStoodBy, wrongsTo } from './roads';
import { standingAt } from './standing';
import { landsFallen } from './steps';

const STANDING_KEY = standingKey(0).slice(0, -1);

/** How far this road goes in this edition: the free demo has one land, and the steps up to it. */
export const lastStanding = (g: Game): Standing => (__DEMO__ || g.demo ? 3 : 5);

/** Puts the investigator on a step of it, from nothing: every name goes, the tall man's path is as if it had never been gone, and as many names and lands are written as the step asks for. */
export function setStanding(g: Game, to: Standing): void {
  const ow = g.overworld;
  if (!ow) return;
  const step = Math.min(to, lastStanding(g)) as Standing;
  for (const key of [...ow.told]) if (key.startsWith(stoodKey('')) || key.startsWith(STANDING_KEY)) ow.told.delete(key);
  if (outsideStage(g) > 1) setStage(g, 1);
  claim(g);
  ow.told.delete(CONFIDED);
  if (step) ow.told.add(CONFIDED);
  for (const { id: who } of SPEAKERS) {
    if (namesStoodBy(g).length >= STANDING.names[step]!) break;
    for (const wrong of wrongsTo(g, who)) ow.told.add(turnedKey(wrong));
    ow.told.add(stoodKey(who));
    remeasure(g);
  }
  for (const r of REGIONS) {
    if (landsFallen(g).length >= STANDING.lands[step]!) break;
    for (const id of r.bosses) ow.slain.add(`boss:${id}`);
  }
  for (let n = 1; n <= step; n++) ow.told.add(standingKey(n));
  remeasure(g);
}

/** Where he stands, in a line. */
export function standsNow(g: Game): string {
  const names = namesStoodBy(g);
  return `Step ${standingAt(g)} (${STANDING_IDS[standingAt(g)]}): ${names.length} names${names.length ? ` (${names.join(', ')})` : ''}, ${landsFallen(g).length} lands.`;
}

/** The step an address asks for (`?stands=3`), or null where it names none. */
export function standsIn(address: string | null): Standing | null {
  const n = address === null || address.trim() === '' ? NaN : Number(address);
  return Number.isInteger(n) && n >= 0 && n <= 5 ? (n as Standing) : null;
}
