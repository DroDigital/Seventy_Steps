/**
 * The Tall Man's path by hand, for whoever builds or shows it (2026-12-28; docs/OUTSIDENESS.md 11): the developer's console
 * (developerCommands.ts: `claim`, `outside <stage>`, `step <n>`, `deed <id>`, `turn <id>`, `sleepwalk`) and the address `?outside=<stage>`.
 *
 * It never sets a number. It writes the deeds and the steps that lead to a stage into what has been told, so that whatever reads the stage, the
 * book, the body or the card sees a state that play could have come to. A stage is written without a word, as if it had long been so: no event
 * goes out, no scene begins. A step, a deed and the claim are done the way the game does them, with all that follows from them.
 * Pure: no Three.js.
 */

import type { Stage } from '../data/asks/types';
import { careOfDeed, DEEDS, NAMES } from '../data/deeds';
import { OUTSIDE, STAGE_IDS } from '../data/outside';
import { bargainKey, byHandKey, CLAIM, CONFIDED, courtesyKey, declinedKey, deedKey, HIS_COPY, LOOKED_AWAY, NAME_HURTS, slippedKey, stepStruck, stepTaken, turnedKey } from '../data/outsideKeys';
import type { Game } from './components';
import { DEMO_STEPS } from './steps';
import { isDone, outsideness, outsideStage, remeasure, takeStep, type Step } from './outsideness';

/** The order in which the lever writes them: what is done for him and with the stones first, the heaviest at the head, so that the book stays short; then what was said to people. */
const ORDER: readonly string[] = Object.entries(DEEDS)
  .filter(([id]) => id !== NAMES && !careOfDeed(id)) // (nobody is lost by a lever)
  .sort(([, a], [, b]) => Number(!!a.about) - Number(!!b.about) || b.weight - a.weight)
  .map(([id]) => id);

/** The keys that go with a deed: his courtesy in a land, and what was laid on a stone, are also kept under names of their own. */
function besides(id: string): string[] {
  const [kind, ...rest] = id.split('_');
  return kind === 'courtesy' ? [courtesyKey(rest.join('_'))] : kind === 'stone' ? [bargainKey(rest.join('_'))] : [];
}

/** Writes deeds into the book until it weighs `weight`. */
function fill(g: Game, weight: number): void {
  for (const id of ORDER) {
    if (outsideness(g) >= weight) return;
    if (isDone(g, id)) continue;
    for (const key of [deedKey(id), ...besides(id)]) g.overworld!.told.add(key);
    remeasure(g);
  }
}

/** How far the path goes in this edition: the free demo ends at the Mark. */
export const lastStage = (g: Game): Stage => (__DEMO__ || g.demo ? ((DEMO_STEPS + 2) as Stage) : 5);

/** Puts the investigator at a stage, from nothing: all that is kept of the path goes, and as much of it is written as leads there. */
export function setStage(g: Game, to: Stage): void {
  const told = g.overworld?.told;
  if (!told) return;
  const stage = Math.min(to, lastStage(g));
  const ours = [deedKey(''), turnedKey(''), courtesyKey(''), declinedKey(''), bargainKey('')];
  for (const key of [...told]) if (ours.some((o) => key.startsWith(o)) && !careOfDeed(key.replace(/^(deed|turned):/, ''))) told.delete(key); // (but whoever was lost stays lost)
  for (const n of [1, 2, 3]) for (const key of [stepTaken(n), stepStruck(n), byHandKey(n), slippedKey(n)]) told.delete(key);
  for (const key of [CLAIM, LOOKED_AWAY, CONFIDED, HIS_COPY, NAME_HURTS]) told.delete(key);
  if (stage >= 1) told.add(CLAIM);
  remeasure(g);
  if (stage >= 2) fill(g, OUTSIDE.shadow);
  for (let n = 1; n <= stage - 2; n++) {
    fill(g, OUTSIDE.asks[n - 1]!);
    told.add(stepTaken(n));
    remeasure(g);
  }
}

/** Takes a step as the tall man would have it taken: the page is full, the ones before it stand, and it is signed now. Lands are not asked for. */
export function stepNow(g: Game, n: Step): boolean {
  const before = (n + 1) as Stage;
  if (n + 2 > lastStage(g)) return false;
  if (outsideStage(g) !== before) setStage(g, before);
  fill(g, OUTSIDE.asks[n - 1]!);
  return takeStep(g, n);
}

/** Where things stand, in a line. */
export function told(g: Game): string {
  const deeds = Object.keys(DEEDS).filter((id) => isDone(g, id));
  return `Stage ${outsideStage(g)} (${STAGE_IDS[outsideStage(g)]}), ${outsideness(g)} of ${OUTSIDE.herald}. ${deeds.length ? `Done: ${deeds.join(', ')}.` : 'Nothing is done.'}`;
}

const asleep = new WeakSet<Game>();

/** The next rest is one from which he gets up somewhere else (docs/OUTSIDENESS.md 6.3). Nothing reads it yet: systems/influence.ts is to ask `walksAsleep` when it decides on a rest. */
export const sleepwalk = (g: Game): void => void asleep.add(g);
/** Whether the lever has asked for it; asked once, and taken. */
export const walksAsleep = (g: Game): boolean => asleep.delete(g);

/** The stage an address asks for (`?outside=3`), or null where it names none. */
export function stageOf(address: string | null): Stage | null {
  const n = address === null || address.trim() === '' ? NaN : Number(address);
  return Number.isInteger(n) && n >= 0 && n <= 5 ? (n as Stage) : null;
}
