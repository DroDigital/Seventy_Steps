/**
 * The books of those in the investigator's care (2026-12-29; docs/IN_YOUR_CARE.md 3 and 6.3): what is written when somebody is taken into it, and when
 * it ends, in one of its three ways. All of it is written at once and only once: the key, the deed with its line, the quest, and the truce. What
 * happens on the way is systems/care.ts, which calls this; of that nothing is saved but the halts that were reached. What stands written is read in
 * careKept.ts. Nobody begins, and nobody is lost, once an ending has been told: what could be done about it afterwards is over.
 *
 * And what comes of it for others to ask: whose shadow falls beside his own by lamplight, and whether what had asked for somebody lets him pass.
 * Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import type { XZ } from '../core/geom';
import { careOf } from '../data/careFolk';
import { CARE_IDS, type CareId, type LostHow } from '../data/careFolk/types';
import { DEEDS, gaveDeed, lostDeed } from '../data/deeds';
import { careKey, gaveKey, keptKey, lostKey, truceKey } from '../data/outsideKeys';
import type { CareFate } from '../data/epilogues';
import { careAsked, careOpen, careOver, isGiven, isKept } from './careKept';
import type { Game } from './components';
import { creatureOf } from './creatures';
import { realmAt } from '../world/worldMap';
import { deed, isDone, isTurned, remeasure, standBy } from './outsideness';
import { careEnded, cared } from './quests';

/** Takes somebody into the investigator's care: false if somebody else is in it, if theirs is over, or once an ending has been told. One at a time. */
export function openCare(g: Game, id: CareId): boolean {
  const ow = g.overworld;
  if (!ow || ow.ending || careOpen(g) || careOver(g, id) || careAsked(g, id)) return false;
  ow.told.add(careKey(id, 'asked'));
  remeasure(g);
  cared(g, id);
  return true;
}

/** Keeps that a halt was reached: what one comes back to, whatever happens after it. */
export function haltReached(g: Game, id: CareId, halt: string): void {
  if (careOpen(g) !== id) return;
  g.overworld!.told.add(careKey(id, halt));
  remeasure(g);
}

/**
 * It ends: they were brought through, or lost (`how`: what he did in their last minute), or given up. False if they were in nobody's care, or it had
 * ended already. A loss and a giving up are each a deed (data/deeds.ts), and `deed` holds that there is only ever one of the two.
 */
export function closeCare(g: Game, id: CareId, end: 'kept' | 'lost' | 'gave', how: LostHow = 'near'): boolean {
  const ow = g.overworld;
  if (!ow || careOpen(g) !== id) return false;
  if (end === 'kept') {
    ow.told.add(keptKey(id));
    remeasure(g);
    standBy(g, id);
  } else {
    const name = end === 'lost' ? lostDeed(id) : gaveDeed(id);
    if (!name || ow.ending) return false;
    if (end === 'lost') ow.told.add(lostKey(id, how)); // (first: which of the three lines it is)
    if (!deed(g, name)) {
      ow.told.delete(lostKey(id, how));
      return false;
    }
    if (end === 'gave') ow.told.add(truceKey(DEEDS[name]!.realm ?? ''));
    remeasure(g);
  }
  careEnded(g, id);
  return true;
}

/** How it ended with whoever the last card has a line for (data/epilogues.ts): with themselves, or with whoever they had sent one after. Null: nobody was ever asked for. */
export function careFate(g: Game, who: string): CareFate | null {
  const id = CARE_IDS.find((k) => careOf(k)?.who === who && careOver(g, k)) ?? CARE_IDS.find((k) => careOf(k)?.sender === who && careOver(g, k));
  if (!id) return null;
  if (isKept(g, id)) return 'kept';
  return untold(g, id) ? (isGiven(g, id) ? 'gave' : 'lost') : 'told';
}

// --- the second shadow ------------------------------------------------------------------------------------------------------------------------

/**
 * Whose shadow falls beside his own by lamplight (docs/IN_YOUR_CARE.md 3.2): the last of those he lost or gave up of whom it has not been told truly.
 * Null: he throws one, like everybody else. (What the tall man asks takes nothing from it: past his last step nothing is told any more, and it stays.)
 */
export function secondShadow(g: Game): CareId | null {
  let whose: CareId | null = null;
  for (const key of g.overworld?.told ?? []) { // (in the order in which it was written)
    const id = CARE_IDS.find((k) => key === lostKey(k) || key === gaveKey(k));
    if (id && untold(g, id)) whose = id;
  }
  return whose;
}

/** Whether somebody's loss still stands in the book. */
const untold = (g: Game, id: CareId): boolean => [lostDeed(id), gaveDeed(id)].some((d) => d !== undefined && isDone(g, d) && !isTurned(g, d));

// --- the truce --------------------------------------------------------------------------------------------------------------------------------

/** Whether whoever had asked for somebody, and was given them, lets one pass in a land: until the next rest. */
export const truceIn = (g: Game, realm: string): boolean => !!g.overworld?.told.has(truceKey(realm));

/** Whether a creature (its roster id) lifts no head as he goes by, in the land it stands in. Which they are is said by whoever was given up (`Care.gave.lets`). */
export function letsPass(g: Game, creature: string, realm: string): boolean {
  if (!truceIn(g, realm)) return false;
  return CARE_IDS.some((id) => g.overworld!.told.has(gaveKey(id)) && DEEDS[gaveDeed(id) ?? '']?.realm === realm && !!careOf(id)?.gave?.lets?.includes(creature));
}

const looked = new WeakMap<Game, { frame: number; is: boolean }>();

/** Whether there is any truce at all: looked up once in a step, for every foe asks. */
function anyTruce(g: Game): boolean {
  const was = looked.get(g);
  if (was?.frame === g.frame) return was.is;
  const is = [...(g.overworld?.told ?? [])].some((k) => k.startsWith(truceKey('')));
  looked.set(g, { frame: g.frame, is });
  return is;
}

/** ...and the same of one that stands there. */
export function letsBy(g: Game, e: Entity, at: XZ): boolean {
  if (!anyTruce(g)) return false;
  const creature = creatureOf(g, e)?.id;
  const realm = realmAt(at.x, at.z)?.id;
  return creature !== undefined && realm !== undefined && letsPass(g, creature, realm);
}

/** The next rest ends it, wherever that is. */
export function registerCareLedger(g: Game): void {
  g.events.on('Rested', () => {
    const told = g.overworld?.told;
    if (!told) return;
    let gone = false;
    for (const key of [...told]) if (key.startsWith(truceKey(''))) gone = told.delete(key) || gone;
    if (gone) remeasure(g);
  });
}

