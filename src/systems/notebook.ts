/**
 * The leaves of the investigator's own notebook that lie among what he has read (ui/journal.ts), in the order in which he began them (2027-01-02; docs/OUTSIDENESS.md 3.4, 8.1): the page
 * that he does not remember writing, and *Those I stood by*. Neither stands before the other by right: which of them comes first is which of them
 * came first. Pure: no Three.js.
 */

import { DEEDS } from '../data/deeds';
import { deedKey, stepTaken, stoodKey, turnedKey } from '../data/outsideKeys';
import type { Game } from './components';
import { pageLines } from './outsideness';
import { stoodPage } from './stoodPage';

export type Leaf = 'book' | 'stood';

const BEGUN: Readonly<Record<Leaf, (key: string) => boolean>> = {
  book: (key) => key.startsWith(deedKey('')) || key === stepTaken(1),
  stood: (key) => key.startsWith(stoodKey('')) || (key.startsWith(turnedKey('')) && !!DEEDS[key.slice(turnedKey('').length)]?.about),
};

/** The leaves that there are, the oldest first. */
export function leavesOf(g: Game): readonly Leaf[] {
  const there: Leaf[] = [...(pageLines(g).length ? ['book' as const] : []), ...(stoodPage(g) ? ['stood' as const] : [])];
  const told = [...(g.overworld?.told ?? [])];
  const begun = new Map(there.map((leaf) => [leaf, told.findIndex(BEGUN[leaf])]));
  return there.sort((a, b) => begun.get(a)! - begun.get(b)!);
}
