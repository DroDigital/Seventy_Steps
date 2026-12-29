/**
 * The night before the Court, as it is offered (2026-12-29; docs/OUTSIDENESS.md 9.5): on the last page of an ending's card, with a line under it
 * that says how near the nearest of the other ways out was, and from the title, where another journey has begun in that slot since. What is kept,
 * and how it is put back, is in systems/save.ts.
 */

import { t } from '../core/i18n';
import { ENDING_IDS, type EndingId } from '../data/endings';
import { NIGHT_KEPT } from '../data/outsideKeys';
import type { Game } from '../systems/components';
import { errandsTo, heardOf, inWords, needs, ninthKnown, sentences, standing, turnings } from '../systems/roads';
import { peekNight, peekSave, slotKey, type SaveStore } from '../systems/save';

/** How far he had come on one of the ways, as the card says it: nothing for a road there is no telling of in the plural (none of it, or one). */
function howFar(g: Game, id: EndingId): string | null {
  const say = (key: 'end.nightKey' | 'end.nightVoices' | 'end.nightPage', n: number): string | null => (n < 2 ? null : sentences(t(key, { n: inWords(n) })));
  if (id === 'seal') return say('end.nightVoices', standing(g).length);
  if (id === 'silver_key') return say('end.nightKey', turnings(g).length + (ninthKnown(g) ? 1 : 0));
  const step = needs(g, 'herald').find((n) => n.kind === 'step');
  return step?.kind === 'step' ? say('end.nightPage', step.lines) : null;
}

/** The line under the offer: of the ways he has heard of that no journey has ended by yet, how far he had come on the nearest; where there is none to tell of, what the offer is. */
export function nightNote(g: Game, id: EndingId, seen: readonly EndingId[]): string {
  if (__DEMO__) return '';
  const others = heardOf(g).filter((x) => x !== id && !seen.includes(x)).sort((a, b) => errandsTo(g, a) - errandsTo(g, b) || ENDING_IDS.indexOf(a) - ENDING_IDS.indexOf(b));
  return (others[0] && howFar(g, others[0])) ?? t('end.nightNote');
}

/**
 * Whether the title offers it for a slot: a night is kept there, and what the slot holds now is past it (an ended dream, or a journey that has not
 * come to a night of its own, or nothing). In the middle of that night there is nothing to go back to, and a newer version's save is left alone.
 */
export function nightOffered(store: SaveStore | null, slot: number): boolean {
  if (__DEMO__ || !store || !peekNight(store, slot)) return false;
  const now = peekSave(store, slot);
  return now ? !!now.ending || !now.told?.includes(NIGHT_KEPT) : (store.getItem(slotKey(slot)) ?? null) === null;
}
